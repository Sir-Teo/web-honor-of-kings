"""Original XP threshold refresh and computed aggregate; prepared row endpoint only."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def query(kind,hero,level,curve,missing=False,oldThreshold=999):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2f71000,4096),(0x40d4000,4096),(0x4bda000,4096),(0x4acc000,4096),(0x49af000,4096),(0x4a4e000,4096),(0x10000000,0x10000),(0x11000000,4096)]:u.mem_map(a,n)
 for a,n in[(0x2f71684,0xa8),(0x2f71a88,0x118),(0x40d46cc,12)]:u.mem_write(a,data(a,n))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def enc(v):v&=0xffffffff;return(v>>19|v<<13)&0xffffffff
 c=0x10000000
 for a,v in[(0x49afff0,0x10001000),(0x10001000,0x10002000),(0x10002000,0x10002100),(0x100024b8,0x10003000),(0x100030b8,0x10004000),(c+0x10,0x10005000),(0x4bdadb0,0x40d46cc),(0x4accb90,0x11000000),(0x4a4ea10,0x11000004),(0x4a4ea78,0x11000008)]:q(a,v)
 w(0x1000505c,hero);w(c+0x28,enc(level));w(c+0x30,0);w(c+0x34,enc(oldThreshold));calls=[]
 for a in[0x11000000,0x11000004,0x11000008]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 def hook(uc,a,n,d):
  if a==0x11000000:
   l=uc.reg_read(UC_ARM64_REG_W1);h=uc.reg_read(UC_ARM64_REG_W2);calls.append(dict(level=l,hero=h));assert h==hero
   ptr=0 if missing or l<1 or l>len(curve) else 0x10008000
   if ptr:w(ptr+4,l);w(ptr+8,curve[l-1])
   uc.reg_write(UC_ARM64_REG_X0,ptr)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_SP,0x1000ff00),(UC_ARM64_REG_LR,0x11000ff0)]:u.reg_write(reg,v)
 u.emu_start(0x2f71684 if kind=='refresh' else 0x2f71a88,0x11000ff0,count=10000)
 if kind=='refresh':
  raw=struct.unpack('<I',u.mem_read(c+0x34,4))[0];result=(raw>>13|raw<<19)&0xffffffff
 else:result=u.reg_read(UC_ARM64_REG_W0)
 expected=(oldThreshold if missing or not(1<=level<=len(curve)) else curve[level-1])if kind=='refresh' else(0 if missing else sum(curve[:max(0,level-1)]))
 assert result==expected,(kind,hero,level,result,expected)
 return dict(kind=kind,hero=hero,level=level,missingRow=missing,oldThreshold=oldThreshold,result=result,lookupCalls=calls,originalConsumer=True,preparedRowLookup=True,observersUnchanged=True)
