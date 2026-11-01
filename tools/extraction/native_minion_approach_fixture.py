"""Whole original actor-target approach predicate with selected source skill rows.

Ordinary monster owner, same-cell positions, neutral range extension, retained
valid target/controller/slot handles. Position and extent producers are prepared.
"""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
CODE=[(0x2d10124,0x4a8),(0x35922d8,0x38),(0x36877a8,0x114),(0x36878bc,0xac),(0x368c100,0xf8),(0x2fac3c8,0xa0),(0x2d1b450,0x58),(0x222c664,0x70),(0x2f90864,0x194)]
MOVEMENT_CODE=[(0x2d118d0,0x6f0),(0x368c0a0,0x60),(0x38760ec,0x58)]
def fixture(skill_id,raw,dx,dz,extent,target_type=0,dy=0,*,movement=None):
 u,W,Q,I=machine();ag,ctrl,source,component,context,slot,base,cfg,target,tc,vt,lookup,stack,stop,stubs=[0x15000000+i*4096 for i in range(15)]
 for a in [ag,ctrl,source,component,context,slot,base,cfg,target,tc,vt,lookup,stack,stop,stubs]:W(a,bytes(4096))
 Q(ag+0x108,ctrl);Q(ctrl+0x10,source);I(ctrl+0x18,7);Q(ctrl+0x178,context);I(ctrl+0x180,7)
 for a in [source,component,context,slot,base,target,tc]:I(a+8,10);I(a+0xc,7)
 I(source+0x58,1);Q(source+0x170,component);I(source+0x178,7)
 Q(component+0xc0,slot);I(component+0xc8,7);Q(slot+0xe0,base);I(slot+0xe8,7);Q(base+0x88,cfg);W(cfg,raw)
 I(target+0x34,42);I(target+0x58,target_type);Q(target+0x158,tc);I(target+0x160,7);Q(tc,vt);Q(lookup,target);I(lookup+8,7)
 W(source+0x300,struct.pack('<iiiBB2x',10000,dy,-10000,0,0));W(target+0x300,struct.pack('<iiiBB2x',10000+dx,0,-10000+dz,0,0));Q(target+0x250,target+0x300)
 root=stop+0x400;Q(0x49afff0,root);Q(root,root+0x20);Q(root+0x20,root+0x40);Q(root+0x40+0x388,root+0x80)
 callbacks={}
 def stub(name,cell):
  a=stubs+len(callbacks)*16;Q(cell,a);W(a,bytes.fromhex('c0035fd6'));callbacks[a]=name
 for name,cell in [('trace',0x4a4e9c8),('empty-range-extension',0x4a93cd0),('world-lookup',0x4bb7ac0),('point',0x4b523f8)]:stub(name,cell)
 extent_pc=stubs+0x100;W(extent_pc,bytes.fromhex('c0035fd6'));Q(vt+0xf0,extent_pc);callbacks[extent_pc]='extent'
 for cell,a in [(0x4b2a970,0x35922d8),(0x4b35c98,0x36877a8),(0x4b35ca8,0x36878bc),(0x4b36190,0x368c100),(0x4ae9ed8,0x2fac3c8),(0x4acfa40,0x2d1b450)]:Q(cell,a)
 # The getters read a fallback global pointer even when selecting a valid slot.
 Q(0x49b0400,stop+0x200);Q(stop+0x200,stop+0x200)
 for a,n in CODE:W(a,read(a,n))
 calls=[];movement_calls=[]
 if movement is not None:
  I(ag+0x110,7);I(ctrl+0xc,7);Q(source+0x158,ctrl);I(source+0x160,7);Q(ctrl,vt)
  for name,cell in [('trace-enter',0x4a4e9c0),('trace-value',0x4a4eab0),('attackable-gate',0x4aeb4f8),('target-range-dictionary',0x4b28200),('terminate',0x4b2a5c0),('clear-target',0x4b2a6e0)]:stub(name,cell)
  for cell,a in [(0x4b4fe40,0x38760ec),(0x4b36180,0x368c0a0)]:Q(cell,a)
  if not movement.get('attackable',True):Q(target+0x280,lookup+0x200);I(target+0x288,7);I(lookup+0x20c,7)
  Q(component+0x500,lookup+0x100);I(lookup+0x104,movement.get('targetRangeExtensionRaw',0)&0xffffffff)
  move_pc=stubs+0x300;W(move_pc,bytes.fromhex('c0035fd6'));Q(vt+0x1e0,move_pc);callbacks[move_pc]='move'
  for a,n in MOVEMENT_CODE:W(a,read(a,n))
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='trace':pass
  elif name=='empty-range-extension':c.reg_write(UC_ARM64_REG_W0,0)
  elif name=='world-lookup':
   assert c.reg_read(UC_ARM64_REG_W1)==42;c.reg_write(UC_ARM64_REG_X0,lookup)
  elif name=='point':c.reg_write(UC_ARM64_REG_X0,target+0x300)
  elif name=='extent':c.reg_write(UC_ARM64_REG_W0,extent)
  elif name=='attackable-gate':c.reg_write(UC_ARM64_REG_W0,0)
  elif name=='target-range-dictionary':
   assert c.reg_read(UC_ARM64_REG_X0)==component+0x500
   assert struct.unpack('<I',c.mem_read(c.reg_read(UC_ARM64_REG_X1),4))[0]==42
   I(c.reg_read(UC_ARM64_REG_X3),0);c.reg_write(UC_ARM64_REG_W0,int('targetRangeExtensionRaw'in movement))
  elif name in ['terminate','clear-target']:movement_calls.append(dict(method=name))
  elif name=='move':
   packed=struct.pack('<QQ',c.reg_read(UC_ARM64_REG_X1),c.reg_read(UC_ARM64_REG_X2))
   sp=c.reg_read(UC_ARM64_REG_SP)
   movement_calls.append(dict(method='move',pointRaw=list(struct.unpack('<iii',packed[:12])),arguments=[c.reg_read(r)for r in [UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5,UC_ARM64_REG_W6,UC_ARM64_REG_W7]],stackFlags=[c.mem_read(sp+i,1)[0]for i in [0,8,16]]))
  if a==0x22428ec:
   actor=c.reg_read(UC_ARM64_REG_X0);assert actor in [source,target];c.reg_write(UC_ARM64_REG_X0,actor+0x300);c.reg_write(UC_ARM64_REG_PC,c.reg_read(UC_ARM64_REG_LR))
  if a in [0x2d10508,0x2d1046c,0x368c100,0x2fac3c8]:calls.append(hex(a))
 W(0x22428ec,bytes.fromhex('c0035fd6'));u.hook_add(UC_HOOK_CODE,hook)
 # Execute the complete original actor-target setter before querying approach.
 for r,v in [(UC_ARM64_REG_X0,context),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_W2,42),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(r,v)
 u.emu_start(0x2f90864,stop,count=1000)
 assert struct.unpack('<I',u.mem_read(context+0x5c,4))[0]==1 and struct.unpack('<Q',u.mem_read(context+0x60,8))[0]==target
 if movement is not None:
  I(tc+0x50,movement.get('targetState',0))
  if not movement.get('targetControllerValid',True):I(target+0x160,8)
  if not movement.get('sourceControllerValid',True):I(source+0x160,8)
  if not movement.get('slotValid',True):I(component+0xc8,8);Q(0x4ad08e8,stop+0x300)
 for r,v in [(UC_ARM64_REG_X0,ag),(UC_ARM64_REG_W1,0 if movement is None else movement['searchRangeRaw']),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(r,v)
 u.emu_start(0x2d10124 if movement is None else 0x2d118d0,stop,count=2500)
 if movement is not None:return dict(skillId=skill_id,dxRaw=dx,dzRaw=dz,sourceYRaw=dy,targetExtentRaw=extent,targetActorType=target_type,**movement,status=u.reg_read(UC_ARM64_REG_W0),calls=movement_calls,sourceRefCountAfter=struct.unpack('<I',u.mem_read(source+8,4))[0],targetRefCountAfter=struct.unpack('<I',u.mem_read(target+8,4))[0])
 result=bool(u.reg_read(UC_ARM64_REG_W0));assert '0x2d10508'in calls and'0x2d1046c'not in calls,calls
 return dict(skillId=skill_id,dxRaw=dx,dzRaw=dz,sourceYRaw=dy,targetExtentRaw=extent,targetActorType=target_type,contextKind=1,needsApproach=result,sourceRefCountAfter=struct.unpack('<I',u.mem_read(source+8,4))[0],targetRefCountAfter=struct.unpack('<I',u.mem_read(target+8,4))[0])
if __name__=='__main__':
 import json
 p=json.load(open('public/reference/native-combat/minion-attack-actions.json'));r=next(r for r in p['sourceRows']if r['tableKey']=='d98d347e2b0c0ac5'and r['id']==10010)
 print(fixture(10010,bytes.fromhex(r['bytesHex']),1901,0,400))
