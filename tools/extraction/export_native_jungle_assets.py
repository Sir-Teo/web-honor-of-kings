#!/usr/bin/env python3
"""Exact selected jungle cfg+difficulty→LOD4 complete renderer inventory/export.
No live target use. Never edits the shared entities manifest.
"""
from pathlib import Path
import argparse,json,hashlib,sys
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
sha=lambda b:hashlib.sha256(b).hexdigest()
def inventory(volume,profile,bindings,output):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={}
 def load(key):
  if key not in cache:
   env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 def resolve(f,r):
  if not int(r['m_PathID']):return None,None
  tf=load(guid_key(f.externals[int(r['m_FileID'])-1].guid))if r['m_FileID']else f
  return tf,tf.objects[int(r['m_PathID'])]
 def filekey(f):return next(k for k,v in cache.items()if v is f)
 p=json.loads(profile.read_bytes());bi=json.loads(bindings.read_bytes());actorInfos={r['logicalActorInfoPath']:r for r in bi['actorInfos']};rows={};models={};unresolved=[]
 for sp in p['profiles']:
  for unit in sp['units']:
   for row in unit['availableConfigRows']:
    key=f"{unit['cfgId']}:{row['difficulty']}"
    if key in rows:continue
    if not row['actorInfoResolved']:
     unresolved.append(dict(cfgDifficulty=key,actorInfoPath=row['actorInfoPath'],reason='Exact source literal ActorInfo join unresolved'));rows[key]=dict(cfgId=unit['cfgId'],difficulty=row['difficulty'],actorInfoPath=row['actorInfoPath'],resolved=False);continue
    ai=actorInfos[row['actorInfoPath']];assert ai['computedFullKey']==row['actorInfoKey']and ai['sourceSha256']==row['actorInfoSha256'];slot=next(s for s in ai['lodSlots']if s['index']==4);assert slot==row['lod4']and slot['packageObjectAvailable']
    mk=slot['fileKey']+':'+str(slot['pathId']);modelId='jungle-'+slot['fileKey']+'-'+str(slot['pathId']).replace('-','n')
    rows[key]=dict(cfgId=unit['cfgId'],difficulty=row['difficulty'],actorInfoPath=row['actorInfoPath'],actorInfoKey=ai['computedFullKey'],actorInfoSha256=ai['sourceSha256'],lod4=slot,modelId=modelId,resolved=True)
    if mk in models:continue
    f=load(slot['fileKey']);go=f.objects[int(slot['pathId'])];assert go.type.name=='GameObject';todo=[]
    for c in go.read_typetree()['m_Component']:
     tf,o=resolve(f,c.get('component',c))
     if o.type.name=='Transform':todo.append((tf,o))
    seen=set();renderers=[];animations=[];nodes=[]
    while todo:
     tf,to=todo.pop(0);identity=(filekey(tf),str(to.path_id))
     if identity in seen:raise ValueError('Repeated/cyclic transform in exact prefab')
     seen.add(identity);td=to.read_typetree();gf,g=resolve(tf,td['m_GameObject']);gd=g.read_typetree();comps=[]
     for c in gd['m_Component']:
      cf,co=resolve(gf,c.get('component',c));comps.append((cf,co))
     node=dict(fileKey=filekey(tf),pathId=str(to.path_id),gameObjectFileKey=filekey(gf),gameObjectPathId=str(g.path_id),name=gd['m_Name'],activeSelf=bool(gd['m_IsActive']),transform=td);nodes.append(node)
     for cf,co in comps:
      if co.type.name in['SkinnedMeshRenderer','MeshRenderer']:
       d=co.read_typetree();mesh=d.get('m_Mesh')
       if mesh is None:
        filters=[(ff,fo)for ff,fo in comps if fo.type.name=='MeshFilter'];assert len(filters)==1
        ff,fo=filters[0];mf,mo=resolve(ff,fo.read_typetree()['m_Mesh'])
       else:mf,mo=resolve(cf,mesh)
       mats=[]
       for i,m in enumerate(d['m_Materials']):
        af,ao=resolve(cf,m);mats.append(dict(slot=i,fileKey=filekey(af)if af else None,pathId=str(ao.path_id)if ao else None,name=ao.read_typetree().get('m_Name')if ao else None))
       renderers.append(dict(id=modelId+'-r'+str(len(renderers)),type=co.type.name,fileKey=filekey(cf),pathId=str(co.path_id),gameObjectFileKey=filekey(gf),gameObjectPathId=str(g.path_id),transformFileKey=filekey(tf),transformPathId=str(to.path_id),meshFileKey=filekey(mf),meshPathId=str(mo.path_id),materials=mats,renderer=d))
      elif co.type.name in['Animation','Animator']:animations.append(dict(type=co.type.name,fileKey=filekey(cf),pathId=str(co.path_id),gameObjectFileKey=filekey(gf),gameObjectPathId=str(g.path_id),data=co.read_typetree()))
     todo.extend(resolve(tf,c)for c in td['m_Children'])
    assert renderers,modelId
    models[mk]=dict(id=modelId,lod4=slot,rootName=go.read_typetree()['m_Name'],renderers=renderers,animationComponents=animations,nodes=nodes)
 result=dict(schemaVersion=1,authority='Only exact selected cfg+difficulty ActorInfo andLOD4 PPtr joins; complete Transform subtree and all supported renderer components inventoried.',profileSha256=sha(profile.read_bytes()),bindingsSha256=sha(bindings.read_bytes()),cfgDifficulty=rows,models=list(models.values()),unresolved=unresolved,sourceFiles={k:sha((volume/(k+'.bin')).read_bytes())for k in sorted(cache)},limits=['LOD4 selected as explicit browser source quality; no live runtimeLOD selection claimed.','No model substitution for unresolved literal ActorInfo16410.','All encountered MeshRenderer/SkinnedMeshRenderer components retained; other component types remain raw/source scene concerns.'])
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(browser_safe(result),indent=2)+'\n');print('models',len(models),'resolvedcfg',sum(r['resolved']for r in rows.values()),'unresolved',len(unresolved),'renderers',[(m['rootName'],len(m['renderers']),[len(r['materials'])for r in m['renderers']])for m in models.values()]);return result
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--volume',type=Path,default=Path('/Users/teodev/Developer/hok-reference/volume-0'));p.add_argument('--profile',type=Path,default=Path('public/reference/native-entities/jungle-profile.json'));p.add_argument('--bindings',type=Path,default=Path('public/reference/native-entities/jungle-resource-bindings.json'));p.add_argument('--inventory',type=Path,required=True);a=p.parse_args();inventory(a.volume,a.profile,a.bindings,a.inventory)
