#!/usr/bin/env python3
"""Find actual native UI image paths and Sprite PPtrs; no full inventory JSON."""
import argparse,gc,hashlib,json,re,sqlite3,subprocess
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees

def main():
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();v=a.volume
 candidates=subprocess.run(['rg','-a','-l','-g','*.bin','HeroIcon|BustHero|HeadHero',str(v)],capture_output=True,text=True,check=False)
 if candidates.returncode not in [0,1]:raise RuntimeError(candidates.stderr)
 db=sqlite3.connect(v/'catalog.sqlite');unity_keys={row[0]for row in db.execute('select distinct file_key from objects')};paths=[Path(x)for x in candidates.stdout.splitlines()if Path(x).stem in unity_keys]
 enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');hits=[];errors=[]
 for path in paths:
  try:
   env=UnityPy.load(str(path));attach_packaged_type_trees(env,trees)
   for asset in env.files.values():
    for obj in getattr(asset,'objects',{}).values():
     if obj.type.name!='MonoBehaviour':continue
     try:d=obj.read_typetree()
     except Exception:continue
     found=[]
     for key in ['uilodComp','uiNormalLodComp']:
      value=d.get(key,{})
      if isinstance(value,dict)and re.search('HeroIcon|BustHero|HeadHero',value.get('sourceImagePath',''),re.I):found.append({'field':key,'value':value})
     if found:hits.append({'fileKey':path.stem,'fileSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'pathId':str(obj.path_id),'paths':found,'sprite':d.get('m_Sprite'),'gameObject':d.get('m_GameObject')})
  except Exception as error:errors.append({'fileKey':path.stem,'error':str(error)})
  gc.collect()
 result={'schema':1,'selection':'bounded literal path search followed by exact packaged MonoBehaviour schemas','serializedFilesChecked':len(paths),'hits':hits,'errors':errors,'limits':['Only these literal UI image path families are searched.','Dynamic UI setters and unseen assets remain outside this association set.']};a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'checked':len(paths),'hits':len(hits),'errors':len(errors)}))
if __name__=='__main__':main()
