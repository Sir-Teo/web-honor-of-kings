import sys,struct,json
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def run(count,match,refill=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x36b3000,0x36b4000,0x4a4e000,0x4b5a000,0x4ac4000,0x4b38000,0x10000000,0x10001000,0x10002000,0x10003000,0x10004000,0x11000000,0x8000000]:u.mem_map(p,4096)
 u.mem_write(0x36b3d90,data(0x36b3d90,0x408));calls=[];slots={}
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v))
 for i,(slot,name)in enumerate([(0x4a4e9c0,'profile'),(0x4b5ab68,'compare'),(0x4ac4670,'remove'),(0x4b38348,'empty-transition'),(0x10001070,'wrapper70'),(0x10000100,'group100')]):
  a=0x11000000+i*4;slots[a]=name;q(slot,a);u.mem_write(a,bytes.fromhex('c0035fd6'))
 q(0x10000000,0x10000000);q(0x10000058,0x10002000);w(0x10000074,count)
 for i in range(count):q(0x10002000+24*i,0x10003000+i*32);q(0x10003000+i*32,0x10001000)
 def hook(uc,a,n,d):
  if a==0x36b3e74:uc.emu_stop();return
  if a not in slots:return
  name=slots[a]
  if name=='compare':uc.reg_write(UC_ARM64_REG_X0,1 if match else 0)
  else:
   if name!='profile':calls.append(name)
   if name=='remove':w(0x10000074,count-1)
   if name=='group100'and refill:w(0x10000074,1)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,0x10004000);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 u.emu_start(0x36b3d90,0x11000ff0,count=2000)
 expected=['wrapper70','remove','group100']if count and match else[]
 if count==1 and match and not refill:expected+=['empty-transition']
 assert calls==expected,(calls,expected)
 return dict(initialTracked=count,preparedMatch=match,group100Refills=refill,calls=calls,nextTracked=struct.unpack('<I',u.mem_read(0x10000074,4))[0],scope='Original handler prefix/branch; matcher and mutation endpoints prepared; downstream post-empty notifications excluded.')
def fixtures():return [run(*a)for a in [(0,False),(1,False),(2,True),(1,True),(1,True,True)]]
if __name__=='__main__':print(json.dumps(fixtures(),indent=2))
