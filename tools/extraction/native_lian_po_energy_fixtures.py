"""Host emulation of actual energy-fraction conversion update and ratio getter."""
import sys,struct
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
def conversion_fixture(old_numerator,old_denominator,new_numerator,new_denominator,active=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2a28000,4096),(0x2f73000,4096),(0x4ae7000,4096),(0x49b0000,4096),(0x100000,4096),(0x200000,65536),(0x300000,65536)]:u.mem_map(a,n)
 u.mem_write(0x2a28828,read(0x2a28828,0x11c));u.mem_write(0x2f73a74,read(0x2f73a74,0x28))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 component=0x200000;energy=0x201000;old=0x202000;mh=0x203000;array=0x204000;container=0x205000;vt=0x206000;ret=0x100000;write=0x100010
 for a in[ret,write]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(component+0x158,energy);W(component+0x160,7);W(energy+0xc,7);Q(energy+0x50,old_numerator);Q(energy+0x58,old_denominator);Q(old,new_numerator);Q(old+8,new_denominator);Q(mh,array);W(mh+0x1c,1);W(array,29);W(array+4,2000);W(array+8,0);Q(container,vt);Q(vt+0x10,write);u.mem_write(container+0x68,bytes([int(active)]));Q(0x4ae7088,0x2f73a74);Q(0x49b0010,0x207000);Q(0x207000,0);Q(0x207008,1)
 calls=[]
 def hook(uc,a,n,_):
  if a==write:
   value=uc.reg_read(UC_ARM64_REG_W2);calls.append({'property':uc.reg_read(UC_ARM64_REG_W1),'delta':value-2**32 if value>=2**31 else value,'mode':uc.reg_read(UC_ARM64_REG_W3)})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_LR,ret)
 for reg,v in[(UC_ARM64_REG_X0,component),(UC_ARM64_REG_X1,old),(UC_ARM64_REG_X2,mh),(UC_ARM64_REG_X3,container)]:u.reg_write(reg,v)
 u.emu_start(0x2a28828,ret,count=1000);return calls
if __name__=='__main__':
 for o,n in[(0,1),(1,100),(100,200),(200,199)]:print(o,n,conversion_fixture(o,200,n,200))
