"""Original descriptor+current-context raw lookup; no application execution."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def fixture(cfgId=266010,metaDifficulty=2,currentDifficulty=5,present=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x2a1cd10,0x70),(0x37951a8,0xb4),(0x379513c,0x6c),(0x36a53d0,8)]:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x49af000,0x49b0000,0x4b37000,0x4b42000,0x4bd6000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000,0x209000,0x300000]:M(a,4096)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in [(0x4b42968,0x37951a8),(0x4b42960,0x379513c),(0x4b370f8,0x36a53d0),(0x49afff0,0x201000),(0x201000,0x202000),(0x202000,0x203000),(0x203400,0x204000),(0x49b0008,0x205000),(0x205000,0x206000),(0x206010,0x207000),(0x4bd6488,0x100010)]:Q(a,v)
 W(0x204008,5);W(0x20400c,7);W(0x203408,7);W(0x20405c,currentDifficulty);W(0x200000,cfgId);u.mem_write(0x20002c,bytes([metaDifficulty]));W(0x208044,600610);W(0x20806c,50028)
 u.mem_write(0x100010,bytes.fromhex('c0035fd6'));keys=[]
 def hook(c,a,n,_):
  if a==0x100010:keys.append(hex(struct.unpack('<Q',u.mem_read(c.reg_read(UC_ARM64_REG_X1),8))[0]));c.reg_write(UC_ARM64_REG_X0,0x208000 if present else 0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0),(UC_ARM64_REG_X1,0x200000),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,0x209000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2a1cd10,0x100000,count=2000)
 return dict(cfgId=cfgId,actorMetaDifficultyByte=metaDifficulty,currentDifficulty=currentDifficulty,rowPresent=present,lookupKeys=keys,descriptor=list(struct.unpack('<5i',u.mem_read(0x209000,20))),accepted=bool(u.reg_read(UC_ARM64_REG_W0)),levelReferenceCount=struct.unpack('<I',u.mem_read(0x204008,4))[0])
if __name__=='__main__':
 import json
 print(json.dumps([fixture(currentDifficulty=d,present=p)for d,p in [(1,True),(5,True),(5,False),(0,False)]],indent=2))
