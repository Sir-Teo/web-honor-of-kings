#!/usr/bin/env python3
"""Complete packaged hero Transform subtrees without re-exporting meshes/textures.

Checks every existing transform against the source, follows exact parent/child
pointers through the packaged external GUID table, and preserves decimal IDs.
"""
import argparse,hashlib,json
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe


def complete(volume,source):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={}
 original=source.read_bytes();data=json.loads(original);summary=[]
 def load(k):
  if k not in cache:
   e=UnityPy.load(str(volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
  return cache[k]
 def resolve(f,p):
  if not int(p['m_PathID']):return None,None
  target=load(guid_key(f.externals[p['m_FileID']-1].guid))if p['m_FileID']else f
  return target,target.objects[int(p['m_PathID'])]
 def key(f):return next(k for k,v in cache.items()if v is f)
 for h in data['heroes']:
  old=h['hierarchy'];before=len(old);full={};pending=[(load(n['file_key']),int(n['path_id']))for n in old.values()]
  while pending:
   f,pid=pending.pop();obj=f.objects[pid];k=key(f);ident=k+':'+str(pid)
   if ident in full:continue
   assert obj.type.name=='Transform'
   t=obj.read_typetree();gf,go=resolve(f,t['m_GameObject']);name=go.read_typetree()['m_Name']
   node=browser_safe({'file_key':k,'path_id':str(pid),'name':name,'transform':t})
   if ident in old:assert node==old[ident],f'Source transform changed: {ident}'
   full[ident]=node
   for ptr in [t['m_Father'],*t['m_Children']]:
    cf,co=resolve(f,ptr)
    if co is not None:pending.append((cf,co.path_id))
  assert set(old)<=set(full)
  # Keep all existing indices stable; append newly recovered children only.
  h['hierarchy']={**old,**{k:v for k,v in full.items()if k not in old}}
  h['hierarchy_scope']='Complete Transform subtree(s) reachable from recovered hero prefab root, including all unweighted children'
  h['hierarchy_source_files']=[{'file_key':k,'sha256':hashlib.sha256((volume/(k+'.bin')).read_bytes()).hexdigest()}for k in sorted({n['file_key']for n in full.values()})]
  summary.append({'hero':h['hero'],'oldNodes':before,'fullNodes':len(full),'newNodes':[{'id':n['path_id'],'name':n['name']}for k,n in full.items()if k not in old]})
 source.write_text(json.dumps(browser_safe(data),indent=2)+'\n')
 report={'inputSha256':hashlib.sha256(original).hexdigest(),'outputSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'heroes':summary,'limits':['Recovering helper transforms does not prove the correct animation LOD or clip binding.']}
 (source.parent/'hierarchy-completion.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(summary,indent=2))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('--source',type=Path,default=Path('public/assets/native/heroes/native-materials.json'));a=p.parse_args();complete(a.volume,a.source)
