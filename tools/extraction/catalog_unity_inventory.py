#!/usr/bin/env python3
"""Normalize large Unity object inventories into a queryable SQLite catalog."""
import argparse,json,sqlite3,ijson,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
if a.output.exists():raise SystemExit('Refusing to overwrite catalog')
c=sqlite3.connect(a.output);c.executescript('CREATE TABLE files(key TEXT PRIMARY KEY,file TEXT,sha256 TEXT,external_json TEXT);CREATE TABLE objects(file_key TEXT,path_id INTEGER,class_id INTEGER,type TEXT,size INTEGER,name TEXT);CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT);')
count=0;batch=[]
with a.input.open('rb')as f:
 for o in ijson.items(f,'objects.item'):
  c.execute('INSERT OR IGNORE INTO files VALUES(?,?,?,?)',(o['key'],o['file'],o['sha256'],json.dumps(o['external_files'],separators=(',',':'))))
  batch.append((o['key'],o['path_id'],o['class_id'],o['type'],o['bytes'],o['name']));count+=1
  if len(batch)>=2048:c.executemany('INSERT INTO objects VALUES(?,?,?,?,?,?)',batch);c.commit();batch=[]
if batch:c.executemany('INSERT INTO objects VALUES(?,?,?,?,?,?)',batch)
c.executescript('CREATE INDEX object_type ON objects(type);CREATE INDEX object_name ON objects(name COLLATE NOCASE);CREATE INDEX object_path_id ON objects(path_id);CREATE INDEX object_file ON objects(file_key);')
c.execute('INSERT INTO metadata VALUES(?,?)',('source',str(a.input.resolve())));c.execute('INSERT INTO metadata VALUES(?,?)',('complete','true'));c.commit()
print(json.dumps({'catalog':str(a.output),'objects':count,'files':c.execute('SELECT COUNT(*) FROM files').fetchone()[0],'types':dict(c.execute('SELECT type,COUNT(*) FROM objects GROUP BY type'))}))
