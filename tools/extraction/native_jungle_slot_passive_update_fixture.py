"""Whole original Slot update with explicit inert prefix callbacks and real passive gates."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def fixture(delta,counter=0,eventGenerationMatches=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x2faab84,0x18c),(0x2fa8114,0xd0)]:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x4a4e000,0x4ae9000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x300000]:M(a)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in [(0x4a4e9c8,0x100010),(0x4ae9b38,0x100020),(0x4ae9ab8,0x2fa8114),(0x4ae9ac8,0x2fa8194),(0x2000b0,0x201000),(0x201170,0x202000),(0x200128,0x203000),(0x203000,0x204000),(0x2040a8,0x205000),(0x204090,0x206000),(0x206000,0x207000),(0x2070a0,0x100030)]:Q(a,v)
 for a,v in [(0x2000b8,7),(0x20100c,7),(0x201178,8),(0x20200c,8),(0x2000a8,5),(0x202308,counter),(0x200144,1),(0x20500c,0),(0x204098,9),(0x20600c,9 if eventGenerationMatches else 10)]:W(a,v)
 for a in [0x100010,0x100020,0x100030]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a==0x100020:c.reg_write(UC_ARM64_REG_W0,0)
  if a==0x100030:calls.append(dict(eventPointer=c.reg_read(UC_ARM64_REG_X0),delta=c.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,delta),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2faab84,0x100000,count=1000)
 return dict(delta=delta,slotIndex=5,slotCounter=counter,eventGenerationMatches=eventGenerationMatches,updates=calls)
if __name__=='__main__':
 import json
 print(json.dumps([fixture(*x)for x in [(0,0),(66,0),(66,1),(66,-1),(66,0,False)]],indent=2))
