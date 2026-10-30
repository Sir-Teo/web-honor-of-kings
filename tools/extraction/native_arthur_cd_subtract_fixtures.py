import sys,struct
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data
from unicorn import *
from unicorn.arm64_const import *
def fixture(remaining,total,cache,ready):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2c49000,4096),(0x40d4000,4096),(0x4a4e000,4096),(0x4bda000,4096),(0x4ac6000,4096),(0x100000,4096),(0x200000,0x3000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2c4971c,data(0x2c4971c,0x110));u.mem_write(0x40d46cc,data(0x40d46cc,12));ret=0x100000;noop=ret+16;u.mem_write(noop,bytes.fromhex('c0035fd6'));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));enc=lambda v:((v>>19)|(v<<13))&0xffffffff
 Q(0x4a4ea48,noop);Q(0x4bdadb0,0x40d46cc);Q(0x4ac61a8,noop);cd=0x200000;slot=0x201000;Q(cd+0x18,slot);u.mem_write(slot+0x35,bytes([int(ready)]));W(cd+0x3c,enc(remaining));W(cd+0x40,enc(total));W(cd+0x44,enc(cache));calls=[]
 u.hook_add(UC_HOOK_CODE,lambda c,a,n,d:calls.append('readyCallback')if a==noop and c.reg_read(UC_ARM64_REG_LR)==0x2c49820 else None)
 for r,v in[(UC_ARM64_REG_X0,cd),(UC_ARM64_REG_W1,100000),(UC_ARM64_REG_W2,1),(UC_ARM64_REG_LR,ret),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(r,v)
 u.emu_start(0x2c4971c,ret,count=1000)
 def dec(o):
  x=struct.unpack('<I',u.mem_read(cd+o,4))[0];x=((x>>13)|(x<<19))&0xffffffff;return x-2**32 if x>>31 else x
 return dict(input=dict(remaining=remaining,total=total,cache=cache,ready=ready),output=dict(remaining=dec(0x3c),total=dec(0x40),cache=dec(0x44),ready=bool(u.mem_read(slot+0x35,1)[0]),callbacks=calls))
