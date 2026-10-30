"""Original scalar XP loop; prepared source-row refresh endpoint, no target calls.

Execution stops before notifications at2f718e4. The actual outer setter has
mode/handle gates, pool scaling and observers; callers must admit those separately.
"""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
def run(level,xp,award,cap,curve):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x2f71000,0x40d4000,0x4bda000,0x4aeb000,0x100000,0x101000,0x102000,0x103000,0x104000]:u.mem_map(p,4096)
 u.mem_write(0x2f717f4,data(0x2f717f4,0xf0));u.mem_write(0x40d46cc,data(0x40d46cc,12))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def enc(v):return ((v&0xffffffff)>>19|((v&0xffffffff)<<13))&0xffffffff
 def read(a):n=struct.unpack('<I',u.mem_read(a,4))[0];return(n>>13|n<<19)&0xffffffff
 c=0x100000;q(c+0x10,0x101000);q(0x101188,0x102000);q(0x4bdadb0,0x40d46cc);q(0x4aeb8f0,0x104000);u.mem_write(0x104000,bytes.fromhex('c0035fd6'))
 for o,v in [(0x28,level),(0x2c,cap),(0x30,xp),(0x34,curve[level-1])]:w(c+o,enc(v))
 setters=[]
 def hook(uc,a,n,d):
  if a==0x104000:
   nextLevel=uc.reg_read(UC_ARM64_REG_W1);setters.append(nextLevel);w(c+0x28,enc(nextLevel))
   if 1<=nextLevel<=len(curve):w(c+0x34,enc(curve[nextLevel-1]))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_X23,c),(UC_ARM64_REG_W21,award),(UC_ARM64_REG_X20,0x4bda000),(UC_ARM64_REG_SP,0x103f00)]:u.reg_write(reg,v)
 u.emu_start(0x2f717f4,0x2f718e4,count=5000)
 rawXp=read(c+0x30);signedXp=rawXp-(1<<32) if rawXp&(1<<31) else rawXp
 return dict(level=level,xp=xp,award=award,cap=cap,nextLevel=read(c+0x28),nextXp=signedXp,nextXpRawWord=rawXp,nextThreshold=read(c+0x34),levelSetterRequests=setters,originalLoop=True,preparedSetterRefresh=True)
