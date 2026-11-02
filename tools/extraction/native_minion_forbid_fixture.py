"""Original Forbid counters and ObjAgent movement/slot0 admission.

Dictionary selection, BT-only exemption, unrelated skill readiness, profiling
and counter notifications are declared neutral producers; no target calls.
"""
import sys,struct,json
from pathlib import Path
sys.path[:0]=['tools/extraction','/Users/teodev/Developer/hok-reference/recovered']
from angela_death_static import read
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
CODE=[(0x358e034,120),(0x358e0b8,120),(0x3685640,196),(0x358e244,108),(0x358e2b0,108),(0x2d05574,536),(0x2d0ecb4,272),(0x3592204,172),(0x36853d0,160),(0x35922b0,20)]
def fixture(operations,*,entity_can_move=1,ready=True,root_valid=True,readiness_initializer=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def W(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 def Q(a,v):W(a,struct.pack('<Q',v))
 def I(a,v):W(a,struct.pack('<I',v&0xffffffff))
 def i(a):return struct.unpack('<i',u.mem_read(a,4))[0]
 agent,ctrl,root,skill,slot,row,entity,empty,stack,stub=[0x10000000+k*4096 for k in range(10)]
 for a in [agent,ctrl,root,skill,slot,row,entity,empty,stack,stub]:W(a,bytes(4096))
 for a,n in CODE:W(a,read(a,n))
 Q(agent+0x108,ctrl);I(agent+0x110,7);I(ctrl+8,3);I(ctrl+12,7);I(ctrl+0x50,6);I(ctrl+0x4c,0)
 Q(ctrl+0x10,root);I(ctrl+0x18,7);I(root+12,7 if root_valid else 8);Q(root+0x2f0,entity);W(entity+0xf4,bytes([entity_can_move]));Q(root+0x170,skill);I(root+0x178,7);I(skill+12,7)
 Q(slot,row);I(slot+8,7);I(row+12,7);Q(row+0x88,row+0x100);Q(0x4ad0940,empty)
 Q(0x4b2a940,0x3592204);Q(0x4b35998,0x36853d0);Q(0x4b2a950,0x35922b0);Q(0x4b359c8,0x3685640)
 callbacks={};notifications=[]
 def stubcall(name,cells):
  a=stub+len(callbacks)*16;callbacks[a]=name;W(a,bytes.fromhex('c0035fd6'))
  for cell in cells:Q(cell,a)
 stubcall('profile',[0x4a4ea50,0x4a4ea60,0x4a4e9c8]);stubcall('profile-off',[0x4a4e9e8]);stubcall('notification',[0x4b2a800]);stubcall('dict-empty',[0x4ab9630]);stubcall('bt-only-provider',[0x4b35bd8]);stubcall('slot',[0x4b35b18]);stubcall('skill-ready',[0x4b35b38])
 initialization=readiness_initializer(u,W,Q,I,dict(agent=agent,controller=ctrl,actor=root,component=skill,base=row,empty=empty))if readiness_initializer else None
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name in ['profile-off','dict-empty','bt-only-provider']:c.reg_write(UC_ARM64_REG_W0,0)
  elif name=='slot':assert c.reg_read(UC_ARM64_REG_W1)==0;c.reg_write(UC_ARM64_REG_X0,slot)
  elif name=='skill-ready':assert c.reg_read(UC_ARM64_REG_W1)==0;c.reg_write(UC_ARM64_REG_W0,int(ready))
  elif name=='notification':
   kind=c.reg_read(UC_ARM64_REG_W1);notifications.append(dict(kind=kind,entering=bool(c.reg_read(UC_ARM64_REG_W2)&1),count=i(ctrl+0x23c+4*kind)))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(pc,a0,a1=0,a2=0,a3=0):
  for reg,v in [(UC_ARM64_REG_X0,a0),(UC_ARM64_REG_W1,a1),(UC_ARM64_REG_W2,a2),(UC_ARM64_REG_W3,a3),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stub+0xf00)]:u.reg_write(reg,v)
  try:u.emu_start(pc,stub+0xf00,count=2000);assert u.reg_read(UC_ARM64_REG_PC)==stub+0xf00
  except Exception as ex:raise RuntimeError(f'Forbid fixture {pc:x} at{u.reg_read(UC_ARM64_REG_PC):x}')from ex
  return u.reg_read(UC_ARM64_REG_W0)
 def snapshot():return dict(moveCounter=i(ctrl+0x240),skillCounter=i(skill+0x274),behavior=i(ctrl+0x50),previousBehavior=i(ctrl+0x4c),agentDisabled=u.mem_read(agent+0xdc,1)[0],canMove=run(0x2d05574,agent),canUseSkill=run(0x2d0ecb4,agent,0),refs=i(ctrl+8))
 results=[dict(operation='initial',**snapshot())]
 for op in operations:
  if op in ['enter','leave']:
   run(0x358e244 if op=='enter'else 0x358e2b0,ctrl,1)
   run(0x358e034 if op=='enter'else 0x358e0b8,ctrl,0)
  elif op in ['move-enter','move-leave']:run(0x358e244 if op=='move-enter'else 0x358e2b0,ctrl,1)
  elif op in ['skill-enter','skill-leave']:run(0x358e034 if op=='skill-enter'else 0x358e0b8,ctrl,0)
  else:raise ValueError(op)
  results.append(dict(operation=op,**snapshot()))
 return dict(entityCanMove=entity_can_move,skillReady=ready,rootGenerationValid=root_valid,operations=operations,steps=results,notifications=notifications,**({'readinessInitialization':initialization}if initialization is not None else{}))
if __name__=='__main__':print(json.dumps(fixture(['enter','enter','leave','leave']),indent=2))
