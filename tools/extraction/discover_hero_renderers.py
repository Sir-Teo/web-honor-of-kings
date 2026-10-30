#!/usr/bin/env python3
"""Find exact renderer references for the three packaged hero mesh candidates."""
import argparse,json,sqlite3
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');c=sqlite3.connect(a.volume/'catalog.sqlite');targets={6118911330450530779,-703958777874204688,3304546183092101635};found=[];errors=[]
for key,pid in c.execute("SELECT file_key,path_id FROM objects WHERE type='SkinnedMeshRenderer'"):
 try:
  env=UnityPy.load(str(a.volume/(key+'.bin')));attach_packaged_type_trees(env,trees);obj=next(o for o in env.objects if o.path_id==pid);data=obj.read_typetree()
  if data['m_Mesh']['m_PathID']in targets:found.append({'key':key,'path_id':pid,'renderer':data})
 except Exception as e:errors.append({'file':key,'path_id':pid,'error':str(e)[:200]})
if errors:raise ValueError('Renderer discovery failed: '+json.dumps(errors[:3]))
a.output.write_text(json.dumps(found,indent=2)+'\n');print('renderers',len(found))
