#!/usr/bin/env python3
"""Copy decoded entity clips and link compact manifests, retaining error evidence."""
import argparse,json,shutil
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('export',type=Path);p.add_argument('entities',type=Path);a=p.parse_args();j=json.loads((a.export/'manifest.json').read_text());index_path=a.entities/'manifest.json';index=json.loads(index_path.read_text());count=0
for id,h in j['heroes'].items():
 folder=a.entities/'minions'/id/'animations';folder.mkdir(exist_ok=True,parents=True)
 for clip in h['clips']:
  clip.pop('raw_file',None)
  if 'file'in clip:shutil.copyfile(a.export/clip['file'],folder/clip['file']);count+=1
 (folder/'manifest.json').write_text(json.dumps({'schema':1,'clips':h['clips'],'errors':h['errors']},indent=2)+'\n');index['entities'][id]['animations']='minions/'+id+'/animations/manifest.json'
index_path.write_text(json.dumps(index,indent=2)+'\n');print('decoded clips',count)
