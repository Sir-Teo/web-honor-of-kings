#!/usr/bin/env python3
"""Ordinary native queued-stop append and CActionManager pre/post drains."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,dis,rel
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_MEM_INVALID
sha=lambda b:hashlib.sha256(b).hexdigest();base=ROOT/'tools/extraction/build_native_angela_r_natural_stop.py';s=base.read_text();node=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name=='Machine');source=ast.get_source_segment(s,node);exec(compile(source,str(base),'exec'),globals())
class QueueMachine(Machine):
 def __init__(self,previous=3749,active=True,enabled=True):
  super().__init__();self.phase='setup';self.M=self.A+0xb00;M=self.M;A=self.A;self.QUEUE=0x240000;self.SNAPSHOT=0x241000;self.MAP=0x242000
  self.put(self.QUEUE,bytes(0x4000));self.put(M+0x213,bytes([enabled]));self.w(M+12,7);self.w(A+0xa00+0x468,7)
  for vector,buf in [(M+0x170,self.QUEUE),(M+0x58,self.SNAPSHOT)]:self.q(vector,buf);self.w(vector+0x18,8);self.w(vector+0x1c,0)
  self.q(M+0x80,self.MAP);self.w(M+0x9c,int(active));self.w(self.MAP,14230);self.q(self.MAP+8,A);self.w(self.MAP+16,7)
  self.q(0x4ad03b0,rel[0x4ad03b0]);self.q(0x4a4e9c0,self.S);self.q(0x49b0390,self.A+0x9000);self.q(0x4b240a0,rel[0x4b240a0]);self.q(0x4b24090,self.S+28)
  # Preserve preallocated container storage on final clear. This allocator-policy
  # input has no effect on queue append, drain selection or Action arithmetic.
  self.q(0x4bfef00,rel[0x4bfef00]);self.w(rel[0x4bfef00],0xffffffff)
  self.w(A+0x148,previous);self.q(A+0x110,1);self.q(A+0x118,1);self.put(A+0x230,b'\1');self.put(A+0x232,b'\1');self.q(A+0x1e8,A+0xc000);self.q(A+0xc000,A+0xd000);self.q(A+0xd000+0x78,self.S+16)
  TRACK=A+0x1000;TP=A+0x2000;EV=A+0x3000;VT=A+0x4000;AT=A+0x5000;ROOTDEF=A+0x6000;ARRAY=A+0x7000;TRVT=A+0xe000
  self.q(A+0x190,ARRAY);self.w(A+0x1a8,1);self.w(A+0x1ac,1);self.q(ARRAY,TRACK);self.w(ARRAY+8,7);self.q(TRACK,TRVT);self.q(TRVT+0x10,self.S+24);self.w(TRACK+8,100);self.w(TRACK+12,7);self.q(TRACK+0x10,TP);self.put(TP+0x68,b'\1');self.put(TP+0x6c,b'\1');self.put(TRACK+0x79,b'\1');self.w(TRACK+0x74,37);self.q(TRACK+0x50,A);self.q(A+0x18,AT);self.q(AT+0x10,ROOTDEF);self.q(TRACK+0x1c,EV);self.w(TRACK+0x18,1);self.q(EV,VT);self.q(VT+0xb0,self.S+12);self.q(0x49b0378,A+0x8000);self.q(A+0x8000,A+0x9000)
 def fault(self,u,access,a,size,value,_):
  ok=super().fault(u,access,a,size,value,_)
  if not ok:print("INVALID",hex(a),"PC",hex(u.reg_read(UC_ARM64_REG_PC)),"LR",hex(u.reg_read(UC_ARM64_REG_X30)),flush=True)
  return ok
 def hook(self,u,pc,n,_):
  if not hasattr(self,'phase'):return super().hook(u,pc,n,_)
  if pc==0x3502c18:self.events.append(dict(kind='manager-enter',queueCount=self.word(self.M+0x18c)))
  if pc==0x3502c90:self.phase='pre-action-drain'
  if pc==0x3502d1c:self.phase='active-action-updates'
  if pc==0x3502dc4:self.phase='post-action-drain'
  if pc==0x3504510:self.events.append(dict(kind='original-queue-append-entry',phase=self.phase,queueCountBefore=self.word(self.M+0x18c)))
  if pc==0x350459c:self.events.append(dict(kind='original-queue-append-exit',phase=self.phase,queueCountAfter=self.word(self.M+0x18c),storedPointer=hex(struct.unpack('<Q',self.u.mem_read(self.QUEUE,8))[0]),storedGeneration=self.word(self.QUEUE+8),storedHandleHex=bytes(self.u.mem_read(self.QUEUE,24)).hex(),flag23aAtQueue=self.u.mem_read(self.A+0x23a,1)[0]))
  if pc==0x2d26e90:self.events.append(dict(kind='track-update-request',requestedLocalMs=u.reg_read(UC_ARM64_REG_W1),actionCurrent148=self.word(self.A+0x148),actionDelta108=self.word(self.A+0x108)))
  if pc==0x2d265f8:self.events.append(dict(kind='original-action-wrapper',phase=self.phase,incomingDelta=u.reg_read(UC_ARM64_REG_W1)))
  if pc in [0x2d26068,self.S+12]:
   before=len(self.events);super().hook(u,pc,n,_)
   if len(self.events)>before:self.events[-1]['phase']=self.phase
   return
  if pc==self.S+28:self.events.append(dict(kind='manager-removal-endpoint',phase=self.phase));return
  super().hook(u,pc,n,_)
 def manager(self,delta):
  self.phase='manager';self.run(0x3502c18,[self.M,delta]);return dict(events=self.events.copy(),queueCountAfter=self.word(self.M+0x18c),snapshotCount=self.word(self.M+0x74),flag23a=self.u.mem_read(self.A+0x23a,1)[0],current148=self.word(self.A+0x148),delta108=self.word(self.A+0x108))
def fixture(kind,previous=3749,delta=2,reason=0,enabled=True):
 m=QueueMachine(previous,kind=='natural-during-update',enabled)
 if kind!='natural-during-update':m.phase='external-before-manager';m.run(0x2d26068,[m.A,0,reason])
 pre=m.word(m.M+0x18c);result=m.manager(delta);return dict(kind=kind,previous=previous,inputDelta=delta,incomingReasonBeforeQueue=reason,managerEnabled=enabled,queueCountBeforeManager=pre,**result)
fixtures=[fixture('natural-during-update',previous,delta)for previous,delta in [(3749,1),(3749,2),(3750,0),(3750,1),(3300,500),(3696,66)]]+[fixture('prequeued',3300,66,r)for r in[0,1,2,16]]+[fixture('prequeued',3300,66,0,False)]
regions=[('Whole queue appender',0x3504510,0x98),('Whole manager update with pre/post drains',0x3502c18,0x1fc),('Whole vector append',0x26b6f34,0x210),('Whole vector element copy',0x2cec3d8,0x48),('Whole vector clear retaining capacity',0x26b6784,0x20),('Whole vector clear with allocation policy',0x26b6724,0x60),('Whole vector handle release loop',0x26b6c1c,0x90),('Whole Action wrapper and local-time handoff',0x2d265f8,0x1d8),('Whole Action local-time update',0x2d267d0,0x1c8),('Whole selected-track dispatcher',0x2d26e90,0x2ac),('Whole ActionStop empty-subscriber dispatcher',0x40e8138,0x118),('Whole ActionStop',0x2d26068,0x544)]
deps=[ROOT/'public/reference/native-combat'/n for n in ['angela-r-natural-stop.json','angela-r-cooldown-recovery.json','angela-r-charge-receiver.json','angela-r-recast-admission.json']]
proof=dict(schemaVersion=1,scope='Original queue append/storage plus whole CActionManager update, original Action wrapper/Update/Stop and selected stop-only track37 entry; host-only admitted ordinary profile.',generator=dict(path='tools/extraction/build_native_angela_r_queued_stop.py',sha256=sha(Path(__file__).read_bytes())),harnessDefinition=dict(path=str(base.relative_to(ROOT)),sha256=sha(base.read_bytes()),className='Machine',oldPublishingCodeExecuted=False),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],fixtures=fixtures,
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],pointerFixups={hex(k):hex(rel[k])for k in [0x4b23fd0,0x4b240a0,0x4a7e6f8,0x4a1eb90,0x4a7e608,0x4a7e5f8,0x4ad0380,0x4ad0390,0x4ad0370]},
 contract=dict(queue='3504510 copies a generation-valid Action handle into Manager+170 vector via26b6f34; count is Manager18c. It stores handle/generation, not the incoming stop reason.',preDrain='3502c18 enabled213 first drains existing170 queue. Every valid handle calls2d26068 forcedW1=1,reasonW2=0 at3502c90..9c, then clears queue.',active='Manager snapshots active map80/count9c into58/count74 and invokes originalActionWrapper2d265f8 for valid handles with Action231false. Wrapper passes effective accumulated local time into2d267d0.',postDrain='3502d7c..dd4 drains the same170 queue after active updates. A naturalStop appended during an ordinary Action update therefore reaches forced cleanup within THIS manager invocation, after the active snapshot traversal, rather than requiring the next manager pass.',reason='Drain always suppliesreason0. Priorreason1 suppression is carried by falseAction23a from firstStop, not by a stored reason field; forcedreason0 does not re-enablefalse23a.',track='Eligible track37 evententry occurs inside post-action forcedStop for natural>3750, and in pre-action drain for earlierqueuedeligibleStop. Eventbody remains a recorder; separate source/defaultCD proof owns the request identity.',boundaries='Equality3750 does not append or runtrack37. Manager213false performs neither actionupdates nor drains. This does not establish global Actor CD/ChangeUnit ordering versus CActionManager.'),
 emulation=dict(targetInvocations=0,queueAppendOrDrainSelectionStubs=0,actionComparisonOrStopFlagStubs=0,completeOriginalManagerUpdate=True,completeOriginalActionStop=True,
 adapters=['Preallocated capacity8 source handle vectors, original copy/refcount/clear; allocation-policy BSS threshold suppliedmax to retain host scratch capacity and avoid allocator/deallocator branches.','Prepared active map has one valid source record or no records; snapshot construction uses original append.','Action unit-rate1/1, alreadyinitialized230, Action232true and context78 nonmutating; debug predicatesfalse.','Whole Action track dispatcher executes selected stop-only37 as inactive during ordinary updates; original start/Tick/stop runs it in forcedStop. Event-entry recorder only; other roottracks absent.','ActionStop subscribers empty. Track release endpoint and final manager dictionary-removal endpoint are nonmutating recorders; no subsequent active-map lifetime/pass is claimed.']),
 limits=['Same invocation means the admitted CActionManager3502c18 pass, not an arbitrary render frame or universal global game loop order.', 'Event37/CDStart result, subscribers that enqueue/mutate during stop, looping/dependencies/held actions, alternate rates and active manager registrations are not generalized.', 'Final manager dictionary removal is a recorder; postStop active-map membership and later passes are outside this fixture. Queue storage/drain and sourcephase order execute unmodified.', 'No active native AngelaR cast, native hooks/writes/UI, emulator lifecycle or paired wallclock observation.'])
out=ROOT/'public/reference/native-combat/angela-r-queued-stop.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
