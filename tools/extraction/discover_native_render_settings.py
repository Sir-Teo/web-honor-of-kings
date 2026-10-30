#!/usr/bin/env python3
"""Typed serialized CommonSetting/ExposureSetting candidates, not active selection."""
import argparse,hashlib,json,sqlite3,struct
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import browser_safe,guid_key
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();v=a.reference/'volume-0';out=Path(__file__).resolve().parents[2]/'public/reference/native-lighting/render-setting-candidates.json';enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');db=sqlite3.connect(v/'catalog.sqlite');wanted=['CommonSetting','ExposureSetting','YARenderPipelineAsset'];scripts={pid:name for pid,name in db.execute('select path_id,name from objects where type="MonoScript"')if name in wanted};needles=[struct.pack('<q',i)for i in scripts];rows=[];errors=[];cache={}
def load(k):
 if k not in cache:
  e=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def resolve(f,ref):
 if not ref['m_PathID']:return None,None
 k=guid_key(f.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else next(k for k,x in cache.items()if x is f);af=load(k);return k,af.objects[int(ref['m_PathID'])]
for key,file in db.execute('select key,file from files where key in(select distinct file_key from objects where type="MonoBehaviour")'):
 raw=(v/file).read_bytes()
 if not any(n in raw for n in needles):continue
 try:
  f=load(key)
  for o in f.objects.values():
   if o.type.name!='MonoBehaviour':continue
   try:d=o.read_typetree()
   except Exception:continue
   script=scripts.get(d.get('m_Script',{}).get('m_PathID'))
   if not script:continue
   item={'fileKey':key,'pathId':str(o.path_id),'sourceSha256':hashlib.sha256(raw).hexdigest(),'script':script,'data':d}
   try:
    gk,go=resolve(f,d['m_GameObject']);item['owner']={'fileKey':gk,'pathId':str(go.path_id),'data':go.read_typetree()}if go else None
   except Exception as e:item['ownerResolutionError']=str(e)
   rows.append(item)
 except Exception as e:errors.append({'fileKey':key,'error':str(e)})
result={'schemaVersion':1,'authority':'typed serialized MonoScript identity and exact owner PPtr; no active pipeline selection','scriptIds':{str(k):n for k,n in scripts.items()},'objects':rows,'errors':errors,'limits':['Candidate discovery only; no selected battle/world/camera resource join established.','Absence is limited to retained built-in volume catalog and successfully parsed MonoBehaviours.']};out.write_text(json.dumps(browser_safe(result),indent=2)+'\n');print(json.dumps({'output':str(out),'counts':{s:sum(x['script']==s for x in rows)for s in wanted},'errors':len(errors)}))
