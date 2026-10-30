"""Original whole SkillUseCacheTick early returns; no nonnull valid execution."""
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
def fixture(actorValid,skillValid,cache):
 u,W,Q,I=machine();event,template,action,actionHandle,actor,skill,unit,actorHandle=[0x13000000+i*0x1000 for i in range(8)]
 for a in [event,template,action,actionHandle,actor,skill,unit,actorHandle]:W(a,bytes(4096))
 Q(event+0x10,template);Q(actionHandle,action);Q(actorHandle,actor);I(actorHandle+8,7);I(actor+0xc,7 if actorValid else 8);Q(actor+0x170,skill);I(actor+0x178,7);I(skill+0xc,7 if skillValid else 8);Q(skill+0xa8,unit if cache!='null'else 0);I(skill+0xb0,7);I(unit+0xc,8 if cache=='stale'else 7)
 W(0x2a6c8a8,read(0x2a6c8a8,0x204))
 for cell,dest in [(0x4a4e9c8,0x13008010),(0x4ad03f0,0x13008020)]:Q(cell,dest);W(dest,bytes.fromhex('c0035fd6'))
 W(0x13009000,bytes(4096));W(0x1300a000,bytes(4096));lookups=[]
 def hook(c,a,n,_):
  if a==0x13008010:c.reg_write(UC_ARM64_REG_W0,0)
  if a==0x13008020:lookups.append(c.reg_read(UC_ARM64_REG_W1));c.reg_write(UC_ARM64_REG_X0,actorHandle)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,actionHandle),(UC_ARM64_REG_SP,0x13009ff0),(UC_ARM64_REG_LR,0x1300a000)]:u.reg_write(r,v)
 u.emu_start(0x2a6c8a8,0x1300a000,count=500)
 return dict(actorValid=actorValid,skillValid=skillValid,cache=cache,actorLookups=lookups,output=dict(cacheDispatches=0))
