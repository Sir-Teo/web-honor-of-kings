"""Retain the selected212 exact table86 rows without changing sealed inputs."""
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
p=root/'public/reference/native-jungle-config/configured-actors.json';base=json.loads(p.read_bytes());dynamic=base['dynamicTable'];source=(ref/'volume-0'/(dynamic['sourceKey']+'.bin')).read_bytes();assert sha(source)==dynamic['sha256']
entries=[];dump=bytearray()
for id,rows in dynamic['rows'].items():
 for row in rows:
  raw=source[row['sourceRowOffset']:row['sourceRowOffset']+76];assert sha(raw)==row['sourceRowSha256']
  entries.append({'dynamicId':int(id),'sourceRowIndex':row['sourceRowIndex'],'sourceRowOffset':row['sourceRowOffset'],'selectedByteOffset':len(dump),'sha256':sha(raw)});dump.extend(raw)
f=p.with_name('dynamic-selected-rows.bin');f.write_bytes(dump)
proof={'schemaVersion':1,'scope':'Selected original table86 source rows, exact parent source-table row indices; no runtime execution claim.','dependency':{'url':'/reference/native-jungle-config/configured-actors.json','sha256':sha(p.read_bytes())},'sourceTable':{'key':dynamic['sourceKey'],'sha256':dynamic['sha256']},'dump':{'url':'/reference/native-jungle-config/'+f.name,'sha256':sha(dump),'bytes':len(dump),'stride':76},'entries':entries}
out=p.with_name('dynamic-selected-source.json');out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'rows':len(entries),'bytes':len(dump),'sha256':sha(out.read_bytes())}))
