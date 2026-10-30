import sys,struct
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read
def run(position,height,root380):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x22cd000,4096),(0x2f03000,8192),(0x4b52000,4096),(0x49b0000,4096),(0x200000,0x10000),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x22cd690,read(0x22cd690,0x214));u.mem_write(0x2f03f68,read(0x2f03f68,0x128));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));V=lambda a,p:u.mem_write(a,struct.pack('<3iBB',*p,0,1));target=0x200000;handle=0x201000;offset=0x202000;cell=0x203000;zero=0x204000;context=0x205000;template=0x206000;actorInfo=0x207000;ret=0x100000
 Q(handle,target);V(target+0x48,position);Q(0x4b523f8,ret+16);u.mem_write(ret+16,bytes.fromhex('c0035fd6'));Q(0x49b0038,cell);Q(cell,zero)
 def hook(c,a,n,d):
  if a==ret+16:c.reg_write(UC_ARM64_REG_X0,target+0x48)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,handle),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_X2,offset),(UC_ARM64_REG_W3,0),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x22cd690,ret,count=1000);a=u.reg_read(UC_ARM64_REG_X0);b=u.reg_read(UC_ARM64_REG_X1);packet=struct.pack('<2Q',a,b);u.mem_write(context+0x44,packet)
 Q(context,template);Q(context+0xa0,target);W(context+0xa8,7);W(target+0xc,7);Q(target+0xb0,actorInfo);W(target+0xb8,8);W(actorInfo+0xc,8);W(actorInfo+0xd8,height);W(target+0x380,root380)
 u.reg_write(UC_ARM64_REG_X0,context);u.reg_write(UC_ARM64_REG_LR,ret);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.emu_start(0x2f03f68,ret,count=1000)
 return dict(targetRaw=list(position),targetBulletHeightRaw=height,targetRoot380Raw=root380,zeroOffsetResult=list(struct.unpack_from('<3i',packet)),endpointRaw=list(struct.unpack('<3i',u.mem_read(context+0x44,12))))
