#!/usr/bin/env python3
"""Locate terrain/tower MeshFilter references using exact packaged type trees."""
import argparse,sqlite3,json,struct,UnityPy
from pathlib import Path
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
enable_volume_variant();root=args.volume;c=sqlite3.connect(root/'catalog.sqlite');targets={pid:(name,key)for name,key,pid in c.execute("select name,file_key,path_id from objects where type='Mesh' and (name like 'TerrainPlane_T_%' or name like 'PVP_M_Tower%_01_LOD4')")};packed={struct.pack('<q',p):p for p in targets};trees=load_packaged_type_trees(root/'7e9a5d098c1ae3fa.bin');found=[];candidates=0
for key,file in c.execute('select key,file from files'):
 b=(root/file).read_bytes()
 if not any(x in b for x in packed):continue
 candidates+=1;e=UnityPy.load(str(root/file));attach_packaged_type_trees(e,trees)
 for o in e.objects:
  if o.type.name!='MeshFilter':continue
  d=o.read_typetree();pid=d['m_Mesh']['m_PathID']
  if pid in targets:found.append({'file_key':key,'path_id':o.path_id,'mesh_name':targets[pid][0],'mesh_key':targets[pid][1],'filter':d})
print('candidates',candidates,'filters',len(found));args.output.write_text(json.dumps(found,indent=2));print([(x['mesh_name'],x['file_key'])for x in found])
