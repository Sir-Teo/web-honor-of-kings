#!/usr/bin/env python3
"""Exact source-derived artist candidates and packaged Lowest→current LOW graph.
Offline only; does not establish runtime winning resource or mutate renderer assets.
"""
from pathlib import Path
import json,hashlib,struct,sys
import UnityPy
from qtsk_db import Database
from export_native_heroes import hash_bytes,guid_key
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
R=Path(__file__).resolve().parents[2];F=Path('/Users/teodev/Developer/hok-reference');V=F/'volume-0';O=F/'recovered/terrain-selected-source'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
capture=F/'recovered/current-tutorial/selected-artist-1028-c/selected-artist-context.json';ob=json.loads(capture.read_text());assert ob['allUsedPointerAndStringAnchorsStable']and ob['artistPath']=='ART_Valley_01_High_Artist';strings=ob['lodInputs']['strings'];old=strings['replace-old']['value'];assert old=='_High'
base=ob['artistPath'];names=[base.replace(old,strings['replace-index'+str(i)]['value'])if i!=2 else base for i in range(5)];fmt=strings['newbie-base-format']['value'];suffix=strings['candidate-suffix']['value'];assert fmt=='SceneExport/Artist/{0}/{0}'and suffix=='.asset'
registryPath=V/'d9a717596b9b9855.bin';registry={r.key:bytes(r.value)for r in Database(registryPath).records()}
def lookup(logical):
 canonical=('Shared/'+logical).lower();key=hash_bytes(canonical.encode());value=registry[bytes.fromhex(key)];assert len(value)==16
 return {'logicalPathWithoutExtension':logical,'canonicalHashInput':canonical,'full64RegistryKey':key,'fileKey':value[:8].hex(),'pathId':str(struct.unpack_from('<q',value,8)[0])}
candidates=[{'index':i,'artistName':n,'candidateResourceName':fmt.format(n)+suffix,**lookup(fmt.format(n))}for i,n in enumerate(names)]
assert candidates[2]['fileKey']=='5bb9cae2e99de1b6'and candidates[4]['fileKey']=='5eb54bd90cd9c1a7'
enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin');cache={}
def load(key):
 if key not in cache:
  env=UnityPy.load(str(V/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
 return cache[key]
def pp(f,p):
 key=guid_key(f.externals[p['m_FileID']-1].guid)if p['m_FileID']else next(k for k,v in cache.items()if v is f)
 return key,str(p['m_PathID'])
lowest=candidates[4];f=load(lowest['fileKey']);artist=f.objects[int(lowest['pathId'])].read_typetree();assert artist['m_Name']==names[4];dk,dp=pp(f,artist['levelDom']);tf=load(dk);ta=tf.objects[int(dp)].read_typetree();payload=ta['m_Script'];payload=payload.encode('utf8','surrogateescape')if isinstance(payload,str)else bytes(payload);assert payload==(O/'lowest-dom.bin').read_bytes();dom=json.loads((O/'lowest-dom.json').read_text());assert dom['sha256']==hashlib.sha256(payload).hexdigest()
root=dom['root'];arp=root['attributes']['ARP']['utf8'];count=int(root['attributes']['ARPCNT']['utf8']);assert count==4
flat=[];chunks=[]
for i in range(count):
 row=lookup(arp.removesuffix('.asset')+'_'+str(i));ff=load(row['fileKey']);d=ff.objects[int(row['pathId'])].read_typetree();entries=[]
 for p in d['m_prefabObjects']:
  k,pid=pp(ff,p);obj=load(k).objects[int(pid)];data=obj.read_typetree();entry={'ordinal':len(flat),'fileKey':k,'pathId':pid,'type':obj.type.name,'name':data.get('m_Name'),'sourceSha256':sha(V/(k+'.bin'))};flat.append(entry);entries.append(entry)
 chunks.append({**row,'chunkIndex':i,'sourceSha256':sha(V/(row['fileKey']+'.bin')),'objects':entries})
def walk(n):
 yield n
 for c in n['children']:yield from walk(c)
scene=next(n for n in walk(root)if n['attributes'].get('ON',{}).get('utf8')=='SceneMesh');assert scene['attributes']['PFB']['utf8']=='PrefabAssets4';mesh=flat[4];assert mesh['fileKey']=='b4656865e637bd37'and mesh['pathId']=='-2318398297657398141'and mesh['name']=='SceneMesh_Export'
proof=R/'public/reference/native-lighting/artist-reference-proof.json'
out={'schemaVersion':1,'authority':'Exact source-derived candidate strings/full64 packaged registry matches and decoded Lowest artist reference graph; no runtime resource query/load/mesh observation.','candidateInputs':{'capture':str(capture),'sha256':sha(capture),'allAnchorsStable':True,'baseArtist':base,'format':fmt,'suffix':suffix},'registry':{'path':str(registryPath),'sha256':sha(registryPath),'namespaceProof':'public/reference/native-actorinfo/resource-prefix-proof.json'},'candidates':candidates,'lowestArtist':{**lowest,'sourceSha256':sha(V/(lowest['fileKey']+'.bin')),'name':artist['m_Name'],'levelDom':{'fileKey':dk,'pathId':dp,'sourceSha256':sha(V/(dk+'.bin')),'payloadBytes':len(payload),'payloadSha256':hashlib.sha256(payload).hexdigest(),'decodedPath':str(O/'lowest-dom.json'),'nodeCount':dom['nodeCount'],'rootAttributes':root['attributes'],'rootTransform':next(c for c in root['children']if c['nodeName']=='T'),'sceneMeshNode':{'offset':scene['offset'],'size':scene['size'],'attributes':scene['attributes'],'transformOverrides':[c for c in scene['children']if c['nodeName']=='T']}}},'referenceLoader':{'path':str(proof.relative_to(R)),'sha256':sha(proof),'fact':'Source loader appends each ordered ref_N m_prefabObjects array then resolves PrefabAssets ordinal. Same loader used here; not guessed flattening.'},'chunks':chunks,'flatObjects':flat,'boundCurrentLowGeometry':mesh,'conclusion':'Packaged ART_Valley_01_Lowest_Artist positively binds current LOW SceneMesh_Export b465... through PrefabAssets4. Actual runtime selected suffix/resource and instantiated sharedMesh remain separate.','limits':['All5 candidate resources are present in retained APK-source registry; this does not execute or prove current patched runtime IsResourceExist outcome.','Current source-derived LOD return is not established merely by cached quality4; no winning candidate asserted here.','No LOW/HIGH assets, map selection, scale or transforms changed.']}
p=R/'public/reference/native-scene/lowest-artist-graph.json';p.write_text(json.dumps(out,indent=2)+'\n');print(p,sha(p))
