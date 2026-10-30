"""Original ActorType selector, descriptor and current-context raw lookup chain."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def fixture(cfgId=266010,metaDifficulty=2,currentDifficulty=5,present=True,actorType=1,slot=0,rowBytes=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x2a1baf4,0x50),(0x2a1cd10,0x70),(0x37951a8,0xb4),(0x379513c,0x6c),(0x36a53d0,8)]:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x10f8000,0x4aab000,0x49af000,0x49b0000,0x4b37000,0x4b42000,0x4bd6000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000,0x209000,0x300000]:M(a,4096)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in [(0x4aab638,0x2a1cd10),(0x4b42968,0x37951a8),(0x4b42960,0x379513c),(0x4b370f8,0x36a53d0),(0x49afff0,0x201000),(0x201000,0x202000),(0x202000,0x203000),(0x203400,0x204000),(0x49b0008,0x205000),(0x205000,0x206000),(0x206010,0x207000),(0x4bd6488,0x100010)]:Q(a,v)
 selector=(__import__('pathlib').Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/current-monster-provider-selector-1029-fd/provider-slot-selector10f8e9e.bin'));
 if not selector.exists():selector=next(selector.parent.glob('*10f8e9e*.bin'))
 raw=selector.read_bytes();assert raw==bytes.fromhex('0003080300');u.mem_write(0x10f8e9e,raw);W(0x200008,actorType)
 W(0x204008,5);W(0x20400c,7);W(0x203408,7);W(0x20405c,currentDifficulty);W(0x200000,cfgId);u.mem_write(0x20002c,bytes([metaDifficulty]));W(0x208044,600610);W(0x20806c,50028)
 if rowBytes is not None:
  assert len(rowBytes)==624 and struct.unpack_from('<ii',rowBytes)==(cfgId,currentDifficulty);u.mem_write(0x208000,rowBytes)
 u.mem_write(0x100010,bytes.fromhex('c0035fd6'));keys=[]
 def hook(c,a,n,_):
  if a==0x100010:keys.append(hex(struct.unpack('<Q',u.mem_read(c.reg_read(UC_ARM64_REG_X1),8))[0]));c.reg_write(UC_ARM64_REG_X0,0x208000 if present else 0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0),(UC_ARM64_REG_X1,0x200000),(UC_ARM64_REG_W2,slot),(UC_ARM64_REG_X3,0x209000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2a1baf4,0x100000,count=2000)
 return dict(slot=slot,actorType=actorType,cfgId=cfgId,actorMetaDifficultyByte=metaDifficulty,currentDifficulty=currentDifficulty,rowPresent=present,lookupKeys=keys,descriptor=list(struct.unpack('<5i',u.mem_read(0x209000,20))),accepted=bool(u.reg_read(UC_ARM64_REG_W0)),levelReferenceCount=struct.unpack('<I',u.mem_read(0x204008,4))[0])
if __name__=='__main__':
 import json
 print(json.dumps([fixture(currentDifficulty=d,present=p)for d,p in [(1,True),(5,True),(5,False),(0,False)]],indent=2))
