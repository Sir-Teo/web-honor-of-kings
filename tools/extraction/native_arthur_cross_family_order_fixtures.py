"""Host-only original registration/sorted-index/snapshot/dispatch instructions."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def fixture(combines=(166390,166310),counter=17,stale=(),stopped=()):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff))
 getW=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 for a,n in[(0x350366c,0xe0),(0x2685e48,0x6c),(0x2685b58,0x60),(0x3502cb8,0xc4)]:put(a,data(a,n))
 manager=0x200000;arr=0x210000;snap=0x220000;sp=0x300800;ret=0x100000
 put(manager,bytes(0x1000));put(arr,bytes(0x1000));put(snap,bytes(0x1000));put(sp,bytes(0x1000));put(ret,bytes.fromhex('c0035fd6'))
 callbacks={name:ret+16*i for i,name in enumerate(['insert','assert','clear','append','update'],1)}
 for a in callbacks.values():put(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a7b888,0x2685e48),(0x4a7b828,0x2685b58),(0x4a7b808,callbacks['insert']),(0x4bf1698,callbacks['assert']),(0x4a7e608,callbacks['clear']),(0x4a7e6f8,callbacks['append']),(0x4ad0380,callbacks['update'])]:Q(a,v)
 Q(manager+0x80,arr);Q(manager+0x58,snap);W(manager+0x78,counter)
 updates=[];selected=[];keys=[]
 def hook(c,a,n,_):
  if a==callbacks['insert']:
   dest=c.reg_read(UC_ARM64_REG_X0);idx=c.reg_read(UC_ARM64_REG_W1);src=c.reg_read(UC_ARM64_REG_X2);count=getW(dest+0x1c);record=bytes(u.mem_read(src,32));old=bytes(u.mem_read(arr,count*32));put(arr,old[:idx*32]+record+old[idx*32:]);W(dest+0x1c,count+1)
  elif a==callbacks['clear']:W(manager+0x74,0)
  elif a==callbacks['append']:
   src=c.reg_read(UC_ARM64_REG_X1);count=getW(manager+0x74);put(snap+24*count,bytes(u.mem_read(src,24)));W(manager+0x74,count+1)
  elif a==callbacks['update']:
   p=c.reg_read(UC_ARM64_REG_X0);updates.append(getW(p+0x30));selected.append(hex(p))
 u.hook_add(UC_HOOK_CODE,hook)
 for i,combine in enumerate(combines):
  action=0x240000+i*4096;put(action,bytes(0x1000));W(action+0xc,70+i);W(action+8,1);W(action+0x30,combine);Q(sp+0x10,action);W(sp+0x18,70+i)
  for r,v in[(UC_ARM64_REG_X22,manager),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(0x350366c,0x350374c,count=1000);keys.append(getW(manager+0x78))
  if i in stale:W(action+0xc,90+i)
  if i in stopped:put(action+0x231,b'\1')
 # Full original map copy and snapshot update loop; external update is recorder.
 for r,v in[(UC_ARM64_REG_X19,manager),(UC_ARM64_REG_X22,manager+0x58),(UC_ARM64_REG_X24,0x4a7e000),(UC_ARM64_REG_W21,66),(UC_ARM64_REG_SP,sp)]:u.reg_write(r,v)
 u.emu_start(0x3502cb8,0x3502d7c,count=3000)
 return dict(requestedCombines=list(combines),counterBefore=counter,assignedKeys=keys,mapKeys=[getW(arr+i*32)for i in range(getW(manager+0x9c))],staleIndices=list(stale),stop231Indices=list(stopped),snapshotCount=getW(manager+0x74),updateCombines=updates,selectedActionPointers=selected)
if __name__=='__main__':
 for args in[{},dict(combines=(166310,166390)),dict(stale=(0,)),dict(stopped=(0,)),dict(combines=(166390,166310,166390))]:print(fixture(**args))

def immediate_gate(context60=False,levelD73=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x36ac000,0x36a6000,0x4b37000,0x4ad0000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000,0x100000]:u.mem_map(a,4096)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 u.mem_write(0x36acca4,data(0x36acca4,0x44));u.mem_write(0x36a6dec,data(0x36a6dec,8));u.mem_write(0x100000,bytes.fromhex('c0035fd6'))
 ctx=0x200000;root=0x201000;holder=0x202000;level=0x203000;frame=0x204000;action=0x202100;sp=0x300800
 Q(holder,root);Q(root+0x400,level);Q(root+0x3a0,frame);Q(sp+0x10,holder);Q(ctx+0x28,action);Q(0x4b37448,0x36a6dec);Q(0x4ad0380,0x100000);W(frame+0x58,66)
 u.mem_write(ctx+0x60,bytes([int(context60)]));u.mem_write(level+0xd73,bytes([int(levelD73)]));requests=[]
 def hook(c,a,n,_):
  if a==0x100000:requests.append(dict(action=hex(c.reg_read(UC_ARM64_REG_X0)),deltaMs=c.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X19,ctx),(UC_ARM64_REG_X23,ctx+0x28),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_X0,action)]:u.reg_write(r,v)
 u.emu_start(0x36acca4,0x36acce8,count=100)
 return dict(context60=context60,levelD73=levelD73,initialUpdateRequests=requests)
