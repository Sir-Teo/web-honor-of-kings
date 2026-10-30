"""Original ARM64 prepared lifecycle stages; no target operations."""
import inspect,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data,generic
from build_native_hou_yi_s2_slow_state import exit_generic

def percent_entry(old):
 s=inspect.getsource(generic).replace('def generic(amount,resistance,old):','def f(amount,resistance,old):').replace('(0x4ac4c88,remove)','(0x4ac4c78,remove)').replace('(UC_ARM64_REG_W2,0)','(UC_ARM64_REG_W2,1)').replace('read(0x203064)-v','read(0x203064)+v').replace("'removeArguments':out","'addArguments':out,'saved114':read(0x200114)")
 n=dict(globals());exec(s,n);return n['f'](3000,0,old)
def percent_exit(old,saved,changedAmount):
 s=inspect.getsource(exit_generic).replace('def exit_generic(amount,resistance,old,saved):','def f(amount,resistance,old,saved):').replace('(0x4ac4c78,remove)','(0x4ac4c88,remove)').replace('(UC_ARM64_REG_W2,0)','(UC_ARM64_REG_W2,1)').replace('read(0x203064)+v','read(0x203064)-v').replace("'addArguments':out","'removeArguments':out")
 n=dict(globals());exec(s,n);return n['f'](changedAmount,0,old,saved)

def periodic(operation):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2eae000,0x4000),(0x4add000,4096),(0x4ade000,4096),(0x4a4e000,4096),(0x4ab5000,4096),(0x100000,4096),(0x200000,0x2000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x2eaf650,0xce4),(0x2eb0334,0xc38),(0x2eb0f6c,0xc20),(0x2eae33c,0x68),(0x2eae3b0,0x54)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));ret=0x100000;noop=ret+4;dispatch=ret+8
 for a in[ret,noop,dispatch]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4addf00,0x2eae33c),(0x4addf10,0x2eae3b0),(0x4a4e9c8,noop),(0x4addf60,noop),(0x4ab5270,noop),(0x4ab5280,noop),(0x4addf70,dispatch)]:Q(a,v)
 Q(0x200010,0x201000);W(0x20009c,0);u.mem_write(0x200271,b'\1');u.mem_write(0x201059,b'\0');events=[]
 def hook(uc,a,n,d):
  if a==dispatch:events.append(uc.reg_read(UC_ARM64_REG_W1))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_W2,66),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start({'enter':0x2eaf650,'update':0x2eb0f6c,'leave':0x2eb0334}[operation],ret,count=2000)
 return{'operation':operation,'resolvedFrequency0':True,'template59False':True,'SSFStateDispatches':events}

def function70(target,state=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x371f000,4096),(0x4a4e000,4096),(0x4add000,4096),(0x4aec000,4096),(0x100000,4096),(0x200000,0x3000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x371f848,data(0x371f848,0x164));ret=0x100000;noop=ret+4;param=ret+8;remove=ret+12
 for a in[ret,noop,param,remove]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in[(0x4a4ea60,noop),(0x4addec8,param),(0x4aec160,remove),(0x200000,0x201000),(0x201200,0x202000)]:Q(a,v)
 W(0x200008,7);W(0x20100c,7);W(0x200110,state);calls=[]
 def hook(uc,a,n,d):
  if a==param:uc.reg_write(UC_ARM64_REG_W0,target if uc.reg_read(UC_ARM64_REG_W1)==0 else 0)
  elif a==remove:
   sp=uc.reg_read(UC_ARM64_REG_SP);calls.append({'targetCombineId':uc.reg_read(UC_ARM64_REG_W1),'flagsW2to6':[uc.reg_read(r)for r in[UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5,UC_ARM64_REG_W6]],'stackStopFlags':[u.mem_read(sp,1)[0],u.mem_read(sp+8,1)[0]]})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x371f848,ret,count=2000);return{'selectedTargetCombineId':target,'SSFState':state,'removeCalls':calls}

def immediate_stop_flag(rowFlag,incoming):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x36ae000,4096),(0x4ad0000,4096),(0x100000,4096),(0x200000,0x2000)]:u.mem_map(a,n)
 u.mem_write(0x36aea4c,data(0x36aea4c,0x34));u.mem_write(0x100000,bytes.fromhex('c0035fd6'));u.mem_write(0x4ad05c8,struct.pack('<Q',0x100000));u.mem_write(0x2000b0,struct.pack('<Q',0x201000));u.mem_write(0x2013b2,bytes([rowFlag]));calls=[]
 def hook(uc,a,n,d):
  if a==0x100000:calls.append({'immediateW1':uc.reg_read(UC_ARM64_REG_W1),'bypassW2':uc.reg_read(UC_ARM64_REG_W2)})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X21,0x200000),(UC_ARM64_REG_W20,incoming),(UC_ARM64_REG_W19,0)]:u.reg_write(r,v)
 u.emu_start(0x36aea4c,0x36aea80,count=100)
 return{'removedBuffRowImmediateStop':rowFlag,'incomingImmediateStop':incoming,'commonStopCalls':calls}

def percent_mode_store(forwardedFalseBool):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2c2c000,4096),(0x4ac4000,4096),(0x200000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2c2c230,data(0x2c2c230,0x1c))
 for r,v in[(UC_ARM64_REG_W22,int(forwardedFalseBool)),(UC_ARM64_REG_X19,0x200000),(UC_ARM64_REG_X10,0x4ac4000)]:u.reg_write(r,v)
 u.emu_start(0x2c2c230,0x2c2c24c,count=20)
 return{'ultimateInitializerStackBoolean':int(forwardedFalseBool),'modeByte94':u.mem_read(0x200094,1)[0]}
