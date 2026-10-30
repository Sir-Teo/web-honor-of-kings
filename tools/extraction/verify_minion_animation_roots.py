#!/usr/bin/env python3
"""Verify profile Animation roots and exact referenced clip identities in source.
No animation-root selection by bone-name suffix or inferred prefab conventions.
"""
import argparse,hashlib,json
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key


def verify(volume,profile_path,output):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};reference=json.loads(profile_path.read_text());results=[]
 if 'units'in reference:
  unique={u['templateId']:u for u in reference['units'].values()if u['templateId']};profiles={'native':{'all':{id:{'templateId':id,'rig':u['rig'],'animations':u['animations'],'sourceProof':{'rootPPtr':u['registryRoot']}}for id,u in sorted(unique.items())}}}
 else:profiles=reference['profiles']
 def load(key):
  if key not in cache:
   env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 def resolve(f,ptr):
  if not int(ptr['m_PathID']):return None,None
  ff=load(guid_key(f.externals[ptr['m_FileID']-1].guid))if ptr['m_FileID']else f
  return ff,ff.objects[int(ptr['m_PathID'])]
 def key(f):return next(k for k,v in cache.items()if v is f)
 def identity(f,o):return {'fileKey':key(f),'pathId':str(o.path_id)}
 for team,lanes in profiles.items():
  for lane,roles in lanes.items():
   for role,p in roles.items():
    root=p['sourceProof']['rootPPtr'];f=load(root['fileKey']);go=f.objects[int(root['gameObjectPathId'])];g=go.read_typetree();animations=[];transforms=[]
    for component in g['m_Component']:
     cf,co=resolve(f,component.get('component',component))
     if co.type.name=='Animation':animations.append((cf,co))
     if co.type.name=='Transform':transforms.append((cf,co))
    assert len(animations)==len(transforms)==1,(p['templateId'],len(animations),len(transforms));af,ao=animations[0];tf,to=transforms[0];a=ao.read_typetree();td=to.read_typetree();agf,ago=resolve(af,a['m_GameObject']);assert identity(agf,ago)==identity(f,go)
    rig_path=Path('public'+p['rig']);rig=json.loads(rig_path.read_text());rig_roots=[n for n in rig['nodes']if n['parent']<0];assert len(rig_roots)==1;rig_root=rig_roots[0];assert rig_root['id']==str(to.path_id)and rig_root['fileKey']==key(tf)and rig_root['gameObjectId']==str(go.path_id)
    assert int(td['m_Father']['m_PathID'])==0
    refs=[]
    for ptr in a['m_Animations']:
     cf,clip=resolve(af,ptr)
     if clip is not None:refs.append(identity(cf,clip))
    manifest_path=Path('public'+p['animations']);manifest=json.loads(manifest_path.read_text());exported=[{'fileKey':c['source']['file_key'],'pathId':str(c['source']['path_id'])}for c in manifest['clips']];assert {tuple(r.values())for r in refs}=={tuple(r.values())for r in exported}
    default_field=next((name for name in ['m_Animation','m_DefaultAnimation']if name in a),None);default_ref=None
    if default_field:
     df,do=resolve(af,a[default_field]);default_ref=identity(df,do)if do is not None else None
    clip_summary=[]
    for clip in manifest['clips']:
     if not clip.get('file'):continue
     path=manifest_path.parent/clip['file'];d=json.loads(path.read_text());empty=[{'attribute':t['attribute'],'width':t['width']}for t in d['tracks']if t['path']==''];properties=d.get('property_tracks',[])
     clip_summary.append({'name':clip['name'],'source':clip['source'],'decodedSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'emptyPathTracks':empty,'propertyTracks':[{'path':t['path'],'attribute':t['attribute'],'targetClass':t.get('target_class')}for t in properties]})
    results.append({'team':team,'lane':lane,'role':role,'templateId':p['templateId'],'prefabRoot':identity(f,go),'prefabRootName':g['m_Name'],'animationComponent':identity(af,ao),'animationOwner':identity(agf,ago),'animationRootTransform':identity(tf,to),'relativeRootPath':'','sourceFileSha256':hashlib.sha256((volume/(key(af)+'.bin')).read_bytes()).hexdigest(),'rigSha256':hashlib.sha256(rig_path.read_bytes()).hexdigest(),'animationManifestSha256':hashlib.sha256(manifest_path.read_bytes()).hexdigest(),'defaultAnimationReference':default_ref,'componentFlags':{k:v for k,v in a.items()if k not in ['m_GameObject','m_Animations',default_field]},'clipReferences':refs,'exportedClips':clip_summary})
 selection=[{'team':team,'lane':lane,'role':role,'templateId':p['templateId'],'rootPPtr':p['sourceProof']['rootPPtr'],'rig':p['rig'],'animations':p['animations']}for team,lanes in profiles.items()for lane,roles in lanes.items()for role,p in roles.items()]
 out={'schemaVersion':1,'authority':'Exact packaged Animation component owner/Transform and clip PPtr joins','profilePath':str(profile_path),'selectionProjection':selection,'selectionProjectionSha256':hashlib.sha256(json.dumps(selection,sort_keys=True,separators=(',',':')).encode()).hexdigest(),'templates':results,'limits':['The selection projection hashes only the relevant profile asset/root fields, allowing this independent source proof to be included in the generated profile without a circular whole-file hash.','Animation component root and clip ownership are proven; native controller state selection and object-property track rendering remain separate.']};output.write_text(json.dumps(out,indent=2)+'\n');print('verified roots',len(results),'clips',sum(len(x['exportedClips'])for x in results),'empty-root tracks',sum(len(c['emptyPathTracks'])for x in results for c in x['exportedClips']),'property tracks',sum(len(c['propertyTracks'])for x in results for c in x['exportedClips']))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('profile',type=Path);p.add_argument('output',type=Path);a=p.parse_args();verify(a.volume,a.profile,a.output)
