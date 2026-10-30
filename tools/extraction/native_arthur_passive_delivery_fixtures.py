"""Execute unchanged passive time consumers with explicit prepared objects.
No application process calls. Delivery records the virtual70 seam; its original
successful cooldown reset is modeled, not the downstream allocation/AGE path.
"""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data
RANGES=[(0x2f37810,0x144),(0x2f38274,0x9c),(0x2f38384,0x40),(0x2f4553c,0x64),(0x2f455ac,0xf8),(0x2f45a0c,0xac),(0x2f45b80,0x74)]
def sequence(passive_id,steps):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2f37000,0x2000),(0x2f45000,0x2000),(0x4ae3000,4096),(0x4ae4000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in RANGES:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 RET=0x100000;NOOP=RET+16;TRIGGER=RET+32;YES=RET+48
 for a in[RET,NOOP,TRIGGER,YES]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 E=0x200000;VT=0x201000;A=0x202000;H=0x203000
 Q(E,VT);Q(E+0x38,0x204000);Q(E+0x58,A);W(E+0x60,7);W(A+0xc,7);Q(A+0x158,A+0x200);Q(H,A);W(H+8,7);Q(VT+0x68,0x2f37810);Q(VT+0x70,TRIGGER)
 for a,v in[(0x4a4e9c8,NOOP),(0x4ae3ed8,0x2f38384),(0x4ae3e58,0x2f38274),(0x4ae4d18,0x2f455ac),(0x4ae4d38,NOOP),(0x4ae3e18,NOOP),(0x4ae3f28,YES)]:Q(a,v)
 calls=[]
 def hook(c,a,n,_):
  if a==TRIGGER:calls.append(passive_id);W(E+0x10,R(E+0x14))
  elif a==YES:c.reg_write(UC_ARM64_REG_W0,1)
 u.hook_add(UC_HOOK_CODE,hook)
 def run(a,x1=0):
  for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_X2,0),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
  u.emu_start(a,RET,count=20000)
 W(E+0x1c,1 if passive_id==16600 else 0);W(E+0x14,{16600:0,16610:500,16620:2000}[passive_id]);run(0x2f4553c)
 out=[]
 for step in steps:
  calls.clear();kind=step.get('kind','update');delta=step.get('deltaMs',0);state=step.get('controllerState',0)
  if kind=='matching-owner-notification':run(0x2f45b80,H)
  else:W(A+0x250,state);run(0x2f455ac if passive_id==16600 else 0x2f45a0c,delta)
  out.append({**step,'deliveries':list(calls),'remainingMs':R(E+0x10),'deliveredCount':R(E+0xcc),'elapsedMs':R(E+0xd0),'maximumCount':R(E+0xc4)})
 return {'passiveId':passive_id,'samples':out}
def fixtures():
 return [sequence(16600,[{'deltaMs':0,'controllerState':1},{'deltaMs':16},{'deltaMs':5000}])]+[sequence(i,[{'deltaMs':0},{'deltaMs':cd-1},{'deltaMs':1},{'deltaMs':cd*3+1},{'deltaMs':0},{'deltaMs':cd,'controllerState':1},{'deltaMs':cd},{'kind':'matching-owner-notification'},{'deltaMs':0}])for i,cd in[(16610,500),(16620,2000)]]
if __name__=='__main__':print(fixtures())
