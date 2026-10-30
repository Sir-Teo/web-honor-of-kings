#!/usr/bin/env python3
"""Compact roster scope and exact existing publisher-header membership joins."""
import argparse,hashlib,json,struct
from pathlib import Path
from qtsk_db import Database
from nifs_index import NifsIndex
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();sha=lambda b:hashlib.sha256(b).hexdigest();ip=Path('public/reference/native-roster/full-inventory.json');mp=Path('public/reference/native-roster/model-availability.json');ib=ip.read_bytes();mb=mp.read_bytes();inventory=json.loads(ib);models=json.loads(mb);assert models['inventorySha256']==sha(ib)
runtime=a.reference/'recovered/audio-runtime';idxpath=runtime/'resource-12.1.1.7.iemeta';idx=NifsIndex(idxpath.read_bytes());missing=set(inventory['missingModelFiles']);joins=[]
for p in sorted((runtime/'cdn-package-indices').glob('*.db')):
 receipt=json.loads(p.with_suffix('.db.source.json').read_text());raw=p.read_bytes();assert sha(raw)==receipt['sha256'];package=int(p.stem)
 for r in Database(p).records():
  key=r.key.hex()
  if key not in missing:continue
  value=bytes(r.value);namespace,fileid,total=struct.unpack_from('<3Q',value);assert fileid.to_bytes(8,'little')==r.key
  joins.append({'fileKey':key,'publisherPackageId':package,'resourceVersion':'12.1.1.7','packageIndexSha256':sha(raw),'packageIndexReceipt':str(p.with_suffix('.db.source.json')),'headerRecordOffset':r.offset,'declaredReconstructedBytes':total,'nifsPackageFiles':[idx.lookup(f'{package}/{package}'+suffix)for suffix in['.db','_0.db']],'authority':'Exact file key in already retained, source-verified publisher package header. Repeated file key does not prove byte equality to absent APK.6 payload.'})
rows=[]
for r in inventory['rows']:
 retained=[]
 for key,m in models['models'].items():
  if r['id']in m['heroConfigIds']:retained.append({'root':key,'lodSlots':m['authoredLodSlots'],'meshCount':m['objectCounts'].get('Mesh',0),'clipCount':m['objectCounts'].get('AnimationClip',0),'textureCount':m['objectCounts'].get('Texture2D',0),'missingObjectCount':len(m['missingReferences']),'missingStreamCount':m['missingStreamCount']})
 rows.append({'id':r['id'],'name':r['name'],'category':r['category'],'sameActorInfoPathConfigIds':r['sameActorInfoPathConfigIds'],'assetStatus':r['assetStatus'],'retainedModels':retained})
clips={o['fileKey']+':'+o['pathId']for m in models['models'].values()for o in m['objects']if o['type']=='AnimationClip'}
out={'schemaVersion':1,'apkVersion':inventory['apkVersion'],'apkSha256':inventory['apkSha256'],'scope':'Shipped static roster/config and default retained assets; no live selectable-hero claim.','counts':{**inventory['counts'],'distinctRetainedModelRoots':len(models['models']),'distinctReachableAnimationClips':len(clips),'retainedModelSourceFiles':len(models['sourceFiles']),'inspectedStreamExtents':sum(len(m['streams'])for m in models['models'].values()),'knownPublisherPackageHeaderJoins':len(joins)},'proofs':{'fullInventory':{'url':'/reference/native-roster/full-inventory.json','sha256':sha(ib)},'modelAvailability':{'url':'/reference/native-roster/model-availability.json','sha256':sha(mb)}},'rows':rows,'knownPublisherPackageHeaderJoins':joins,'nextAcquisition':{'tool':'tools/extraction/download_native_package.py','manifest':str(runtime/'full.json'),'manifestSha256':sha((runtime/'full.json').read_bytes()),'index':str(idxpath),'indexSha256':idx.report['indexSha256'],'policy':'First join exact missing file key to a publisher package header, then bounded range-fetch only that package pair with native MD5/size checks. Keep publisher.7 payloads versioned separately from APK.6. No archive-wide download.'},'limits':inventory['limits']+models['limits']};dest=Path('public/reference/native-roster/scope-profile.json');dest.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(json.dumps({'rows':len(rows),'counts':out['counts'],'bytes':dest.stat().st_size,'sha256':sha(dest.read_bytes())},indent=2))
