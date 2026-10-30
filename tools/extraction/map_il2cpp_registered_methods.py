#!/usr/bin/env python3
"""Join matching metadata tokens to passively observed module method arrays.
The same source library/metadata digests must be separately verified against the
selected running process; this join never invokes a method or claims its behavior.
"""
import argparse,hashlib,json,sqlite3,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('metadata',type=Path);p.add_argument('manifest',type=Path);p.add_argument('output',type=Path);p.add_argument('--load-bias',type=lambda x:int(x,0),required=True);p.add_argument('--replace',action='store_true');a=p.parse_args();b=a.metadata.read_bytes();assert struct.unpack_from('<II',b)==(0xfab11baf,29)
def sec(o):return struct.unpack_from('<II',b,o)
so,sl=sec(24);to,tl=sec(160);mo,ml=sec(48);io,il=sec(168)
def string(i):p=so+i;return b[p:b.index(0,p)].decode('utf8')
modules={}
for x in json.loads(a.manifest.read_text())['modules']:
 raw=Path(x['pointerFile']).read_bytes();receipt=json.loads(Path(x['receiptFile']).read_text());assert hashlib.sha256(raw).hexdigest()==receipt['sha256'];assert len(raw)==x['methodCount']*8;modules[x['name']]={**x,'pointers':raw}
images=[]
for off in range(io,io+il,40):
 row=struct.unpack_from('<10i',b,off);images.append({'name':string(row[0]),'typeStart':row[2],'typeEnd':row[2]+row[3]})
if a.output.exists():
 if not a.replace:raise SystemExit('Analysis database exists; select a new output or --replace')
 a.output.unlink()
a.output.parent.mkdir(parents=True,exist_ok=True);c=sqlite3.connect(a.output);c.executescript('CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT);CREATE TABLE methods(module TEXT,type_name TEXT,namespace TEXT,name TEXT,method_index INTEGER,token INTEGER,parameter_count INTEGER,return_type_index INTEGER,runtime_address INTEGER,rva INTEGER);CREATE INDEX method_rva ON methods(rva);CREATE INDEX method_name ON methods(name);CREATE INDEX method_type ON methods(type_name);');batch=[];counts={}
for image in images:
 name=image['name']
 if name not in modules:continue
 module=modules[name];maxrid=0;count=0
 for ti in range(image['typeStart'],image['typeEnd']):
  row=struct.unpack_from('<8I8i8H2I',b,to+ti*88);tn=string(row[0]);ns=string(row[1])
  for mi in range(row[9],row[9]+row[16]):
   m=struct.unpack_from('<6I4H',b,mo+mi*32);rid=m[5]&0xffffff;assert m[5]>>24==6 and 0<rid<=module['methodCount'];pointer=struct.unpack_from('<Q',module['pointers'],8*(rid-1))[0];rva=pointer-a.load_bias if pointer else None;batch.append((name,tn,ns,string(m[0]),mi,m[5],m[-1],m[2],pointer,rva));maxrid=max(maxrid,rid);count+=1
 assert maxrid==module['methodCount']and count==module['methodCount'];counts[name]=count
c.executemany('INSERT INTO methods VALUES(?,?,?,?,?,?,?,?,?,?)',batch);c.execute('INSERT INTO metadata VALUES(?,?)',('metadataSha256',hashlib.sha256(b).hexdigest()));c.execute('INSERT INTO metadata VALUES(?,?)',('sourceManifest',str(a.manifest.resolve())));c.execute('INSERT INTO metadata VALUES(?,?)',('observedLoadBias',hex(a.load_bias)));c.commit();print(json.dumps({'output':str(a.output),'counts':counts,'totalMethods':len(batch),'nonzeroPointers':sum(x[8]!=0 for x in batch)}))
