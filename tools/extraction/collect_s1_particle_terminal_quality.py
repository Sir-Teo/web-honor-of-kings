#!/usr/bin/env python3
"""Guarded passive terminal LOD type/static and quality-extension delegate pointers."""
from pathlib import Path
import sys,struct,json
p=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark');sys.path.insert(0,str(p));from read_mark import read,q
b=0x714e820000;prefix='s1-particle-terminal-quality-host24-';assert not(p/(prefix+'summary.json')).exists()
def r(a,n,k):return read(a,n,prefix+k)
def w(z,o):return struct.unpack_from('<I',z,o)[0]
assert w(r(0x700ee21cd0,0x10,'host-before'),12)==24
rows=[]
for label,cell,size in [('extension',0xf18e108,0x28),('quality-policy',0xed5ea28,0xc0),('resource-policy',0xed5e7e0,0x20)]:
 z=r(b+cell,8,label+'-cell');c=q(z,0);z=r(c,0xc0,label+'-class');nameptr=q(z,0x10);s=q(z,0xb8);name=r(nameptr,80,label+'-name').split(b'\0')[0].decode();z=r(s,size,label+'-static');row={'label':label,'class':hex(c),'className':name,'statics':hex(s),'bytesHex':z.hex()}
 if label=='extension':
  d=q(z,0x20);z=r(d,0x40,'extension-delegate');row.update({'delegate':hex(d),'invoke10':hex(q(z,0x10)),'invoke10Rva':hex(q(z,0x10)-b),'method8':hex(q(z,8)),'method8Rva':hex(q(z,8)-b),'target38':hex(q(z,0x38))})
 rows.append(row)
assert w(r(0x700ee21cd0,0x10,'host-after'),12)==24
out={'hostGeneration':24,'rows':rows};(p/(prefix+'summary.json')).write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
