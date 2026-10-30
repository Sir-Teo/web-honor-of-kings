#!/usr/bin/env python3
"""Inspect bounded acquired publisher.7 graphs, preserving every namespace boundary."""
import argparse,collections,hashlib,json
from pathlib import Path
from functools import lru_cache
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();ref=a.reference;root=ref/'official-resources-12.1.1.7';base=ref/'volume-0';sha=lambda b:hashlib.sha256(b).hexdigest();inventoryPath=Path('public/reference/native-roster/full-inventory.json');inventoryBytes=inventoryPath.read_bytes();inventory=json.loads(inventoryBytes);enable_volume_variant();trees=load_packaged_type_trees(base/'7e9a5d098c1ae3fa.bin');files=collections.defaultdict(list);packages=[];observed={}
for pid in [6014202,6014203,6016602,6016603,6054201,6014207,6014208,6016601,1600]:
 package=root/f'package{pid}';acq=json.loads((package/'acquisition.json').read_text());manifest=json.loads((package/'volume/manifest.json').read_text());assert acq['resourceVersion']=='12.1.1.7'
 for row in manifest['files']:
  path=package/'volume'/row['file'];assert sha(path.read_bytes())==row['sha256'];files[row['key']].append({'packageId':pid,'path':str(path),'sha256':row['sha256'],'bytes':row['bytes'],'kind':row['kind']})
 packages.append({'packageId':pid,'acquisition':acq,'reconstructionManifestSha256':sha((package/'volume/manifest.json').read_bytes()),'reconstructedFiles':manifest['reconstructed'],'specialErrors':manifest['errors']})
@lru_cache(maxsize=100)
def load(k,package):
 candidates=files.get(k,[]);own=[f for f in candidates if f['packageId']==package];chosen=own[0]if own else candidates[0]if candidates and len({f['sha256']for f in candidates})==1 else None
 if chosen is None:raise FileNotFoundError(k)
 key=str(chosen['packageId'])+':'+k
 if key not in observed:
  bb=base/(k+'.bin');observed[key]={**chosen,'fileKey':k,'version':'12.1.1.7','apk6FilePresent':bb.exists(),'apk6Sha256':sha(bb.read_bytes())if bb.exists()else None};observed[key]['byteEqualToRetainedApk6']=chosen['sha256']==observed[key]['apk6Sha256']if bb.exists()else None
 e=UnityPy.load(chosen['path']);attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
def resolve(k,pid,r):
 if not r or not int(r.get('m_PathID',0)):return None
 f=load(k,pid);return(guid_key(f.externals[r['m_FileID']-1].guid)if r['m_FileID']else k,int(r['m_PathID']))
def inspect(k,pid,package):
 pending=[(k,pid,'modelRoot')];seen=set();objects=[];edges=[];missing=[];streams=[]
 while pending:
  key,pathid,role=pending.pop()
  if(key,pathid)in seen:continue
  seen.add((key,pathid))
  try:o=load(key,package).objects[pathid]
  except(FileNotFoundError,KeyError)as e:
   bf=base/(key+'.bin');missing.append({'fileKey':key,'pathId':str(pathid),'role':role,'reason':type(e).__name__,'apk6FileExists':bf.exists(),'apk6Sha256':sha(bf.read_bytes())if bf.exists()else None});continue
  d=o.read_typetree();typ=o.type.name;row={'fileKey':key,'pathId':str(pathid),'type':typ,'name':d.get('m_Name'),'role':role};objects.append(row)
  def queue(r,label):
   target=resolve(key,package,r)
   if target:edges.append({'from':key+':'+str(pathid),'field':label,'to':target[0]+':'+str(target[1])});pending.append((*target,label))
  if typ=='GameObject':
   for n,c in enumerate(d['m_Component']):queue(c.get('component',c),f'm_Component[{n}]')
  elif typ=='Transform':
   queue(d['m_GameObject'],'m_GameObject')
   for n,c in enumerate(d['m_Children']):queue(c,f'm_Children[{n}]')
  elif typ in['MeshFilter','SkinnedMeshRenderer','MeshRenderer']:
   queue(d.get('m_Mesh'),'m_Mesh')
   for n,c in enumerate(d.get('m_Materials',[])):queue(c,f'm_Materials[{n}]')
   for n,c in enumerate(d.get('m_Bones',[])):queue(c,f'm_Bones[{n}]')
   queue(d.get('m_RootBone'),'m_RootBone')
  elif typ=='Animation':
   queue(d.get('m_Animation'),'m_Animation')
   for n,c in enumerate(d.get('m_Animations',[])):queue(c,f'm_Animations[{n}]')
  elif typ=='Animator':queue(d.get('m_Controller'),'m_Controller');queue(d.get('m_Avatar'),'m_Avatar')
  elif typ=='AnimatorController':
   for n,c in enumerate(d.get('m_AnimationClips',[])):queue(c,f'm_AnimationClips[{n}]')
  elif typ=='AnimatorOverrideController':
   queue(d.get('m_Controller'),'m_Controller')
   for n,c in enumerate(d.get('m_Clips',[])):
    for label in['m_OriginalClip','m_OverrideClip']:queue(c.get(label),f'm_Clips[{n}].{label}')
  elif typ=='Material':
   queue(d.get('m_Shader'),'m_Shader')
   for name,env in d.get('m_SavedProperties',{}).get('m_TexEnvs',[]):queue(env.get('m_Texture'),'m_TexEnvs.'+name)
  for label in['m_StreamData','m_StreamingInfo']:
   stream=d.get(label)
   if not isinstance(stream,dict)or not stream.get('path'):continue
   sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());sources=files.get(sk,[]);offset=int(stream['offset']);size=int(stream['size']);valid=[s for s in sources if 0<=offset<=offset+size<=s['bytes']];streams.append({'owner':key+':'+str(pathid),'type':typ,'path':stream['path'],'fileKey':sk,'offset':offset,'size':size,'publisher7Candidates':sources,'publisher7ExtentValid':bool(valid),'apk6FileExists':(base/(sk+'.bin')).exists()})
 return{'root':k+':'+str(pid),'packageId':package,'rootObject':next((o for o in objects if o['role']=='modelRoot'),None),'objectCounts':dict(collections.Counter(o['type']for o in objects)),'objects':objects,'edges':edges,'missingPublisher7References':missing,'streams':streams,'publisher7GraphComplete':not missing and all(s['publisher7ExtentValid']for s in streams)}
models=[]
for r in inventory['rows']:
 for lod in r['modelLodSlots']:
  key=lod.get('fileKey')
  if key not in files:continue
  for candidate in files[key]:
   identity=(key,lod['pathId'],candidate['packageId'])
   if any(m['identity']==list(identity)for m in models):continue
   m=inspect(key,int(lod['pathId']),candidate['packageId']);m.update(identity=list(identity),heroId=r['id'],name=r['name'],apk6RegistryJoin=lod);models.append(m);print(r['id'],key,m['objectCounts'],'missing',len(m['missingPublisher7References']),flush=True)
dependencyJoins=[]
for package in [6014207,6014208,6016601,1600]:
 header=ref/'recovered/audio-runtime/cdn-package-indices'/f'{package}.db';receipt=json.loads(header.with_suffix('.db.source.json').read_text());hb=header.read_bytes();assert sha(hb)==receipt['sha256'];records={r.key.hex():r.offset for r in Database(header).records()}
 dependencyJoins.append({'packageId':package,'headerSha256':sha(hb),'receipt':receipt,'reachableKeys':[k for k in records if any(o['fileKey']==k for m in models for o in m['objects'])]})
probe=ref/'recovered/audio-runtime/cdn-package-indices/1.db';probeReceipt=json.loads(probe.with_suffix('.db.source.json').read_text());probeBytes=probe.read_bytes();assert sha(probeBytes)==probeReceipt['sha256'];missingKeys={r['fileKey']for m in models for r in m['missingPublisher7References']};probeRecords=list(Database(probe).records());headerSearch={'packageId':1,'receipt':probeReceipt,'headerSha256':sha(probeBytes),'recordCount':len(probeRecords),'matchedMissingKeys':[r.key.hex()for r in probeRecords if r.key.hex()in missingKeys],'payloadAcquired':False}
out={'additionalHeaderSearch':headerSearch,'dependencyPackageHeaderJoins':dependencyJoins,'schemaVersion':1,'resourceVersion':'12.1.1.7','installedApkVersion':'12.1.1.6','inventorySha256':sha(inventoryBytes),'decodedQtsPairBytes':sum(f['entry']['size']for p in packages for f in p['acquisition']['files']),'downloadedRangeBytes':sum(f['range'][1]-f['range'][0]+1 for p in packages for f in p['acquisition']['files']),'packages':packages,'sourceFiles':observed,'models':models,'limits':['Five initial exact publisher package-header joins plus four exact reachable dependency-header joins acquired with bounded HTTPS ranges, native MD5 and size checks.','All acquired bytes remain in separate official-resources-12.1.1.7 namespace. No APK.6 files modified or silently substituted.','APK.6 registry fileKey/pathId is checked against actual publisher.7 object; same identity does not prove absent APK.6 payload byte equality.','Missing publisher.7 dependencies are listed even when an APK.6 file happens to exist; no cross-version graph completion is asserted.','The packaged APK.6 type adapter is used to decode same serialized class layouts; this does not assert all.7 gameplay/source behavior is identical.','No runtime target execution, account/terms actions, or app/renderer exports in this task.']};dest=Path('public/reference/native-roster/streamed-acquisition.json');dest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'models':len(models),'decodedQtsPairBytes':out['decodedQtsPairBytes'],'downloadedRangeBytes':out['downloadedRangeBytes'],'sha256':sha(dest.read_bytes())}))
