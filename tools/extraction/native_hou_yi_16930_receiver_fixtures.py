"""Receiver-specific source fixtures; no native target execution."""
import inspect,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data
from native_arthur_s1_lifecycle_fixtures import periodic
s=inspect.getsource(periodic).replace('def periodic(operation):','def duration_stage(operation):').replace("{'enter':0x2eaf650,'update':0x2eb0f6c,'leave':0x2eb0334}","{'enter':0x2eae33c,'update':0x2eae430,'leave':0x2eae3b0}").replace('(0x2eae3b0,0x54)', '(0x2eae3b0,0x84)')
exec(s,globals())
def secondary(phase,suppressed):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x430f000,4096),(0x4add000,4096),(0x4ad0000,4096),(0x4aec000,4096),(0x4a78000,4096),(0x4bee000,4096),(0x2d2d000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x430fd0c,data(0x430fd0c,0x1a4));u.mem_write(0x2d2d5f8,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 ret=0x100000;param=ret+16;executor=ret+32;add=ret+48;remove=ret+64;generic=ret+80
 for a in[ret,param,executor,add,remove,generic]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 ssf=0x200000;target=0x201000;controller=0x202000;ctx=0x203000;handle=0x204000;source=0x205000;buff=0x206000;sp=0x30f000
 for a,v in[(ssf,target),(target+0x158,controller),(target+0x200,buff),(ssf+0x168,ctx),(handle,source),(0x4addec8,param),(0x4ad0628,executor),(0x4aec300,add),(0x4aec160,remove),(0x4bee328,generic),(sp+0x110,ret)]:Q(a,v)
 for a,v in[(ssf+8,7),(target+0xc,7),(target+0x160,9),(controller+0xc,9),(ssf+0x170,11),(ctx+0xc,11),(handle+8,13),(source+0xc,13),(ssf+0x110,phase)]:W(a,v)
 u.mem_write(sp+0xf8,bytes([int(suppressed)]));events=[]
 def hook(c,a,n,_):
  if a==param:c.reg_write(UC_ARM64_REG_W0,11002)
  elif a==executor:c.reg_write(UC_ARM64_REG_X0,handle)
  elif a==generic:events.append(dict(operation='generic-property-request'))
  elif a==add:events.append(dict(operation='secondary-add',combineId=c.reg_read(UC_ARM64_REG_W3)))
  elif a==remove:events.append(dict(operation='secondary-remove',combineId=c.reg_read(UC_ARM64_REG_W1),layers=c.reg_read(UC_ARM64_REG_W5)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X19,ssf),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x430fd0c,ret,count=1000)
 return dict(phase=phase,suppressed=suppressed,events=events)
if __name__=='__main__':
 print([duration_stage(x)for x in['enter','update','leave']]);print([secondary(p,s)for p in[0,2]for s in[False,True]])
