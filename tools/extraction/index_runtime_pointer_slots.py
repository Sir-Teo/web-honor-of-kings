#!/usr/bin/env python3
"""Index observed selected-library pointer cells; do not claim caller semantics."""
import argparse,hashlib,json,sqlite3,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('manifest',type=Path);p.add_argument('methods',type=Path);p.add_argument('output',type=Path);a=p.parse_args();m=json.loads(a.manifest.read_text());bias=int(m['loadBias'],16);known={x[0]for x in sqlite3.connect(a.methods).execute('select distinct rva from methods where rva is not null')};rows=[]
for part in m['parts']:
 b=Path(part['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==part['sha256'];start=int(part['rva'],16);assert start%8==0 and len(b)%8==0
 for i,(pointer,)in enumerate(struct.iter_unpack('<Q',b)):
  target=pointer-bias
  if target%4==0 and 0x349d400<=target<0xe7a8f80:rows.append((start+8*i,pointer,target,int(target in known)))
if a.output.exists():raise SystemExit('Analysis output already exists')
c=sqlite3.connect(a.output);c.executescript('CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT);CREATE TABLE slots(slot_rva INTEGER PRIMARY KEY,runtime_pointer INTEGER,target_rva INTEGER,target_in_method_map INTEGER);CREATE INDEX slot_target ON slots(target_rva);');c.executemany('insert into slots values(?,?,?,?)',rows);c.execute('insert into metadata values(?,?)',('sourceManifest',str(a.manifest.resolve())));c.execute('insert into metadata values(?,?)',('methodsDatabase',str(a.methods.resolve())));c.execute('insert into metadata values(?,?)',('loadBias',hex(bias)));c.commit();print(json.dumps({'output':str(a.output),'pointerCellsInsideText':len(rows),'cellsWithKnownMethodTarget':sum(x[3]for x in rows)}))
