#!/usr/bin/env python3
"""Compact recovered evidence into renderer manifests without 64-bit precision loss."""
import argparse,json
from pathlib import Path
from export_native_heroes import browser_safe

def write_map(folder):
 p=folder/'native-map.json';j=browser_safe(json.loads(p.read_text()));p.write_text(json.dumps(j,indent=2)+'\n')
 compact={'schema':1,'variant':j['variant'],'limits':j['limits'],'objects':[],'materials':{}}
 for o in j['objects']:
  compact['objects'].append({k:o[k]for k in ['name','instance_name','file','sha256','source','mesh_stream','vertex_count','submesh_triangle_counts','materials','unity_bbox']if k in o}|{'enabled':o['renderer']['m_Enabled'],'transform_chain':[{'name':t['name'],'position':t['transform']['m_LocalPosition'],'rotation':t['transform']['m_LocalRotation'],'scale':t['transform']['m_LocalScale']}for t in o['transform_chain']]})
 for key,m in j['materials'].items():
  d=m['data'];compact['materials'][key]={'name':d['m_Name'],'source':m['source'],'shader':d['m_Shader'],'keywords':d.get('m_ValidKeywords',[]),'floats':dict(d['m_SavedProperties']['m_Floats']),'colors':dict(d['m_SavedProperties']['m_Colors']),'textures':[{k:t[k]for k in ['slot','scale','offset','file','sha256','source','stream_key','stream_sha256']}for t in m['textures']]}
 (folder/'manifest.json').write_text(json.dumps(compact,separators=(',',':'))+'\n');return compact

def write_heroes(folder):
 p=folder/'native-materials.json';j=browser_safe(json.loads(p.read_text()));p.write_text(json.dumps(j,indent=2)+'\n');out={'schema':1,'heroes':{}}
 for h in j['heroes']:
  material=h['materials'][0];d=material['data'];out['heroes'][h['hero']]={'mesh_file':h['hero']+'.obj','source':{k:h['mesh'][k]for k in ['file_key','file_sha256','path_id']},'obj_sha256':h['obj_sha256'],'vertex_count':h['vertex_count'],'material_name':d['m_Name'],'textures':{t['slot']:{'file':t['texture']['export']['file'],'sha256':t['texture']['export']['sha256'],'scale':t['scale'],'offset':t['offset'],'stream_key':t['texture']['export']['stream_key'],'stream_sha256':t['texture']['export']['stream_sha256']}for t in material['textures']},'mesh_import_rotation':{'x':-0.7071068286895752,'y':0,'z':0,'w':0.7071068286895752},'coordinates':'Unity source; OBJ export reflects X and reverses winding'}
 (folder/'native-hero-textures.json').write_text(json.dumps(out,indent=2)+'\n');return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('kind',choices=['map','heroes']);p.add_argument('folder',type=Path);a=p.parse_args();out=write_map(a.folder)if a.kind=='map'else write_heroes(a.folder);print('objects',len(out.get('objects',out.get('heroes',{}))))
