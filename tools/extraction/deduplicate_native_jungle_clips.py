"""Content-address only identical new jungle clip files; retain all manifest references."""
from pathlib import Path
import hashlib,json,shutil,argparse

def deduplicate(root):
 folder=root/'clips';folder.mkdir(exist_ok=True);old=[];count=0
 for path in sorted((root/'models').glob('*/animations/manifest.json')):
  data=json.loads(path.read_bytes())
  for clip in data['clips']:
   for field,kind in [('file','sample'),('raw_file','raw'),('sourceCurveFile','curves')]:
    if field not in clip:continue
    source=(path.parent/clip[field]).resolve();content=source.read_bytes();digest=hashlib.sha256(content).hexdigest();dest=folder/(digest+'.'+kind+'.json')
    if dest.exists():assert dest.read_bytes()==content
    else:shutil.copyfile(source,dest)
    clip[field]='../../../clips/'+dest.name
    if source!=dest.resolve():old.append(source)
    count+=1
  path.write_text(json.dumps(data,indent=2)+'\n')
 for path in set(old):path.unlink()
 print('clip references',count,'content files',len(list(folder.iterdir())))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);a=p.parse_args();deduplicate(a.root)
