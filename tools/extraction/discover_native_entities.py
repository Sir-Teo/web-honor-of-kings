#!/usr/bin/env python3
"""Find packaged minion renderers and station/tower prefab mesh references."""
import argparse,json,sqlite3,struct
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');c=sqlite3.connect(a.volume/'catalog.sqlite');targets={pid:name for pid,name in c.execute("select path_id,name from objects where type='Mesh' and (name like 'Mst_Bingxian%'or name like 'Mst_Super%Soldier%'or name like 'Mst_Truck%'or name like 'PVP_%Station%'or name like 'PVP_%Tower%')")};packed={struct.pack('<q',x)for x in targets};found=[]
for key,file in c.execute('select key,file from files'):
 b=(a.volume/file).read_bytes()
 if not any(x in b for x in packed):continue
 env=UnityPy.load(str(a.volume/file));attach_packaged_type_trees(env,trees)
 for o in env.objects:
  if o.type.name not in ['MeshFilter','SkinnedMeshRenderer']:continue
  d=o.read_typetree();pid=d['m_Mesh']['m_PathID']
  if pid in targets:found.append({'file_key':key,'path_id':str(o.path_id),'type':o.type.name,'mesh_name_candidate':targets[pid],'data':d})
a.output.write_text(json.dumps(found,indent=2)+'\n');print('references',len(found));print([(x['mesh_name_candidate'],x['file_key'],x['type'])for x in found])
