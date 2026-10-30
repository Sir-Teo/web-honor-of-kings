#!/usr/bin/env python3
"""Export skinned renderers beneath exact ActorInfo-resolved prefab roots."""
import argparse,json
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import export,guid_key,browser_safe

def main():
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('resolved',type=Path);p.add_argument('output',type=Path);p.add_argument('--actor-leaf',action='append',required=True);a=p.parse_args()
 enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');cache={};records=[];proof=[]
 def load(key):
  if key not in cache:
   env=UnityPy.load(str(a.volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 def resolve(f,r):
  target=load(guid_key(f.externals[r['m_FileID']-1].guid))if r['m_FileID']else f
  return target,target.objects[int(r['m_PathID'])]
 for leaf in a.actor_leaf:
  rows=[r for r in json.loads(a.resolved.read_text())['actorInfos']if r['logicalActorInfoPath'].split('/')[-1]==leaf];assert len(rows)==1
  row=rows[0];slot=next(s for s in row['lodSlots']if s['index']==4);assert slot['packageObjectAvailable'];key=slot['fileKey'];f=load(key);go=f.objects[int(slot['pathId'])];assert go.type.name=='GameObject';todo=[]
  for c in go.read_typetree()['m_Component']:
   cf,co=resolve(f,c.get('component',c))
   if co.type.name=='Transform':todo.append((cf,co))
  seen=set();found=[]
  while todo:
   tf,to=todo.pop();identity=(id(tf),to.path_id)
   if identity in seen:continue
   seen.add(identity);td=to.read_typetree();gf,g=resolve(tf,td['m_GameObject'])
   for c in g.read_typetree()['m_Component']:
    cf,co=resolve(gf,c.get('component',c))
    if co.type.name=='SkinnedMeshRenderer':found.append((cf,co))
   todo.extend(resolve(tf,c)for c in td['m_Children'])
  assert len(found)==1,(leaf,len(found));rf,ro=found[0];rkey=next(k for k,v in cache.items()if v is rf);entity_id=slot['logicalPath'].split('/')[-1].lower()+'-'+key
  records.append({'id':entity_id,'key':rkey,'path_id':ro.path_id,'renderer':ro.read_typetree()});proof.append({'id':entity_id,'actorInfo':row['logicalActorInfoPath'],'actorInfoFile':row['computedFullKey'],'prefab':slot,'rendererFile':rkey,'rendererPathId':str(ro.path_id)})
 export(a.volume,a.output,records);(a.output/'resolved-source.json').write_text(json.dumps(browser_safe(proof),indent=2)+'\n')

if __name__=='__main__':main()
