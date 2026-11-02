"""Selected hero skill-frame cache. Original ARM64; declared storage/controller endpoints."""
import struct,sys
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p

REGIONS=[('whole skill-frame storage',0x2c5faec,0x22c),('whole cache use',0x2c60fec,0x5ec),
 ('whole remove by skill slot',0x2c6166c,0x124),('whole expiry query',0x2c61854,0x7c),
 ('whole point/target replay preparation',0x2c618d0,0x214),('native Slot readiness',0x2faad1c,0x7c),
 ('GlobalInfo wrapper',0x29b79f0,0x14),('whole selected cache Duration enter',0x2b20808,0xa5c),
 ('whole selected cache Duration leave',0x2b212c0,0x44c),('whole protect timing initializer',0x2c5f690,0x28),('whole controller cache callback',0x35a6d84,0xb0),
 ('whole abort-denial query',0x3589b50,0x30),('whole component abort',0x3686a00,0x120),('whole active Slot abort',0x2faa734,0x1a8),
 ('Slot abort mask query',0x2fac28c,0x10),('mask query',0x22c3084,0x4c),('whole failed command producer',0x2c5f6b8,0x2d0),
 ('whole duplicate reference query',0x2c5fa78,0x74),('whole accuracy filter',0x2c62084,0x54),('whole same-slot filter',0x2c61edc,0x1a8),
 ('whole empty common-attack clear',0x2c61790,0xac),('whole accuracy reset',0x2c6183c,0x18),('whole buffered-command event constructor',0x2f97318,0x104)]

class CacheMachine:
 def __init__(self):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.calls=[];self.ready=True;self.accept=True
  self.cache=0x1000000;self.actor=0x1001000;self.comp=0x1002000;self.actorHandle=0x1003000
  self.root=0x1004000;self.frame=0x1005000;self.inputArray=0x1006000;self.paramArray=0x1007000
  self.event=0x1008000;self.template=0x1009000;self.action=0x100a000;self.actionHandle=0x100b000
  self.context=0x100c000;self.contextHandle=0x100d000;self.config=0x100e000;self.rowBase=0x100f000
  self.skillRows=0x1010000;self.slot6=0x1011000;self.stack=0x104f000;self.end=0x3001000
  self.put(self.cache,bytes(0x50000));self.put(0x3000000,bytes(0x2000))
  for _,a,n in REGIONS:self.put(a,data(a,n))
  self.stubLabels={};self.nextStub=0x3000000
  def endpoint(slot,label):
   a=self.nextStub;self.nextStub+=4;self.put(a,bytes.fromhex('c0035fd6'));self.q(slot,a);self.stubLabels[a]=label
  for slot in [0x4a4e9c8,0x4a4ea10,0x4a4ea48,0x4a4ea50]:endpoint(slot,'unchanged-optional-hook')
  for slot,label in [(0x4aac7a0,'array-clear'),(0x4a77c98,'array-clear'),(0x4aac820,'array-append'),(0x4a77d08,'array-append'),
   (0x4a77ca8,'array-erase'),(0x4aac7c0,'array-erase'),(0x4ac75d8,'empty-immediate-cache-flush'),
   (0x4ad03f0,'actor-lookup'),(0x4acff78,'context-lookup'),(0x4ac7528,'no-independent-move-replay'),
   (0x4b35b08,'skill-slot-lookup'),(0x4a58680,'assign-reference'),(0x4b5e980,'empty-buffered-command-observers'),(0x4ae9e38,'slot-description-for-notification'),(0x4b2a210,'controller-replay'),(0x4b2a260,'success-notification'),(0x4b2a270,'failure-notification')]:endpoint(slot,label)
  # Existing native aggregate helpers remain original; only opaque vector storage
  # allocation/reference bookkeeping is supplied by these bounded endpoints.
  for slot in [0x4ac7448,0x4ac74b8,0x4ac74d8,0x4ac7508,0x4ac7518,0x4ae9dc8,0x4aa8318,0x4ac7418,0x4b2a2a0,0x4b35b88,0x4ae9d68,0x4ae9e98,0x4a49ea0,0x4ac7438,0x4ac7428,0x4ac75a8,0x4ac7598,0x4ac74e8,0x4ac74f8]:self.q(slot,rel[slot])
  # Optional common-attack cache absent, no movement frame, no immediate list.
  self.q(self.cache+0x10,self.inputArray);self.q(self.cache+0x30,self.paramArray)
  self.w(self.cache+0xf8,-1);self.byte(self.cache+0xd4,1)
  for obj in [self.actor,self.comp,self.cache,self.context,self.slot6]:self.w(obj+0xc,7);self.w(obj+8,100)
  self.q(self.actor+0x170,self.comp);self.w(self.actor+0x178,7);self.q(self.actorHandle,self.actor);self.w(self.actorHandle+8,7)
  self.q(self.comp+0xa8,self.cache);self.w(self.comp+0xb0,7);self.q(self.comp+0x28,self.skillRows);self.w(self.comp+0x44,16)
  self.q(self.skillRows+0x90,self.slot6);self.w(self.skillRows+0x98,7);self.byte(self.slot6+0x28,1)
  self.q(0x49afff0,0x4b83a58);self.q(0x4b83a58,0x1012100);self.q(0x1012100,self.root);self.q(self.root+0x3a0,self.frame)
  self.q(self.root+0x358,0x1013000);self.q(0x49afff8,0x1014000);self.q(0x1014000,self.config)
  self.q(self.config,0x1015000);endpoint(0x1015010,'global-row-lookup')
  self.globalRows={1197:2,1198:5000}
  for i,(key,value)in enumerate(self.globalRows.items()):self.w(self.rowBase+i*8,key);self.w(self.rowBase+i*8+4,value)
  self.q(self.event+0x10,self.template);self.q(self.event+0x38,self.comp);self.w(self.event+0x40,7)
  self.q(self.actionHandle,self.action);self.w(self.actionHandle+8,7);self.w(self.action+0xc,7)
  self.q(self.contextHandle,self.context);self.w(self.contextHandle+8,7)
  self.put(0x2c470f0,bytes.fromhex('c0035fd6'))
  self.q(0x49b0070,0x1016000);self.q(0x4ad08e0,0x1016100)
  # Actual free-point replay prepare may resolve this handle, but with target0
  # it cannot enter the actor-target retargeting branch.
  self.slots={}
  for slot in [1,2,3]:
   obj=0x1017000+slot*0x1000;skill=obj+0x300;cfg=obj+0x600;self.slots[slot]=obj
   self.w(obj+0xc,7);self.w(obj+8,100);self.w(obj+0x10,slot);self.q(obj+0xe0,skill);self.w(obj+0xe8,7)
   self.w(skill+0xc,7);self.w(skill+8,100);self.q(skill+0x88,cfg);self.w(cfg,14200+slot*10);self.byte(cfg+0x2a7,1)
  self.controller=0x101c000;self.q(self.controller+0x10,self.actor);self.q(self.comp+0x10,self.actor)
  self.q(self.comp+0x90,self.slots[1]);self.w(self.comp+0x98,7)
  self.w(self.slots[1]+0xa8,1)
  self.q(self.slots[1]+0x168,0x101d000);self.q(self.slots[1]+0x300+0x28,self.action);self.w(self.slots[1]+0x300+0x30,7)
  self.u.hook_add(UC_HOOK_CODE,self.hook)
 def put(self,a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in self.pages:self.u.mem_map(pg,4096);self.pages.add(pg)
  self.u.mem_write(a,b)
 def q(self,a,v):self.put(a,struct.pack('<Q',v))
 def w(self,a,v):self.put(a,struct.pack('<I',v&0xffffffff))
 def byte(self,a,v):self.put(a,bytes([int(v)]))
 def rq(self,a):return struct.unpack('<Q',self.u.mem_read(a,8))[0]
 def rw(self,a):return struct.unpack('<I',self.u.mem_read(a,4))[0]
 def clock(self,ms,index=6):self.w(self.frame+0x80,ms);self.w(self.frame+0x5c,index)
 def hook(self,u,a,n,_):
  label=self.stubLabels.get(a)
  x=lambda i:u.reg_read(UC_ARM64_REG_X0+i);w=lambda i:u.reg_read(UC_ARM64_REG_W0+i)
  if label=='array-clear':self.w(x(0)+0x1c,0)
  elif label=='array-append':
   arr=x(0);count=self.rw(arr+0x1c);assert count<4;self.put(self.rq(arr)+count*24,bytes(u.mem_read(x(1),24)));self.w(arr+0x1c,count+1)
  elif label=='array-erase':
   arr=x(0);count=self.rw(arr+0x1c);index=w(1);assert index<count
   self.put(self.rq(arr)+index*24,bytes(u.mem_read(self.rq(arr)+(index+1)*24,(count-index-1)*24)));self.w(arr+0x1c,count-1)
  elif label=='actor-lookup':assert w(1)==0;u.reg_write(UC_ARM64_REG_X0,self.actorHandle)
  elif label=='assign-reference':self.put(x(0),bytes(u.mem_read(x(1),24))if x(1)else bytes(24))
  elif label=='empty-buffered-command-observers':self.calls.append(dict(kind=label))
  elif label=='slot-description-for-notification':u.reg_write(UC_ARM64_REG_W0,0)
  elif label=='context-lookup':u.reg_write(UC_ARM64_REG_X0,self.contextHandle)
  elif label=='global-row-lookup':
   key=w(1);assert key in self.globalRows;self.calls.append(dict(kind=label,key=key));u.reg_write(UC_ARM64_REG_X0,self.rowBase+list(self.globalRows).index(key)*8)
  elif label=='skill-slot-lookup':
   slot=w(1);obj=self.slots[slot];self.q(x(8),obj);self.w(x(8)+8,7);self.q(x(8)+16,0x7000000000000000);self.byte(obj+0x35,self.ready)
  elif label=='controller-replay':
   frame=self.rq(x(1));param=self.rq(x(2));self.calls.append(dict(kind=label,slot=self.rw(param+0x54),tag=self.rw(frame+0x34),frameIndex=self.rw(frame+0x10),fromCache=self.rw(param+0x50),queueSlots=self.inspect()['slots']));u.reg_write(UC_ARM64_REG_W0,int(self.accept))
  elif label in ['success-notification','failure-notification']:self.calls.append(dict(kind=label,slot=w(1)))
  elif a==0x2faad98:
   self.calls.append(dict(kind='admitted-ready-owner'))
   sp=u.reg_read(UC_ARM64_REG_SP);ret=self.rq(sp+0x20)
   for reg,off in [(UC_ARM64_REG_X30,0x20),(UC_ARM64_REG_X21,0x28),(UC_ARM64_REG_X20,0x30),(UC_ARM64_REG_X19,0x38)]:u.reg_write(reg,self.rq(sp+off))
   u.reg_write(UC_ARM64_REG_SP,sp+0x40);u.reg_write(UC_ARM64_REG_W0,1);u.reg_write(UC_ARM64_REG_PC,ret)
  elif a==0x2c470f0:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR)) # temporary slot-reference release
 def run(self,a,args):
  for i,v in enumerate(args):self.u.reg_write(UC_ARM64_REG_X0+i,v)
  self.u.reg_write(UC_ARM64_REG_SP,self.stack);self.u.reg_write(UC_ARM64_REG_LR,self.end)
  try:
   self.u.emu_start(a,self.end,count=30000)
   assert self.u.reg_read(UC_ARM64_REG_PC)==self.end,'Original function did not return within its instruction bound'
  except Exception as error:raise RuntimeError(dict(start=hex(a),pc=hex(self.u.reg_read(UC_ARM64_REG_PC)),calls=self.calls,after=self.inspect())) from error
 def enter(self,skillId,ms):
  self.clock(ms);self.put(self.template,bytes(0x80));self.w(self.template+0x4c,0);self.byte(self.template+0x60,1)
  self.w(self.event+0x34,350 if skillId==14210 else 300)
  if skillId==14210:self.byte(self.template+0x71,1);self.w(self.template+0x54,10);self.w(self.template+0x50,350)
  self.w(self.context+0xc8,1 if skillId==14210 else 2);self.run(0x2b20808,[self.event,self.actionHandle])
 def leave(self,ms):self.clock(ms);self.run(0x2b212c0,[self.event,self.actionHandle])
 def store(self,slot,tag,ms):
  self.clock(ms);obj=0x1020000+tag*0x100;frame=obj;param=obj+0x80;frameRef=obj+0x60;paramRef=obj+0xe0
  self.put(obj,bytes(0x100));self.w(frame+0xc,7);self.w(frame+8,100);self.byte(frame+0x18,129);self.byte(frame+0x20,slot);self.w(frame+0x34,tag)
  self.w(param+0xc,7);self.w(param+8,100);self.w(param+0x54,slot);self.q(frameRef,frame);self.w(frameRef+8,7);self.q(paramRef,param);self.w(paramRef+8,7)
  self.run(0x35a6d84,[self.controller,frameRef,paramRef])
 def use(self,ms,ready=True,accept=True):
  self.ready=ready;self.accept=accept;self.clock(ms);self.run(0x2c60fec,[self.cache,self.actorHandle,0,0,0,0,0])
 def inspect(self):
  count=self.rw(self.cache+0x4c);params=self.rq(self.cache+0x30);frames=self.rq(self.cache+0x10)
  return dict(enabled=bool(self.u.mem_read(self.cache+0xdc,1)[0]),enteredAt=self.rw(self.cache+0xd8),listStartsAt=self.rw(self.cache+0xf0),maxCacheNum=self.rw(self.cache+0x100),commonAttackIgnoredUntil=self.rw(self.cache+0xe8),
   slots=[self.rw(self.rq(params+i*24)+0x54)for i in range(count)],tags=[self.rw(self.rq(frames+i*24)+0x34)for i in range(count)])
