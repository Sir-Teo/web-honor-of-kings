#!/usr/bin/env python3
"""Original Slot Init listener registration through synchronous property dispatch."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_INVALID
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest();enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
class Harness:
 def __init__(self):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.events=[];self.slots={};self.stage='setup';self.P18=0x200000;self.P19=0x201000;self.ACTOR=0x202000;self.VALUES=0x204000;self.WRAPPER=0x205000;self.VT=0x206000;self.TYPE=0x207000;self.TYPEVT=0x208000;self.S=0x100000;self.STACK=0x700000;self.STOP=0x100100
  self.put(self.S,bytes.fromhex('c0035fd6')*80);self.put(self.STACK,bytes(0x4000));self.q(self.ACTOR+0x188,self.VALUES);self.q(self.WRAPPER+0x10,self.ACTOR)
  self.q(self.VALUES+0x468,self.P18);self.q(self.VALUES+0x498,self.P19);self.q(self.VT+0x18,self.S+4);self.q(self.TYPE,self.TYPEVT);self.q(self.TYPEVT+0xb8,self.S+12)
  for p,key,buf in [(self.P18,18,0x210000),(self.P19,19,0x220000)]:
   self.put(p,bytes(0x200));self.w(p+0x84,key);self.w(p+0x104,0x40000000|(16<<15));self.q(p+0x108,buf);self.put(buf,bytes(16*0x6c));self.w(p+0x54,enc(100))
  self.q(0x4a4e9e8,self.S);self.q(0x4a4e9c8,self.S);self.q(0x4bfc4d0,self.S+8)
  self.u.hook_add(UC_HOOK_MEM_INVALID,self.fault);self.u.hook_add(UC_HOOK_CODE,self.hook)
 def put(self,a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in self.pages:self.u.mem_map(p,4096);self.pages.add(p)
  self.u.mem_write(a,b)
 def w(self,a,v):self.put(a,struct.pack('<I',v&0xffffffff))
 def q(self,a,v):self.put(a,struct.pack('<Q',v))
 def word(self,a):return struct.unpack('<I',self.u.mem_read(a,4))[0]
 def ptr(self,a):return struct.unpack('<Q',self.u.mem_read(a,8))[0]
 def decode(self,a):n=self.word(a);v=((n>>13)|(n<<19))&0xffffffff;return v-2**32 if v>=2**31 else v
 def fault(self,uc,access,a,size,value,_):
  page=a&~4095
  if page in self.pages:return False
  try:raw=data(page,4096)
  except StopIteration:return False
  self.put(page,raw)
  for slot,target in rel.items():
   if slot&~4095==page:self.q(slot,target)
  # Keep explicitly prepared endpoint/RTTI cells when their native page loads.
  for slot,target in [(0x4a4e9e8,self.S),(0x4a4e9c8,self.S),(0x4bfc4d0,self.S+8)]:
   if slot&~4095==page:self.q(slot,target)
  return True
 def hook(self,uc,pc,size,_):
  def ret(v=None):
   if v is not None:uc.reg_write(UC_ARM64_REG_X0,v)
   uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
  if pc in [self.S,0x1f6be8c]:ret(0);return
  if pc in [self.S+4,self.S+8]:ret(self.TYPE);return
  if pc==self.S+12:ret(1);return
  if pc==0x2c48988:
   cd=uc.reg_read(UC_ARM64_REG_X0);idx=next(i for i,s in self.slots.items()if s+0x800==cd)
   self.events.append(dict(kind='cache-refresh-entry',stage=self.stage,slotIndex=idx,notify=uc.reg_read(UC_ARM64_REG_W1),override=uc.reg_read(UC_ARM64_REG_W2),property19Extra54=self.decode(self.P19+0x54),property18Extra54=self.decode(self.P18+0x54)));ret();return
  if pc==0x2fa842c:
   slot=uc.reg_read(UC_ARM64_REG_X0);self.events.append(dict(kind='original-property-callback',stage=self.stage,slotIndex=self.word(slot+0xa8),propertyId=uc.reg_read(UC_ARM64_REG_W1)))
  if pc in [0x2c2cb6c,0x2c2cb58]:self.events.append(dict(kind='property-stored',stage=self.stage,propertyId=self.word(uc.reg_read(UC_ARM64_REG_X19)+0x84)))
 def execute(self,entry,args=(),end=None):
  u=self.u;u.reg_write(UC_ARM64_REG_SP,self.STACK+0x3000);u.reg_write(UC_ARM64_REG_X30,self.STOP)
  for j,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+j,v)
  u.emu_start(entry,end or self.STOP,count=200000)
  assert u.reg_read(UC_ARM64_REG_PC)==(end or self.STOP),(hex(entry),hex(u.reg_read(UC_ARM64_REG_PC)))
 def register(self,index):
  slot=self.slots.setdefault(index,0x300000+index*0x1000)
  if not self.word_if_mapped(slot+0xc):
   self.put(slot,bytes(0x1000));self.q(slot,self.VT);self.w(slot+8,100);self.w(slot+0xc,7);self.w(slot+0xa8,index);self.q(slot+0xb0,self.ACTOR);self.q(slot+0xf8,slot+0x800)
  self.stage='registration';self.u.reg_write(UC_ARM64_REG_X19,slot);self.execute(0x2fa74fc,end=0x2fa75a0)
  return self.listeners()
 def word_if_mapped(self,a):return self.word(a)if a&~4095 in self.pages else 0
 def listeners(self):
  out={}
  for p,key in [(self.P18,18),(self.P19,19)]:
   count=self.word(p+0x104)&0x7fff;buf=self.ptr(p+0x108);records=[]
   for j in range(count):
    ptr=buf+j*0x6c;owner=self.ptr(ptr+0x20);records.append(dict(slotIndex=self.word(owner+0xa8),ownerPointer=hex(owner),memberRva=hex(self.ptr(ptr+0x50)),memberAdjustment=self.ptr(ptr+0x58),ownerGeneration=self.word(ptr+0x60),constructed=bool(self.u.mem_read(ptr+0x68,1)[0]),invokeRva=hex(rel[0x49036a8])))
   out[str(key)]=records
  return out
 def change(self,key,delta,notify=True,disabled=False):
  self.events.clear();self.stage='equipment-property-add';p=self.P18 if key==18 else self.P19;self.put(p+0x140,bytes([disabled]));before=self.decode(p+0x54);self.execute(0x2fa5e0c,[self.WRAPPER,key,delta,int(notify)]);self.put(p+0x140,b'\0')
  return dict(propertyId=key,deltaRaw=delta,notify=notify,disabled=disabled,beforeExtra54=before,afterExtra54=self.decode(p+0x54),events=self.events.copy(),returned=True)
 def unregister(self,index):
  self.events.clear();self.stage='unregistration';self.u.reg_write(UC_ARM64_REG_X19,self.slots[index]);self.execute(0x2fa7814,end=0x2fa78c4);return self.listeners()
h=Harness();registrations=[]
for i in [0,1,2,3,6]:registrations.append(dict(slotIndex=i,after=h.register(i)))
duplicate=dict(slotIndex=2,after=h.register(2));changes=[h.change(key,d,n,disabled)for key,d,n,disabled in [(19,500,True,False),(18,100,True,False),(19,-500,True,False),(19,0,True,False),(19,100,False,False),(19,100,True,True)]]
unregistration=dict(slotIndex=6,after=h.unregister(6));afterRemoval=h.change(19,1);again=dict(slotIndex=6,after=h.unregister(6))
regions=[('Whole SkillSlot initializer',0x2fa68b4,0xd20),('Initializer listener registration tail',0x2fa74fc,0xa4),('Whole SkillSlot Reset',0x2fa7704,0x1f0),('Reset listener removal tail',0x2fa7814,0xb0),('Whole property callback',0x2fa842c,0x2c),('Member callback thunk',0x2fa8458,0xc),('Whole ordinary property add wrapper',0x2fa5e0c,0x68),('Whole extra54 increment',0x2c2fa98,0xec),('Whole extra54 setter and synchronous callbacks',0x2c2ca24,0x220),('Whole listener find',0x431d228,0xa4),('Whole listener append',0x431c2d0,0x1b0),('Whole member-listener constructor',0x3addba4,0x13c),('Whole member-listener invocation',0x3addd40,0x1c),('Listener invoke thunk',0x3addd5c,0xc),('Whole listener identity comparison',0x4308e54,0x8c),('Whole listener removal fast path',0x431c018,0x94),('Equipment property19 application',0x4125abc,0x5c),('Factory calls Init then component slot installation',0x2f825e8,0x58),('Whole SkillComponent slot handle installer',0x36854fc,0x144)]
deps=[ROOT/'public/reference/native-combat'/n for n in ['skill-cd-cache.json','basic-attack-cooldown.json','initial-movement-speed.json']]
proof=dict(schemaVersion=1,scope='Original SkillSlot Init registration and dedup, live native delegate objects, synchronous equipment-property listener dispatch to separately proved cache entry, and Reset removal; host-only prepared ordinary listeners.',generator=dict(path='tools/extraction/build_native_skill_cd_property_listeners.py',sha256=sha(Path(__file__).read_bytes())),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],pointerFixups={hex(k):hex(rel[k])for k in [0x4ae9a28,0x49eefa0,0x4ae9ae8,0x4ac62a0,0x4bee898,0x4bee7f8,0x4bee7b8,0x4a1edf0,0x4a2c6b0,0x49036a8,0x4b88b80,0x4ae99c0,0x4ac4c68,0x4ac4a68,0x4b359b8]},memberPair=dict(pairRva='0x49eefa0',memberRva=hex(rel[0x49eefa0]),adjustment=0),
 registrations=registrations,duplicateRegistration=duplicate,changes=changes,unregistration=unregistration,changeAfterRemoval=afterRemoval,duplicateRemoval=again,
 contract=dict(registered='Normal SkillSlot Init2fa68b4 stores supplied slotIndex at+a8 and reaches unfiltered tail2fa74fc. It registers this Slot/member2fa8458 into property19 and property18, regardless of slotIndex. Hero1/2/3 therefore each register both; utility6 demonstrates absence of a hero-only gate.',propertyCarrier='ActorRoot+188 ValueComponent, property pointer at+108+propertyId*30. Property19 pointer+498 and18+468; each post-change listener list lives at propertyObject+104.',dedup='Find compares owner plus member pair; repeated Init registration does not append duplicate owner/member records. Reset2fa7704 removes same pair from both lists.',equipment='4125abc..5b14 passes property19 and notify1 through4ae99c0/2fa5e0c/2c2fa98 into2c2ca24. The setter stores encoded extra54 before directly invoking each registered virtual10 in the same stack, before returning.',filter='Member thunk2fa8458 resolves2fa842c. Property18 returns early for every slotIndex!=0. Property19 calls2c48988 with notify1 and override0 for every registered Slot.',separate='This proof stops at original cache refresh entry with a recorder. Existing skill-cd-cache proof owns actualGetCD/cache44/notification502 outcomes; no cache arithmetic or result is supplied here.'),
 emulation=dict(targetInvocations=0,registrationResultStubs=0,listenerIdentityOrInvokeStubs=0,propertyCallbackBodyStubs=0,cacheRefreshEntryRecorder=True,oldInitializerPublishingCodeExecuted=False,
 adapters=['Prepared Slot/Actor/ValueComponent carriers and property objects; native growable lists use explicit dynamic capacity16 buffers, so original append fast path needs no allocator.','Member delegate constructor and find/append/invoke/remove execute original instructions. Profiling hooks are neutral, and reflection-only helpers return compatible class metadata to bind generation7.','Cache2c48988 is a terminal recorder only; no cache computation/result or CD field mutation occurs in this scoped proof.']),
 limits=['Only the Init registration tail and Reset removal tail are executed, not their entire initialization/destruction or factory logic. Complete Init and factory/installer source ranges provide the caller/identity join.', 'Actual active hero slot inventory and initialization order are not observed; each successful normal Init registers that concrete instance.', 'Nonmutating listeners and unchanged registration/owner lifetimes are admitted. Removal during dispatch, inheritance, overrides and native equipment transaction selection remain separate.', 'No live native calls, inputs, hooks or memory writes.'])
out=ROOT/'public/reference/native-combat/skill-cd-property-listeners.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),registeredSlots=list(h.slots))))
