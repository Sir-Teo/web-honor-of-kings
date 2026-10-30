#!/usr/bin/env python3
"""Find typed packaged lighting configuration objects by exact MonoScript PPtrs."""
import json,sqlite3,struct,hashlib
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import browser_safe
v=Path('/Users/teodev/Developer/hok-reference/volume-0');out=v.parent/'recovered/lighting-config-candidates.json';enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');c=sqlite3.connect(v/'catalog.sqlite');wanted=['CustomLighting','MessyVLMApplier','VolumetricLightmapResult','EnvironmentLight','ExposureSetting','EnvironmentLightManager','VolumeLightmapApplier','LightmapApplier','LightmapSetting','VLMSetting','YASunLight'];scripts={pid:name for pid,name in c.execute('select path_id,name from objects where type="MonoScript"')if name in wanted};needles=[struct.pack('<q',i)for i in scripts];rows=[];fail=[]
for key,file in c.execute('select key,file from files where key in(select distinct file_key from objects where type="MonoBehaviour")'):
 p=v/file;raw=p.read_bytes()
 if not any(n in raw for n in needles):continue
 try:
  env=UnityPy.load(str(p));attach_packaged_type_trees(env,trees)
  for o in env.objects:
   if o.type.name!='MonoBehaviour':continue
   try:d=o.read_typetree()
   except Exception:continue
   script=scripts.get(d['m_Script']['m_PathID'])
   if script:rows.append({'fileKey':key,'pathId':str(o.path_id),'sha256':hashlib.sha256(raw).hexdigest(),'script':script,'data':d})
 except Exception as e:fail.append({'fileKey':key,'error':str(e)})
out.write_text(json.dumps(browser_safe({'objects':rows,'errors':fail}),indent=2,default=lambda b:{'byteLength':len(b),'sha256':hashlib.sha256(b).hexdigest()}if isinstance(b,bytes)else str(b))+'\n');print('configs',len(rows),'errors',len(fail));print([(r['fileKey'],r['script'],r['data'].get('m_Name'))for r in rows][:60])
