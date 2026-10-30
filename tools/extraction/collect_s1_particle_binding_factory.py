#!/usr/bin/env python3
"""Tiny passive type-binding factory read. No target calls or writes."""
from pathlib import Path
import sys,struct,json
ref=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark');sys.path.insert(0,str(ref));from read_mark import read,q
b=0x72faec6000;prefix='s1-particle-binding-factory-host24-'
assert not (ref/(prefix+'summary.json')).exists(),'This capture prefix is immutable; use a new explicit prefix for a fresh capture'
def r(a,n,k):return read(a,n,prefix+k)
def w(x,o):return struct.unpack_from('<I',x,o)[0]
host=r(0x700ee21cd0,0xb0,'host-quality-before');assert w(host,0xc)==24;hostLodByte=host[0xa9]
unityJump=r(b+0x10fae1c,12,'unity-object-event-jump-table');unityTargets=[hex(0x38f00a8+v*4)for v in unityJump]
jump=r(b+0x10faed8,18,'handler-event-jump-table');jumpTargets=[hex(0x3908728+v*4)for v in struct.unpack('<9H',jump)]
x=r(b+0x4d5dc68,8,'event-descriptor-cell');desc=q(x,0);x=r(desc,0x28,'event-descriptor-header');index=w(x,0x1c);assert index==246,('TriggerParticle type index changed',index)
x=r(b+0x4c01658,8,'factory-table-cell');table=q(x,0);entry=r(table+index*24,24,'factory-entry');factory=q(entry,8);assert factory,('selected type has null binding factory',index,entry.hex());x=r(factory,0x18,'factory-object');vt=q(x,0);x=r(vt,0x28,'factory-vtable');target=q(x,0x20)
assert w(r(0x700ee21cd0,0x10,'host-after'),0xc)==24
out={'hostActorByteA9':hostLodByte,'unityObjectEventJumpTargets':unityTargets,'handlerEventJumpTargets':jumpTargets,'descriptor':hex(desc),'typeIndex1c':index,'factoryTable':hex(table),'nativeRegistryFlag10':entry[0x10],'factory':hex(factory),'factoryVtable':hex(vt),'allocateVirtual20':hex(target),'allocateVirtual20Rva':hex(target-b),'source':'TriggerParticle2c875ec registration→3cdc988→3cdc5c8 typed factorytable. This captures allocation callback; it does not invoke it.'};(ref/(prefix+'summary.json')).write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
