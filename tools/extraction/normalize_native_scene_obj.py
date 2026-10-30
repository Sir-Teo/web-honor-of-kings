#!/usr/bin/env python3
"""Make shared scene OBJ files independent of per-instance material overrides.

Unity renderer slots remain authoritative in manifests. Only mtllib/usemtl lines
are removed; vertex, UV, normal, face and submesh-group records remain identical.
"""
import argparse,hashlib,json
from pathlib import Path

def normalize(folder):
 manifests=[p for p in [folder/'native-map.json',folder/'manifest.json']if p.exists()];docs=[(p,json.loads(p.read_text()))for p in manifests];files={o['file']for _,j in docs for o in j.get('objects',[])};hashes={};changed=0
 for filename in files:
  p=folder/filename;raw=p.read_bytes();clean=b''.join(line for line in raw.splitlines(keepends=True)if not line.startswith((b'mtllib ',b'usemtl ')))
  if clean!=raw:p.write_bytes(clean);changed+=1
  hashes[filename]=hashlib.sha256(clean).hexdigest()
 for p,j in docs:
  for o in j.get('objects',[]):o['sha256']=hashes[o['file']]
  p.write_text(json.dumps(j,separators=(',',':'))+'\n'if p.name=='manifest.json'else json.dumps(j,indent=2)+'\n')
 return {'folder':str(folder),'files':len(files),'changed':changed}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('folders',nargs='+',type=Path);a=p.parse_args()
 for f in a.folders:print(normalize(f))
