"""Offline original ARM64 selected-point accounting; no target execution."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def selected_points(indices, pending=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x36b2000,0x4a4e000,0x4a58000,0x4b38000,0x10000000,0x10001000,0x10002000,0x11000000,0x8000000]:u.mem_map(p,4096)
 u.mem_write(0x36b2870,data(0x36b2870,0x168))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 calls=[];slots={}
 for i,(slot,name) in enumerate([(0x4a4e9c0,'profile'),(0x4b383b8,'child'),(0x4b38388,'self'),(0x4a58680,'copy')]):
  a=0x11000000+i*4;q(slot,a);u.mem_write(a,bytes.fromhex('c0035fd6'));slots[a]=name
 q(0x10000080,0x10001000);q(0x10000038,0x10002000);w(0x1000009c,len(indices));w(0x10000078,pending)
 for i,v in enumerate(indices):w(0x10001000+4*i,v)
 def hook(uc,a,n,unused):
  if a in slots:
   name=slots[a]
   if name in ['self','child']:calls.append(dict(kind=name,childIndex=(uc.reg_read(UC_ARM64_REG_X1)-0x10002000)//24 if name=='child' else None,pendingAtCall=struct.unpack('<i',uc.mem_read(0x10000078,4))[0]))
   if name=='copy':uc.mem_write(uc.reg_read(UC_ARM64_REG_X0),bytes(24))
   uc.reg_write(UC_ARM64_REG_X0,0)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,1);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 # Stop after exact selection loop: subsequent observer callbacks are not substituted.
 u.emu_start(0x36b2870,0x36b2918,count=1000)
 after=struct.unpack('<i',u.mem_read(0x10000078,4))[0]
 assert after==pending+len(indices)
 assert len(calls)==len(indices)
 assert [x["kind"]for x in calls]==["self"if i==-1 else"child"for i in indices]
 assert [x["pendingAtCall"]for x in calls]==list(range(pending,pending+len(indices)))
 assert [x["childIndex"]for x in calls]==[None if i==-1 else i for i in indices]
 return dict(indices=indices,pendingBefore=pending,pendingAfter=after,calls=calls,originalRange=['0x36b2870','0x36b2918'],downstreamObserversExecuted=False)

def fixtures():return [selected_points(x,n)for x,n in [([],0),([-1],0),([0],0),([-1,0],0),([-1,-1],0),([-1],1),([0,2,1],4)]]
if __name__=='__main__':
 import json
 print(json.dumps(fixtures(),indent=2))
