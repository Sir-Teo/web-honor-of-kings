"""Original normal-minion replacement wrapper/query/callback, prepared spatial list.

Spatial enumeration is a declared ordered producer. The complete native query
and candidate consumer run; no initialized category jump table is needed here.
"""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read

CODE=[(0x2d0da68,0xf0),(0x2d18b14,0x190),(0x36fbae8,0x3a4),(0x36f1a30,0x1c),
      (0x36f1450,0x5e0),(0x220a9e4,0xa0),(0x222c664,0x70),(0x3dd1484,8)]

def fixture(radius,candidates,current=None,attack_line=4,controller_kind=1,method='replacement'):
 assert method in ['replacement','admission'] and (method!='admission' or current is not None)
 u,W,Q,I=machine()
 agent,source,ctrl,vt,sourceHandle,manager,managerVt,regions,pointObj,pointVt,null,stack,callbackStack,stop,stubs,lookupHandle=[0x1d000000+i*4096 for i in range(16)]
 for a in [agent,source,ctrl,vt,sourceHandle,manager,managerVt,regions,pointObj,pointVt,null,stack,callbackStack,stop,stubs,lookupHandle]:W(a,bytes(4096))
 Q(agent+0x108,ctrl);Q(ctrl+0x10,source);I(ctrl+0x18,7);Q(ctrl,vt);I(ctrl+0xc,7);I(ctrl+0x1f0,attack_line)
 I(source+8,100);I(source+0xc,7);I(source+0x34,31);I(source+0x58,1);I(source+0x5c,1)
 Q(source+0x158,ctrl);I(source+0x160,7);Q(sourceHandle,source);I(sourceHandle+8,7)
 Q(source+0x250,pointObj);Q(pointObj,pointVt);W(source+0x300,struct.pack('<iiiBB2x',10000,0,-10000,0,0))
 Q(manager,managerVt);Q(manager+0x10,manager);Q(manager+0x118,regions);Q(regions,manager);Q(regions+0x100,manager)
 for cell in [0x49affe0,0x49b0448,0x49b0d90,0x49b03e0]:Q(cell,null+0x100)
 Q(null+0x100,null+0x400)
 Q(0x49afff0,null);Q(null,null+0x200);Q(null+0x200,null+0x300)
 Q(0x4ad0940,null+0x400)
 callbacks={};actors={};handles=[];queryCalls=[];consumerCalls=[];clears=[]
 def stub(name,cell):
  a=stubs+len(callbacks)*16;Q(cell,a);W(a,bytes.fromhex('c0035fd6'));callbacks[a]=name
 for name,cell in [('profile',0x4a4e9c8),('profile',0x4a4ea18),('profile-enter',0x4a4e9e8),('profile',0x4a4ea48),('clear',0x4b2a6e0),('region-init',0x4bda1d8),
  ('manager',0x4a43a88),('facade',0x4b3bdb0),('world-ref',managerVt),('region-query',0x4b2d5c0),
  ('query-reset',0x4ab6c48),('spatial-list',0x4ab6f18),('position',0x4b523f8),
  ('position',pointVt+0x90),('attackable',0x4b4fe40),('receiver',vt+0x200),
  ('controller-kind',vt+0xf8),('lookup',0x4bb7ac0),('singleton',0x4a40e70)]:stub(name,cell)
 Q(0x4b3ae60,0x36fbae8);Q(0x49f21c0,0x36f1a30);Q(0x49f21c8,0);Q(0x4b3ab60,0x36f1450);Q(0x4bb78b8,0x3dd1484)
 for a,n in CODE:W(a,read(a,n))
 W(0x22428ec,bytes.fromhex('c0035fd6'))
 for i,c in enumerate(candidates):
  base=0x1e000000+i*0x10000;actor=base;owner=base+0x1000;spatial=base+0x2000;handle=base+0x3000;targetCtrl=base+0x4000;row=base+0x5000;packed=base+0x6000
  for a in [actor,owner,spatial,handle,targetCtrl,row,packed]:W(a,bytes(4096))
  I(actor+8,100);I(actor+0xc,7);I(actor+0x34,c['id']);I(actor+0x58,c.get('actorType',0));I(actor+0x5c,c.get('camp',2))
  Q(actor+0x158,targetCtrl);I(actor+0x160,7);I(targetCtrl+0xc,7);Q(targetCtrl+0x658,row);Q(targetCtrl+0x6d8,row)
  W(row+0xcd,bytes([c.get('monsterType',1),c.get('soldierType',1)]));I(row+0x68,c.get('attackLine',0));W(targetCtrl+0x6f9,bytes([int(c.get('callActorVisible',True))]))
  Q(spatial+0x18,owner);I(spatial+0x20,7);I(owner+0xc,7);Q(owner+0x108,actor);I(owner+0x110,7);Q(handle,spatial)
  Q(actor+0x250,packed);W(actor+0x300,struct.pack('<iiiBB2x',10000+c.get('dx',0),c.get('y',0),-10000+c.get('dz',0),0,0))
  actors[actor]=c;actors[packed]=actor;handles.append(handle)
 if current:
  currentActor=lookupHandle+0x100;W(currentActor,bytes(0x100));I(currentActor+0xc,7);I(currentActor+0x58,current.get('actorType',0))
  actors[currentActor]=current
  if current.get('present',True):Q(lookupHandle,currentActor)
  I(lookupHandle+8,7 if current.get('valid',True)else 8)
 suspended=[]
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='profile-enter':c.reg_write(UC_ARM64_REG_W0,0)
  if name=='clear':clears.append('controller-clear')
  if name=='manager':c.reg_write(UC_ARM64_REG_X0,manager)
  if name=='facade':c.reg_write(UC_ARM64_REG_X0,managerVt)
  if name=='world-ref':c.reg_write(UC_ARM64_REG_X0,regions+0x100)
  if name=='singleton':c.reg_write(UC_ARM64_REG_X0,manager)
  if name=='lookup':c.reg_write(UC_ARM64_REG_X0,lookupHandle)
  if name=='position':
   obj=c.reg_read(UC_ARM64_REG_X0);actor=source if obj==pointObj else actors[obj];c.reg_write(UC_ARM64_REG_X0,actor+0x300)
  if name=='attackable':c.reg_write(UC_ARM64_REG_W0,int(actors[c.reg_read(UC_ARM64_REG_X0)].get('attackable',True)))
  if name=='receiver':
   actor=struct.unpack('<Q',u.mem_read(c.reg_read(UC_ARM64_REG_X1),8))[0];c.reg_write(UC_ARM64_REG_W0,int(actors[actor].get('receiver',True)))
  if name=='controller-kind':c.reg_write(UC_ARM64_REG_W0,controller_kind)
  if name=='spatial-list':
   sp=c.reg_read(UC_ARM64_REG_SP);args=[c.reg_read(UC_ARM64_REG_X0+i)for i in range(8)]
   tail=struct.unpack('<9Q',u.mem_read(sp,72))
   queryCalls.append(dict(radius=radius,primary=struct.unpack('<I',u.mem_read(tail[1],4))[0],secondary=struct.unpack('<I',u.mem_read(tail[2],4))[0]))
   suspended.append((u.context_save(),c.reg_read(UC_ARM64_REG_LR),args,tail));c.emu_stop()
  if a==0x22428ec:c.reg_write(UC_ARM64_REG_X0,c.reg_read(UC_ARM64_REG_X0)+0x300)
 u.hook_add(UC_HOOK_CODE,hook)
 pc=0x2d18b14 if method=='admission'else 0x2d0da68 if current is not None else 0x36fbae8
 for reg,value in [(UC_ARM64_REG_X0,agent if current is not None else manager),(UC_ARM64_REG_X1,current['id']if current is not None else sourceHandle),
  (UC_ARM64_REG_W2,radius),(UC_ARM64_REG_W3,1),(UC_ARM64_REG_W4,2),(UC_ARM64_REG_X8,stop+0x100),
  (UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(reg,value)
 try:
  u.emu_start(pc,stop,count=10000)
  assert suspended or u.reg_read(UC_ARM64_REG_PC)==stop
  if suspended:
   context,resume,args,tail=suspended.pop()
   assert not suspended
   for candidate,handle in zip(candidates,handles):
    # Original spatial worker supplies source, two categories, three distance
    # cells and three result handles to the original callback thunk.
    callbackArgs=[args[3],handle,tail[0],queryCalls[0]['primary'],queryCalls[0]['secondary'],tail[3],tail[4],tail[5]]
    for reg,value in [(UC_ARM64_REG_X0+i,v)for i,v in enumerate(callbackArgs)]+[(UC_ARM64_REG_SP,callbackStack+0x800),(UC_ARM64_REG_LR,stop)]:u.reg_write(reg,value)
    W(callbackStack+0x800,struct.pack('<3Q',*tail[6:9]));u.emu_start(args[4],stop,count=2500)
    assert u.reg_read(UC_ARM64_REG_PC)==stop
    selected=[]
    for addr in tail[6:9]:
     actor=struct.unpack('<Q',u.mem_read(addr,8))[0];selected.append(struct.unpack('<I',u.mem_read(actor+0x34,4))[0]if actor else 0)
    consumerCalls.append(dict(candidate=candidate['id'],selected=selected))
   u.context_restore(context);u.emu_start(resume,stop,count=10000)
   assert u.reg_read(UC_ARM64_REG_PC)==stop
  assert not suspended
 except Exception as e:raise RuntimeError(f'native target pc={u.reg_read(UC_ARM64_REG_PC):x}')from e
 if current is not None:selected=u.reg_read(UC_ARM64_REG_W0)
 else:
  actor=struct.unpack('<Q',u.mem_read(stop+0x100,8))[0];selected=struct.unpack('<I',u.mem_read(actor+0x34,4))[0]if actor else 0
 return dict(method=method,radius=radius,candidates=candidates,current=current,attackLine=attack_line,controllerKind=controller_kind,selected=selected,queryCalls=queryCalls,trace=consumerCalls,clears=clears)

if __name__=='__main__':
 import json
 for current in [None,dict(id=99,actorType=0),dict(id=99,actorType=1),dict(id=99,actorType=2)]:
  print(json.dumps(fixture(7000,[dict(id=10,dx=1),dict(id=11,dx=6000,actorType=1),dict(id=12,dx=2000,actorType=2)],current)))
