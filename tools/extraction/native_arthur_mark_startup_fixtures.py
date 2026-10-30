"""Selected mark initialization/startup and trigger code, original ARM64 host only."""
from build_native_hou_yi_s2_slow import data,REF
from unicorn import *
from unicorn.arm64_const import *
import struct

def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2eba000,0x2000),(0x2d2a000,4096),(0x36a6000,4096),(0x4ade000,4096),(0x4a4e000,4096),(0x4ad0000,4096),(0x4b37000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));noop=0x100000;u.mem_write(noop,bytes.fromhex('c0035fd6'));u.reg_write(UC_ARM64_REG_SP,0x30ff00);u.reg_write(UC_ARM64_REG_LR,noop)
 return u,Q,W,B,noop

def startup_fixture(row108,context_d72,delta):
 u,Q,W,B,noop=machine();owner=0x200000;row=0x201000;root=0x202000;ctx=0x203000;frame=0x204000;action=0x205000;vtable=0x206000
 u.mem_write(0x2eba728,data(0x2eba728,0x10));B(row+0x108,row108);u.reg_write(UC_ARM64_REG_X9,row);u.reg_write(UC_ARM64_REG_X20,owner);u.emu_start(0x2eba728,0x2eba738,count=10)
 flag=u.mem_read(owner+0x60,1)[0]
 u.mem_write(0x2d2a350,data(0x2d2a350,0x54));u.mem_write(0x36a6de4,data(0x36a6de4,8));Q(owner,vtable);Q(vtable+0xb8,noop);Q(root+0x400,ctx);Q(root+0x3a0,frame);W(frame+0x58,delta);B(ctx+0xd72,context_d72);Q(0x4b37438,0x36a6de4);Q(0x4ad0380,noop+4);u.mem_write(noop+4,bytes.fromhex('c0035fd6'));sp=u.reg_read(UC_ARM64_REG_SP);Q(sp+0x30,0x207000);Q(0x207000,action);updates=[]
 def hook(uc,a,n,_):
  if a==noop+4:updates.append({'action':hex(uc.reg_read(UC_ARM64_REG_X0)),'delta':uc.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X20,owner);u.reg_write(UC_ARM64_REG_X22,0x208000);Q(0x208000,root)
 u.emu_start(0x2d2a350,0x2d2a3a4,count=200)
 return {'row108':row108,'contextD72':bool(context_d72),'frameDeltaMs':delta,'owner60':flag,'initialUpdates':updates}

def trigger_fixture(layers,immune=0):
 u,Q,W,B,noop=machine();owner=0x200000;row=0x201000
 for a,n in [(0x2ebb270,0x90),(0x2ebb0d4,0xac),(0x2eba904,0x48)]:u.mem_write(a,data(a,n))
 for slot,target in [(0x4a4e9c8,noop),(0x4ade6e8,0x2ebb0d4),(0x4ade698,0x2eba904),(0x4ade638,noop+4),(0x4ade6c8,noop+8)]:Q(slot,target)
 for a in [noop+4,noop+8]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(owner+0xd8,row);W(owner+0x78,layers);W(owner+0x7c,immune);W(row+0x30,1)
 # exact16610 row defaults: onlyTriggerLayer0,cost0,layerEffect0,immune0,addImmune0
 dispatch=[];cost=[]
 def hook(uc,a,n,_):
  if a==noop+4:
   value=uc.reg_read(UC_ARM64_REG_W1);W(owner+0x78,value);cost.append(value)
  if a==noop+8:dispatch.append({'forwardedLayerCount':uc.reg_read(UC_ARM64_REG_W3),'sourceContext':hex(uc.reg_read(UC_ARM64_REG_X2))})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,owner),(UC_ARM64_REG_X1,0x202000),(UC_ARM64_REG_X2,0x203000)]:u.reg_write(r,v)
 u.reg_write(UC_ARM64_REG_LR,noop+0x100);u.emu_start(0x2ebb270,noop+0x100,count=1000)
 return {'layersBefore':layers,'immuneBefore':immune,'layersAfter':struct.unpack('<i',u.mem_read(owner+0x78,4))[0],'layerSetterRequests':cost,'spawnP5Requests':dispatch}
if __name__=='__main__':
 for r,c in [(0,0),(1,0),(0,1),(2,0)]:print(startup_fixture(r,c,66))
 for layers,immune in [(0,0),(1,0),(1,1)]:print(trigger_fixture(layers,immune))
