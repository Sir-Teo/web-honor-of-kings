"""Original ChangeSkill parameter/activation/update/recovery with prepared lookup and notifications."""
import struct
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
def fixture(effect=5000,previousRemaining=1000,newSkill=20631,recoverSkill=20630,delta=0,paused=False,activeBefore=True,comboBefore=1000,mode='accept-update'):
 u,W,Q,I=machine();unit,slot,owner,oldcfg,newcfg,recfg,packet,vt,root,p1,p2,ret,stack=[0x16000000+i*0x1000 for i in range(13)]
 for a in[unit,slot,owner,oldcfg,newcfg,recfg,packet,vt,root,p1,p2,ret,stack]:W(a,bytes(4096))
 B=lambda a,v:W(a,bytes([int(v)]));rw=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 for a in[slot,owner,oldcfg,newcfg,recfg]:I(a+8,10);I(a+0xc,7)
 Q(unit,vt);Q(vt+0x68,0x2c4d164);Q(unit+0x40,slot);I(unit+0x48,7);B(unit+0x88,paused);B(unit+0x10,activeBefore);I(unit+0x18,5000);I(unit+0x1c,previousRemaining);I(unit+0x20,comboBefore);I(unit+0x94,5000);I(unit+0x24,newSkill);I(unit+0x28,recoverSkill)
 Q(slot+0xb0,owner);I(slot+0xb8,7);Q(slot+0xe0,oldcfg);I(slot+0xe8,7);I(oldcfg+0x10,20630);I(newcfg+0x10,newSkill);I(recfg+0x10,recoverSkill);Q(slot+0xf8,0x1600e000)
 I(packet,effect);I(packet+4,newSkill);I(packet+8,recoverSkill)
 for off in[0x1c,0x1f,0x21,0x22]:B(packet+off,1)
 # These are the source event's default flags, mapped by original event packet stores and parameter installer.
 for off in[0x11,0x12,0x8b,0x8c]:B(unit+off,1)
 Q(0x49afff0,p1);Q(p1,p2);Q(p2,root);Q(root+0x3e8,0x1600f000);Q(0x49b0050,0x16010000);Q(0x16010000,0x123)
 calls=[];lookups=[];stub=0x16011000;callbacks={}
 for i,(cell,name)in enumerate([(0x4a4e9c8,'debug'),(0x4b3c2a0,'lookup'),(0x4ac62d0,'cd-start'),(0x4b5b760,'activate-event'),(0x4b5b770,'recover-event'),(0x4b5b780,'combo-event')]):
  dest=stub+i*16;Q(cell,dest);W(dest,bytes.fromhex('c0035fd6'));callbacks[dest]=name
 Q(0x4ae9b08,0x2fa8500);Q(0x4ac6588,0x2c4c898)
 for a,n in[(0x2c4cd60,0x120),(0x2c4c898,0x318),(0x2fa8500,0x9c),(0x2c4d6b4,0x124),(0x2c4d164,0x420)]:W(a,read(a,n))
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='lookup':
   ident=c.reg_read(UC_ARM64_REG_W0);out=c.reg_read(UC_ARM64_REG_X8);obj=newcfg if ident==newSkill else recfg;Q(out,obj);I(out+8,7);Q(out+16,0);lookups.append(ident)
  elif name=='cd-start':calls.append(dict(kind=name,args=[c.reg_read(r)for r in[UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5]]))
  elif name in['activate-event','recover-event','combo-event']:
   calls.append(dict(kind=name,remainingAtCallback=rw(unit+0x1c),comboRemainingAtCallback=rw(unit+0x20)))
  elif name:c.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 def execute(pc,x0,x1):
  for r,v in[(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(pc,ret,count=10000)
 if mode!='accept-update':Q(slot+0x1e0,newcfg);I(slot+0x1e8,7)
 if mode=='accept-update':execute(0x2c4cd60,unit,packet)
 execute(0x2c4d6b4,unit,delta)
 ptr=struct.unpack('<Q',u.mem_read(slot+0x1e0,8))[0];selected=rw(ptr+0x10)if ptr else 20630
 return dict(input=dict(effect=effect,previousRemaining=previousRemaining,newSkill=newSkill,recoverSkill=recoverSkill,delta=delta,paused=paused,activeBefore=activeBefore,comboBefore=comboBefore,mode=mode),output=dict(remainingMs=rw(unit+0x1c),fullEffectMs=rw(unit+0x18),comboRemainingMs=rw(unit+0x20),comboFullMs=rw(unit+0x94),active=bool(u.mem_read(unit+0x10,1)[0]),paused=bool(u.mem_read(unit+0x88,1)[0]),recoverSkillId=rw(unit+0x28),selectedSkillId=selected,lookups=lookups,calls=calls))
