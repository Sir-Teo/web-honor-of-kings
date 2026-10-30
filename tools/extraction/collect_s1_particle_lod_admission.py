#!/usr/bin/env python3
"""Tiny passive follow-up: host override byte and exact UnityObject event switch."""
from pathlib import Path
import sys,struct,json
p=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark');sys.path.insert(0,str(p));from read_mark import read
prefix='s1-particle-lod-admission-host24-';b=0x72faec6000
assert not (p/(prefix+'summary.json')).exists(),'This capture prefix is immutable; use a new explicit prefix for a fresh capture'
x=read(0x700ee21cd0,0xb0,prefix+'host-before');assert struct.unpack_from('<I',x,12)[0]==24
j=read(b+0x10fae1c,12,prefix+'unity-object-jump');targets=[hex(0x38f00a8+v*4)for v in j]
y=read(0x700ee21cd0,0x10,prefix+'host-after');assert struct.unpack_from('<I',y,12)[0]==24
out={'hostActor':'0x700ee21cd0','generation':24,'actorByteA9':x[0xa9],'unityObjectEventTargets':targets,'scope':'ByteA9 snapshot is host-only; selected resource reference source actor requires source join. No target call/write/hook.'};(p/(prefix+'summary.json')).write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
