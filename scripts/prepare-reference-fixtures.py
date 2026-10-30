#!/usr/bin/env python3
"""Package exact audited read-only test inputs, independent of the capture machine."""
import argparse,gzip,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--inventory',type=Path,required=True);args=p.parse_args()
root=Path(__file__).resolve().parents[1];out=root/'test-fixtures/native-reference';(out/'blobs').mkdir(parents=True,exist_ok=True)
original='/Users/teodev/Developer/hok-reference/';entries={};total=0
for name in json.loads(args.inventory.read_text()):
 source=Path(name);assert str(source).startswith(original);data=source.read_bytes();sha=hashlib.sha256(data).hexdigest()
 blob=out/'blobs'/(sha+'.gz')
 if not blob.exists():blob.write_bytes(gzip.compress(data,mtime=0))
 entries[str(source)[len(original):]]={'sha256':sha,'bytes':len(data)};total+=len(data)
manifest={'schemaVersion':1,'originalRoot':original,'originalRepositoryRoot':'/Users/teodev/Developer/web-honor-of-kings/',
 'purpose':'Exact original bytes required by the full regression suite; historical proof paths and hashes are preserved. No native calls or expected-result substitutions.',
 'files':entries}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'paths':len(entries),'uniqueBlobs':len(list((out/'blobs').glob('*.gz'))),'originalBytes':total,'compressedBytes':sum(f.stat().st_size for f in (out/'blobs').glob('*.gz'))}))
