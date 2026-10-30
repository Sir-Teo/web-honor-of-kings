from unicorn import *
from unicorn.arm64_const import *
import struct,sys
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read
def run(position,forward,direction):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2e01000,0x3000),(0x4334000,4096),(0x4bf0000,4096),(0x4b52000,4096),(0x49b0000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 for a,n in[(0x2e019f0,0x1a70),(0x4334b1c,0x14c),(0x4334c68,0x1a0)]:u.mem_write(a,read(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));B=lambda a,v:u.mem_write(a,bytes([v]));V=lambda a,v:u.mem_write(a,struct.pack('<3iBB',*v,0,1));c=0x200000;t=0x201000;ctx=0x202000;actor=0x203000;tr=0x204000;out=0x205000;directionOut=out+32;vt=0x206000;upCell=0x207000;up=0x208000
 Q(c+0x10,t);Q(c+0xd0,ctx);W(c+0xd8,9);W(ctx+0xc,9);Q(ctx+0x130,actor);W(ctx+0x138,7);W(actor+0xc,7);Q(actor+0x250,tr);Q(c+0xa0,actor);W(c+0xa8,7);Q(tr,vt);Q(vt+0x98,0x100010);Q(0x4b523f8,0x100010);u.mem_write(0x100010,bytes.fromhex('c0035fd6'));Q(0x49b0438,upCell);Q(upCell,up);V(up,[0,1000,0]);Q(0x4bf02c8,0x4334b1c);Q(0x4bf02f8,0x4334c68)
 V(tr+0x48,position);V(tr+0x90,forward);V(c+0x48,[0,0,-250]);V(c+0x58,direction);B(t+0x152,1);B(t+0x156,1);V(directionOut,[0,0,1000]);V(out,[0,0,0])
 def hook(c,a,n,d):
  if a==0x100010:c.reg_write(UC_ARM64_REG_X0,tr+0x48)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,directionOut),(UC_ARM64_REG_X3,0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x2e019f0,0x100000,count=10000);return dict(parentPositionRaw=position,parentForwardRaw=forward,resolvedTargetDirRaw=direction,outputPositionRaw=list(struct.unpack('<3i',u.mem_read(out,12))),outputForwardRaw=list(struct.unpack('<3i',u.mem_read(directionOut,12))))
if __name__=='__main__':print(run([100,0,200],[0,0,1000],[1000,0,0]))
