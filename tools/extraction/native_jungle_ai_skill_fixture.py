"""Whole original ObjAgent predicates with prepared owner/handles; no target calls."""
import struct,sys
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read
from unicorn import *
from unicorn.arm64_const import *
def fixture(kind,values):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 def W(a,b):M(a,len(b));u.mem_write(a,b)
 def Q(a,v):W(a,struct.pack('<Q',v))
 def I(a,v):W(a,struct.pack('<I',v))
 for a in[0x10000000,0x10001000,0x10002000,0x10003000,0x10004000,0x10005000,0x10006000,0x10007000,0x10008000]:M(a,4096)
 ag,ctrl,act,sk,use,action,slot,base=[0x10000000+i*0x1000 for i in range(8)]
 Q(ag+0x108,ctrl);Q(ctrl+0x10,act);Q(act+0x170,sk)
 for a in[use,action,slot,base]:I(a+8,10);I(a+0xc,7)
 for cell in[0x4a4e9c8,0x4a4e9e8]:Q(cell,0x10008010)
 W(0x10008010,bytes.fromhex('00008052c0035fd6')) # profiling return0; no functional callee.
 if kind=='completed':
  uv,av=values;Q(sk+0x78,use if uv!='null'else 0);I(sk+0x80,7 if uv=='valid'else 8)
  Q(use+0x28,action if av!='null'else 0);I(use+0x30,7 if av=='valid'else 8);pc,n=0x2d0ef14,0x6c
 else:
  sv,bv,cfg,ready=values;Q(sk+0xc0,slot if sv!='null'else 0);I(sk+0xc8,7 if sv=='valid'else 8)
  Q(slot+0xe0,base if bv!='null'else 0);I(slot+0xe8,7 if bv=='valid'else 8);Q(base+0x88,0x10009000 if cfg else 0);W(slot+0x35,bytes([ready]))
  Q(0x4ad07a0,0x2d2c1d8);W(0x2d2c1d8,read(0x2d2c1d8,8));pc,n=0x2d13910,0x1c4
 W(pc,read(pc,n));u.reg_write(UC_ARM64_REG_X0,ag);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_SP,0x10008ff0);u.reg_write(UC_ARM64_REG_LR,0x10008000);u.emu_start(pc,0x10008000,count=500)
 return dict(kind=kind,input=values,output=bool(u.reg_read(UC_ARM64_REG_W0)))
