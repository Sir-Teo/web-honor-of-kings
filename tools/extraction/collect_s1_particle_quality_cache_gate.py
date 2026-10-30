#!/usr/bin/env python3
"""Read exact BattleSysMgr delegate→existing singleton→IBattleSys virtual0 cache gate."""
from pathlib import Path
import sys,struct,json
p=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark');sys.path.insert(0,str(p));from read_mark import read,q
b=0x714e820000;prefix='s1-particle-quality-cache-gate-host24-';assert not(p/(prefix+'summary.json')).exists()
def r(a,n,k):return read(a,n,prefix+k)
def w(z,o):return struct.unpack_from('<I',z,o)[0]
assert w(r(0x700ee21cd0,0x10,'host-before'),12)==24
c=q(r(b+0xf18e108,8,'battle-mgr-cell'),0);s=q(r(c+0xb8,8,'battle-mgr-static-cell'),0);d=q(r(s+0x20,8,'delegate-cell'),0);z=r(d,0x40,'delegate');method=q(z,0x20);z=r(method,0x28,'singleton-method');klass=q(z,0x20);z=r(klass+0xc0,8,'singleton-rgctx-cell');a=q(z,0);z=r(a+0x10,8,'singleton-type-entry');klass=q(z,0);z=r(klass+0xb8,8,'singleton-static-cell');s=q(z,0);obj=q(r(s,8,'existing-singleton-cell'),0);assert obj
z=r(obj,0x100,'battle-object');klass=q(z,0);z=r(klass,0x140,'battle-class');name=r(q(z,0x10),80,'battle-class-name').split(b'\0')[0].decode();n=struct.unpack_from('<H',z,0x12e)[0];assert 0<n<=64;off=q(z,0xb0);inter=q(r(b+0xf1a6100,8,'interface-cell'),0);offsets=r(off,n*16,'interface-offsets');matches=[]
for i in range(n):
 if q(offsets,i*16)==inter:matches.append(struct.unpack_from('<i',offsets,i*16+8)[0])
assert len(matches)==1;idx=matches[0];assert 0<=idx<2048
v=r(klass+0x138+idx*16,16,'cache-gate-virtual');fn=q(v,0);gs=q(r(b+0xed5c418,8,'settings-class-cell'),0);st=q(r(gs+0xb8,8,'settings-static-cell'),0);cache=r(st+0x1e8,8,'current-particle-cache')
assert w(r(0x700ee21cd0,0x10,'host-after'),12)==24
out={'currentParticleCacheFlag':cache[0],'currentParticleCacheValue':w(cache,4),'battleObject':hex(obj),'battleClass':hex(klass),'battleClassName':name,'interface':hex(inter),'virtualIndex':idx,'cacheGatePointer':hex(fn),'cacheGateRva':hex(fn-b),'scope':'No singleton getter or virtual called. Existing initialized singleton only; source IBattleSys slot0 route from590047c.'};(p/(prefix+'summary.json')).write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
