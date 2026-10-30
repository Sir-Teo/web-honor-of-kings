#!/usr/bin/env python3
"""Check independent exported-file hashes, channel extents and JSON precision."""
import argparse,hashlib,json,math
from pathlib import Path

def check(root):
 counts={'scene_instances':0,'file_hashes':0,'clips':0,'transform_tracks':0,'property_tracks':0};seen=set()
 def sha(folder,name,expected):
  p=folder/name;identity=(str(p),expected)
  if identity in seen:return
  actual=hashlib.sha256(p.read_bytes()).hexdigest();assert actual==expected,f'SHA mismatch {p}';seen.add(identity);counts['file_hashes']+=1
 def ids(x,key=''):
  if isinstance(x,dict):
   for k,v in x.items():ids(v,k)
  elif isinstance(x,list):
   for v in x:ids(v,key)
  elif key in ['path_id','m_PathID','filter_path_id']:assert isinstance(x,str),f'Unsafe ID {key}:{x}'
  elif isinstance(x,int)and not isinstance(x,bool):assert abs(x)<=9007199254740991,f'Unsafe JSON integer {key}:{x}'
 for p in root.rglob('manifest.json'):
  j=json.loads(p.read_text())
  if 'objects'in j and 'materials'in j:
   ids(j)
   for o in j['objects']:
    sha(p.parent,o['file'],o['sha256']);counts['scene_instances']+=1
    if 'attributes'in o:sha(p.parent,o['attributes']['file'],o['attributes']['sha256'])
   for m in j['materials'].values():
    for t in m['textures']:sha(p.parent,t['file'],t['sha256'])
  if 'shaders'in j:
   ids(j)
   for s in j['shaders']:
    for program in s['programs']:sha(p.parent,program['file'],program['text_sha256'])
  clips=j.get('clips',[])
  if 'heroes'in j and isinstance(j['heroes'],dict):clips=[c for h in j['heroes'].values()for c in h['clips']]
  for item in clips:
   if 'file'not in item:continue
   c=json.loads((p.parent/item['file']).read_text());times=c['times'];assert times and all(math.isfinite(x)for x in times);assert times==sorted(times)
   counts['clips']+=1
   for key in ['tracks','property_tracks','unresolved_tracks']:
    for t in c.get(key,[]):
     assert len(t['values'])==len(times)*t['width'];assert all(math.isfinite(v)for v in t['values'])
     if key=='tracks':counts['transform_tracks']+=1
     elif key=='property_tracks':counts['property_tracks']+=1
 hero=root/'heroes/native-materials.json'
 if hero.exists():
  j=json.loads(hero.read_text());ids(j)
  for h in j['heroes']:
   sha(hero.parent,h['hero']+'.obj',h['obj_sha256'])
   for m in h['materials']:
    for t in m['textures']:e=t['texture']['export'];sha(hero.parent,e['file'],e['sha256'])
 return counts
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);a=p.parse_args();print(json.dumps(check(a.root)))
