#!/usr/bin/env python3
"""Package exact extracted entity templates in the native scene/rig browser schema."""
import argparse,json,shutil
from pathlib import Path
from export_native_heroes import browser_safe
p=argparse.ArgumentParser();p.add_argument('skinned_export',type=Path);p.add_argument('destination',type=Path);a=p.parse_args();a.destination.mkdir(exist_ok=True,parents=True);indexpath=a.destination/'manifest.json';index=json.loads(indexpath.read_text())if indexpath.exists()else{'schema':1,'entities':{}};rows=json.loads((a.skinned_export/'native-materials.json').read_text())['heroes']
for h in rows:
 id=h['hero'];out=a.destination/'minions'/id;out.mkdir(exist_ok=True,parents=True);renderer=h['renderer']['renderer'];nodes=list(h['hierarchy'].values());byid={str(n['path_id']):n for n in nodes};meshnode=next(n for n in nodes if str(n['transform']['m_GameObject']['m_PathID'])==str(renderer['m_GameObject']['m_PathID']));chain=[];n=meshnode
 while True:
  d=n['transform'];chain.append({'name':n['name'],'position':d['m_LocalPosition'],'rotation':d['m_LocalRotation'],'scale':d['m_LocalScale']})
  if not int(d['m_Father']['m_PathID']):break
  n=byid[str(d['m_Father']['m_PathID'])]
 mats={};names=[]
 for m in h['materials']:
  d=m['data'];name=d['m_Name']+'-'+m['file_key'];names.append(name);tex=[]
  for t in m['textures']:
   e=t['texture']['export'];shutil.copyfile(a.skinned_export/e['file'],out/e['file']);tex.append({'slot':t['slot'],'scale':t['scale'],'offset':t['offset'],'file':e['file'],'sha256':e['sha256'],'stream_key':e['stream_key'],'stream_sha256':e['stream_sha256']})
  mats[name]={'name':d['m_Name'],'source':{k:m[k]for k in ['file_key','file_sha256','path_id']},'shader':d['m_Shader'],'floats':dict(d['m_SavedProperties']['m_Floats']),'colors':dict(d['m_SavedProperties']['m_Colors']),'textures':tex}
 file=id+'.obj';rig=id+'.rig.json';shutil.copyfile(a.skinned_export/file,out/file);shutil.copyfile(a.skinned_export/rig,out/rig)
 manifest={'schema':1,'variant':'packaged skinned entity static template '+id,'objects':[{'name':h['mesh']['data']['m_Name'],'instance_name':h['mesh']['data']['m_Name'],'file':file,'sha256':h['obj_sha256'],'source':{k:h['mesh'][k]for k in ['file_key','file_sha256','path_id']},'vertex_count':h['vertex_count'],'submesh_triangle_counts':[h['triangle_count']],'materials':names,'enabled':renderer['m_Enabled'],'transform_chain':chain}],'materials':mats,'rig':rig,'limits':['Static template scene and complete rig recovered. Native prefab/model identifiers are retained; gameplay camp/type/placement association requires configuration joins.']}
 (out/'manifest.json').write_text(json.dumps(browser_safe(manifest),separators=(',',':'))+'\n');index['entities'][id]={'kind':'skinned','manifest':'minions/'+id+'/manifest.json','rig':'minions/'+id+'/'+rig,'native_model_name':h['mesh']['data']['m_Name'],'source_prefab':chain[-1]['name'],'vertex_count':h['vertex_count']}
indexpath.write_text(json.dumps(browser_safe(index),indent=2)+'\n');print('entities',len(index['entities']))
