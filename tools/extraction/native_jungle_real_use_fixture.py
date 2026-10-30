"""Original whole ObjAgent RealUseSkill normal config89=0 branch. Controller acceptance prepared."""
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
def fixture(acceptedWord):
 u,W,Q,I=machine();ag,ctrl,actor,skill,slot,base,cfg,vt,root,p1,p2=[0x14000000+i*0x1000 for i in range(11)]
 for a in [ag,ctrl,actor,skill,slot,base,cfg,vt,root,p1,p2]:W(a,bytes(4096))
 Q(ag+0x108,ctrl);Q(ctrl,vt);Q(ctrl+0x10,actor);I(ctrl+0x18,7);I(actor+8,10);I(actor+0xc,7);Q(actor+0x170,skill);I(actor+0x178,7);I(skill+0xc,7);Q(skill+0xc0,slot);I(skill+0xc8,7);I(slot+8,10);I(slot+0xc,7);Q(slot+0xe0,base);I(slot+0xe8,7);I(base+8,10);I(base+0xc,7);Q(base+0x88,cfg)
 Q(0x4ad0920,0);Q(0x49afff0,p1);Q(p1,p2);Q(p2,root);Q(root+0x3e8,0x1400b000)
 destinations=[('profile',0x4a4ea10),('profilePayload',0x4a4ea50),('controlGetter',0x4b2a240),('contextGetter',0x4b2a250),('failure',0x4b5e800),('success',0x4b5e7f0)]
 callbacks={};stub=0x1400c000
 for i,(name,cell)in enumerate(destinations):a=stub+i*16;Q(cell,a);W(a,bytes.fromhex('c0035fd6'));callbacks[a]=name
 Q(vt+0x1d0,stub+0x100);W(stub+0x100,bytes.fromhex('c0035fd6'));callbacks[stub+0x100]='acceptance'
 W(0x2d0e288,read(0x2d0e288,0x544));W(0x1400d000,bytes(4096));W(0x1400e000,bytes(4096));calls=[]
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='acceptance':calls.append(dict(kind=name,slot=c.reg_read(UC_ARM64_REG_W1)));c.reg_write(UC_ARM64_REG_W0,acceptedWord)
  elif name in ['success','failure']:calls.append(dict(kind=name));c.reg_write(UC_ARM64_REG_W0,0)
  elif name:c.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,ag),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_SP,0x1400dff0),(UC_ARM64_REG_LR,0x1400e000)]:u.reg_write(r,v)
 u.emu_start(0x2d0e288,0x1400e000,count=2000)
 return dict(acceptedWord=acceptedWord,status=u.reg_read(UC_ARM64_REG_W0),calls=calls)
