"""Whole native ordinary nearest-selector initializer and candidate callback.
Prepared visible/attackable source and spatial candidates; no live target call.
"""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
CODE=[(0x2e0ddf4,0x2dc),(0x2e0e0dc,0x150),(0x220a9e4,0xa0),(0x222c664,0x70)]
LINE_CODE=[(0x2e0e888,0x3fc),(0x2e0ecfc,0x17c),(0x2e0ec84,0x6c),(0x3dd1484,8),(0x2cc1b9c,0x10),*CODE[2:]]
def fixture(radius,candidates,abandon=0,*,attack_line=None,current_line=True,excluded_organ_type=0,controller_kind=1):
 u,W,Q,I=machine();sel,source,ctrl,static,vt,null,root1,root2,manager,managerVt,rules,ruleRoot,stack,stop,stubs=[0x16000000+i*4096 for i in range(15)]
 for a in [sel,source,ctrl,static,vt,null,root1,root2,manager,managerVt,rules,ruleRoot,stack,stop,stubs]:W(a,bytes(4096))
 I(source+8,10);I(source+0xc,7);I(source+0x34,31);I(source+0x58,1);I(source+0x5c,1);Q(source+0xc8,static);W(static+0x172,b'\1')
 Q(source+0x158,ctrl);I(source+0x160,7);I(ctrl+0xc,7);Q(ctrl,vt);W(source+0x300,struct.pack('<iiiBB2x',10000,0,-10000,0,0))
 sourceHandle=stop+0x100;Q(sourceHandle,source);I(sourceHandle+8,7)
 Q(0x4ad0940,null);Q(null+0x100,null)
 for cell in [0x49affe0,0x49b0448,0x49b0d90,0x49b03e0]:Q(cell,null+0x100)
 Q(0x4b83a58,root1);Q(root1,root2);Q(root2+0x2b0,manager);Q(manager,managerVt);Q(rules,ruleRoot)
 callbacks={};prepared={};handles=[]
 def stub(name,cell):
  a=stubs+len(callbacks)*16;Q(cell,a);W(a,bytes.fromhex('c0035fd6'));callbacks[a]=name
 stub('profile',0x4a4ea18);stub('can-be-attacked',0x4b4fe40);stub('relations',managerVt+0x60);stub('receiver',vt+0x200)
 Q(0x4a4ea10,stubs)
 if attack_line is not None:
  stub('controller-kind',vt+0xf8);Q(0x4bb78b8,0x3dd1484)
 for a,n in LINE_CODE if attack_line is not None else CODE:W(a,read(a,n))
 W(0x22428ec,bytes.fromhex('c0035fd6'))
 for i,c in enumerate(candidates):
  base=0x17000000+i*0x10000;actor=base;owner=base+0x1000;spatial=base+0x2000;handle=base+0x3000;targetCtrl=base+0x4000;row=base+0x5000
  for a in [actor,owner,spatial,handle,targetCtrl,row]:W(a,bytes(4096))
  I(actor+8,10);I(actor+0xc,7);I(actor+0x34,c['id']);I(actor+0x58,c.get('actorType',0));I(actor+0x5c,c.get('camp',2));Q(actor+0x158,targetCtrl);I(actor+0x160,7);I(targetCtrl+0xc,7);Q(targetCtrl+0x658,row)
  W(row+0xcd,bytes([c.get('monsterType',1),c.get('soldierType',1)]));W(targetCtrl+0x6f9,bytes([int(c.get('callActorVisible',True))]))
  Q(targetCtrl+0x6d8,row);I(row+0x68,c.get('attackLine',0));W(row+0x7c,bytes([c.get('organType',1)]))
  Q(spatial+0x18,owner);I(spatial+0x20,7);I(owner+0xc,7);Q(owner+0x108,actor);I(owner+0x110,7);Q(handle,spatial)
  W(actor+0x300,struct.pack('<iiiBB2x',10000+c.get('dx',0),c.get('y',0),-10000+c.get('dz',0),0,0));prepared[actor]=c
  handles.append(handle)
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='profile':return
  if name=='relations':c.reg_write(UC_ARM64_REG_X0,rules)
  if name=='controller-kind':c.reg_write(UC_ARM64_REG_W0,controller_kind)
  if name=='can-be-attacked':c.reg_write(UC_ARM64_REG_W0,int(prepared[c.reg_read(UC_ARM64_REG_X0)].get('attackable',True)))
  if name=='receiver':
   actor=struct.unpack('<Q',u.mem_read(c.reg_read(UC_ARM64_REG_X1),8))[0];c.reg_write(UC_ARM64_REG_W0,int(prepared[actor].get('receiver',True)))
  if a==0x22428ec:
   actor=c.reg_read(UC_ARM64_REG_X0);assert actor==source or actor in prepared;c.reg_write(UC_ARM64_REG_X0,actor+0x300);c.reg_write(UC_ARM64_REG_PC,c.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 def call(pc,args):
  for reg,v in [(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop),*args]:u.reg_write(reg,v)
  try:u.emu_start(pc,stop,count=2500)
  except Exception as e:raise RuntimeError(f"native pc={u.reg_read(UC_ARM64_REG_PC):x}")from e
 if attack_line is not None:
  # Selected source spawn copy: SoldierRegion.RouteID+a8 becomes controller1f0.
  wave,region,ctrlHandle=stop+0x200,stop+0x400,stop+0x600;Q(wave+0xb8,region);I(region+0xa8,attack_line);Q(ctrlHandle,ctrl)
  u.reg_write(UC_ARM64_REG_X19,wave);u.reg_write(UC_ARM64_REG_X9,ctrlHandle);u.emu_start(0x2cc1b9c,0x2cc1bac,count=4)
  assert struct.unpack('<I',u.mem_read(ctrl+0x1f0,4))[0]==attack_line
  call(0x2e0ecfc,[(UC_ARM64_REG_X0,sel),(UC_ARM64_REG_X1,sourceHandle),(UC_ARM64_REG_W2,radius),(UC_ARM64_REG_W3,abandon),(UC_ARM64_REG_W4,25),(UC_ARM64_REG_W5,int(current_line)),(UC_ARM64_REG_W6,excluded_organ_type)])
 else:call(0x2e0e0dc,[(UC_ARM64_REG_X0,sel),(UC_ARM64_REG_X1,sourceHandle),(UC_ARM64_REG_W2,radius),(UC_ARM64_REG_W3,abandon),(UC_ARM64_REG_W4,25)])
 trace=[]
 for c,handle in zip(candidates,handles):
  call(0x2e0e888 if attack_line is not None else 0x2e0ddf4,[(UC_ARM64_REG_X0,sel),(UC_ARM64_REG_X1,handle)]);chosen=struct.unpack('<Q',u.mem_read(sel+0x10,8))[0]
  trace.append(dict(candidate=c['id'],selected=struct.unpack('<I',u.mem_read(chosen+0x34,4))[0]if chosen else 0,bestDistanceSquared=struct.unpack('<Q',u.mem_read(sel+0x408,8))[0]))
 result=dict(radius=radius,abandon=abandon,candidates=[dict(c)for c in candidates],trace=trace,selected=trace[-1]['selected']if trace else 0)
 if attack_line is not None:result.update(attackLine=attack_line,currentLine=current_line,excludedOrganType=excluded_organ_type,controllerKind=controller_kind)
 return result
if __name__=='__main__':
 import json
 print(json.dumps(fixture(7000,[dict(id=10,dx=7000),dict(id=11,dx=6000),dict(id=12,dx=6000),dict(id=13,dx=1000,camp=1),dict(id=14,dx=1000,actorType=1,monsterType=2,soldierType=3)])))
