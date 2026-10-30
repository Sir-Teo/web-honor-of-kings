"""Original ten-slot monster raw-row descriptor leaf, prepared lookup only."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def fixture(slot,skills,passives,present=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x2a1cd10,0x70),(0x4b42000,4096),(0x100000,4096),(0x200000,0x3000),(0x300000,4096)]:M(a,n)
 u.mem_write(0x2a1cd10,data(0x2a1cd10,0x70));u.mem_write(0x4b42968,struct.pack('<Q',0x100010));u.mem_write(0x100010,bytes.fromhex('c0035fd6'))
 u.mem_write(0x200000,struct.pack('<I',60061))
 for i,v in enumerate(skills):u.mem_write(0x201044+i*4,struct.pack('<i',v))
 for i,v in enumerate(passives):u.mem_write(0x20106c+i*4,struct.pack('<i',v))
 lookups=[]
 def hook(c,a,n,_):
  if a==0x100010:lookups.append(c.reg_read(UC_ARM64_REG_W0));c.reg_write(UC_ARM64_REG_X0,0x201000 if present else 0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0),(UC_ARM64_REG_X1,0x200000),(UC_ARM64_REG_W2,slot),(UC_ARM64_REG_X3,0x202000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2a1cd10,0x100000,count=500)
 return dict(slot=slot,skillIds=skills,passiveIds=passives,present=present,lookupIds=lookups,descriptor=struct.unpack('<5i',u.mem_read(0x202000,20)),accepted=bool(u.reg_read(UC_ARM64_REG_W0)))
