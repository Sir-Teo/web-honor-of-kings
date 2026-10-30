#!/usr/bin/env python3
"""Inspect exact retained roster LOD roots without exporting geometry or images."""
import argparse,collections,hashlib,json
from pathlib import Path
from functools import lru_cache
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();v=a.reference/'volume-0';ip=Path('public/reference/native-roster/full-inventory.json');ib=ip.read_bytes();inventory=json.loads(ib);sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');file_sources={}
@lru_cache(maxsize=64)
def load(k):
 f=v/(k+'.bin');b=f.read_bytes();e=UnityPy.load(str(f));attach_packaged_type_trees(e,trees);file_sources[k]={'sha256':sha(b),'bytes':len(b)};return next(iter(e.files.values()))
def resolve(k,r):
 if not r or not int(r.get('m_PathID',0)):return None
 f=load(k);nk=guid_key(f.externals[r['m_FileID']-1].guid)if r['m_FileID']else k;pid=int(r['m_PathID']);return nk,pid
def inspect(rootkey,rootpid):
 pending=[(rootkey,rootpid,'modelRoot')];seen=set();objects=[];missing=[];edges=[];streams=[]
 while pending:
  k,pid,role=pending.pop();identity=(k,pid)
  if identity in seen:continue
  seen.add(identity)
  try:o=load(k).objects[pid]
  except (FileNotFoundError,KeyError)as e:missing.append({'fileKey':k,'pathId':str(pid),'role':role,'reason':type(e).__name__});continue
  d=o.read_typetree();typ=o.type.name;row={'fileKey':k,'pathId':str(pid),'type':typ,'name':d.get('m_Name'),'role':role};objects.append(row)
  def queue(ref,label):
   target=resolve(k,ref)
   if target:edges.append({'from':k+':'+str(pid),'field':label,'to':target[0]+':'+str(target[1])});pending.append((*target,label))
  if typ=='GameObject':
   for n,c in enumerate(d['m_Component']):queue(c.get('component',c),'m_Component['+str(n)+']')
  elif typ=='Transform':
   queue(d['m_GameObject'],'m_GameObject')
   for n,c in enumerate(d['m_Children']):queue(c,'m_Children['+str(n)+']')
  elif typ in['MeshFilter','SkinnedMeshRenderer','MeshRenderer']:
   queue(d.get('m_Mesh'),'m_Mesh')
   for n,c in enumerate(d.get('m_Materials',[])):queue(c,'m_Materials['+str(n)+']')
   row['boneReferenceCount']=len(d.get('m_Bones',[]))
  elif typ=='Animation':
   queue(d.get('m_Animation'),'m_Animation')
   for n,c in enumerate(d.get('m_Animations',[])):queue(c,'m_Animations['+str(n)+']')
  elif typ=='Animator':queue(d.get('m_Controller'),'m_Controller');queue(d.get('m_Avatar'),'m_Avatar')
  elif typ=='AnimatorController':
   for n,c in enumerate(d.get('m_AnimationClips',[])):queue(c,'m_AnimationClips['+str(n)+']')
  elif typ=='AnimatorOverrideController':
   queue(d.get('m_Controller'),'m_Controller')
   for n,c in enumerate(d.get('m_Clips',[])):
    for label in['m_OriginalClip','m_OverrideClip']:queue(c.get(label),f'm_Clips[{n}].{label}')
  elif typ=='Material':
   for name,env in d.get('m_SavedProperties',{}).get('m_TexEnvs',[]):queue(env.get('m_Texture'),'m_TexEnvs.'+name)
  # Mesh and texture streams use exact normalized serialized path and extent.
  for label in['m_StreamData','m_StreamingInfo']:
   stream=d.get(label)
   if not isinstance(stream,dict)or not stream.get('path'):continue
   sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());f=v/(sk+'.bin');offset=int(stream['offset']);size=int(stream['size']);status={'owner':k+':'+str(pid),'type':typ,'path':stream['path'],'fileKey':sk,'offset':offset,'size':size,'present':f.exists()}
   if f.exists():status.update(availableBytes=f.stat().st_size,extentValid=0<=offset<=offset+size<=f.stat().st_size,sha256=sha(f.read_bytes()))
   streams.append(status)
 return {'root':rootkey+':'+str(rootpid),'objectCounts':dict(collections.Counter(x['type']for x in objects)),'objects':objects,'edges':edges,'missingReferences':missing,'streams':streams,'missingStreamCount':sum(not s['present']or not s.get('extentValid')for s in streams)}
models={}
for row in inventory['rows']:
 for lod in row['modelLodSlots']:
  if not lod.get('packageObjectPresent'):continue
  identity=lod['fileKey']+':'+lod['pathId']
  if identity not in models:
   models[identity]=inspect(lod['fileKey'],int(lod['pathId']));print('model',identity,models[identity]['objectCounts'],'missing',len(models[identity]['missingReferences']),models[identity]['missingStreamCount'],flush=True)
for identity,m in models.items():m['heroConfigIds']=sorted({r['id']for r in inventory['rows']for s in r['modelLodSlots']if s.get('fileKey','')+':'+s.get('pathId','')==identity});m['authoredLodSlots']=sorted({s['slot']for r in inventory['rows']for s in r['modelLodSlots']if s.get('fileKey','')+':'+s.get('pathId','')==identity})
out={'schemaVersion':1,'apkVersion':inventory['apkVersion'],'apkSha256':inventory['apkSha256'],'inventorySha256':sha(ib),'models':models,'sourceFiles':file_sources,'limits':['Serialized default hierarchy/components and explicit model/mesh/material/texture/controller/avatar/clip links only. No object invoked or active quality selection observed.','Root availability is not shader parity, ready-to-use browser rig, decoded animation correctness, gameplay AGE/action binding or full skin support.','Only source APK.6 volume0 is used; corrected same-APK reconstruction streams outside this volume are not silently merged.','Missing serialized PPtrs and texture/mesh stream extents stay explicit; no replacement model, clip or texture is substituted.']};dest=Path('public/reference/native-roster/model-availability.json');dest.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print('models',len(models),'sha256',sha(dest.read_bytes()))
