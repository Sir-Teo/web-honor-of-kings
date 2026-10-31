#!/usr/bin/env python3
"""Strict natural Action boundary and bounded Angela R stop-only track entry."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_INVALID
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
class Machine:
 def __init__(self):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.events=[];self.A=0x200000;self.S=0x100000;self.END=0x100100;self.ST=0x300000
  self.put(self.A,bytes(0x10000));self.put(self.S,bytes.fromhex('c0035fd6')*80);self.put(self.ST,bytes(0x3000));self.w(self.A+8,100);self.w(self.A+12,7);self.w(self.A+0x120,3750);self.put(self.A+0x23a,b'\1')
  for slot,target in [(0x4a4e9e8,self.S),(0x4a4e9c8,self.S),(0x4ad03b0,self.S+4),(0x4b240a0,self.S+8)]:self.q(slot,target)
  self.q(0x49afff0,self.A+0x800);self.q(self.A+0x800,self.A+0x900);self.q(self.A+0x900,self.A+0xa00);self.q(self.A+0xa00+0x460,self.A+0xb00)
  self.u.hook_add(UC_HOOK_MEM_INVALID,self.fault);self.u.hook_add(UC_HOOK_CODE,self.hook)
 def put(self,a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in self.pages:
    self.u.mem_map(p,4096);self.pages.add(p)
    try:self.u.mem_write(p,data(p,4096))
    except StopIteration:pass
    for k,v in rel.items():
     if k&~4095==p:self.u.mem_write(k,struct.pack('<Q',v))
  self.u.mem_write(a,b)
 def w(self,a,v):self.put(a,struct.pack('<I',v&0xffffffff))
 def q(self,a,v):self.put(a,struct.pack('<Q',v))
 def word(self,a):return struct.unpack('<I',self.u.mem_read(a,4))[0]
 def fault(self,u,access,a,size,value,_):
  page=a&~4095
  if page in self.pages:return False
  try:b=data(page,4096)
  except StopIteration:return False
  self.put(page,b)
  for k,v in rel.items():
   if k&~4095==page:self.q(k,v)
  for k,v in [(0x4a4e9e8,self.S),(0x4a4e9c8,self.S),(0x4ad03b0,self.S+4),(0x4b240a0,self.S+8)]:
   if k&~4095==page:self.q(k,v)
  return True
 def hook(self,u,pc,n,_):
  if pc==self.S:u.reg_write(UC_ARM64_REG_W0,0)
  if pc==self.S+4:self.events.append(dict(kind='track-update-request',requestedLocalMs=u.reg_read(UC_ARM64_REG_W1),actionCurrent148=self.word(self.A+0x148),actionDelta108=self.word(self.A+0x108)))
  if pc==0x2d26068:self.events.append(dict(kind='ActionStop-entry',forcedW1=u.reg_read(UC_ARM64_REG_W1),reasonW2=u.reg_read(UC_ARM64_REG_W2)))
  if pc==self.S+8:self.events.append(dict(kind='queued-stop-endpoint',flag231=self.u.mem_read(self.A+0x231,1)[0],flag237=self.u.mem_read(self.A+0x237,1)[0],flag23a=self.u.mem_read(self.A+0x23a,1)[0]))
  if pc==self.S+12:self.events.append(dict(kind='track37-event-entry',actionCurrent148=self.word(self.A+0x148),actionDelta108=self.word(self.A+0x108)))
 def run(self,entry,args,end=None):
  self.u.reg_write(UC_ARM64_REG_SP,self.ST+0x2f00);self.u.reg_write(UC_ARM64_REG_X30,self.END)
  for j,v in enumerate(args):self.u.reg_write(UC_ARM64_REG_X0+j,v)
  self.u.emu_start(entry,end or self.END,count=100000);assert self.u.reg_read(UC_ARM64_REG_PC)==(end or self.END)
 def snapshot(self):return dict(current148=self.word(self.A+0x148),delta108=self.word(self.A+0x108),flag23a=self.u.mem_read(self.A+0x23a,1)[0],events=self.events.copy())
def natural(times,previous=0):
 m=Machine();m.w(m.A+0x148,previous);out=[]
 for now in times:m.events.clear();m.run(0x2d267d0,[m.A,now]);out.append(dict(inputLocalMs=now,**m.snapshot()))
 return dict(previous=previous,passes=out)
def stop(reason,flag23a=True,current=3750,enabled=True):
 m=Machine();A=m.A;TRACK=A+0x1000;TP=A+0x2000;EV=A+0x3000;VT=A+0x4000;AT=A+0x5000;ROOTDEF=A+0x6000;ARRAY=A+0x7000
 m.w(A+0x148,current);m.w(A+0x108,66);m.put(A+0x23a,bytes([flag23a]));m.q(A+0x190,ARRAY);m.w(A+0x1ac,1);m.q(ARRAY,TRACK);m.q(TRACK+0x10,TP);m.put(TP+0x68,b'\1');m.put(TP+0x6c,b'\1');m.put(TRACK+0x79,bytes([enabled]));m.w(TRACK+0x74,37);m.q(TRACK+0x50,A);m.q(A+0x18,AT);m.q(AT+0x10,ROOTDEF);m.q(TRACK+0x1c,EV);m.w(TRACK+0x18,1);m.q(EV,VT);m.q(VT+0xb0,m.S+12);m.q(0x49b0378,A+0x8000);m.q(A+0x8000,A+0x9000)
 m.run(0x2d26068,[A,1,reason],0x2d263cc)
 return dict(reasonW2=reason,initialFlag23a=flag23a,currentBefore=current,trackEnabled=enabled,**m.snapshot(),trackCurrent68=m.word(TRACK+0x68),trackPrevious6c=m.word(TRACK+0x6c),trackStarts70=m.word(TRACK+0x70),trackActive=bool(m.u.mem_read(TRACK+0x7b,1)[0]))
naturalFixtures=[natural([n])for n in [0,3300,3749,3750,3751,3762,5000]]+[natural([3749,3750,3751]),natural([3750,3751],3749)]
stopFixtures=[stop(reason,flag,current,enabled)for reason in [0,1,2,16]for flag in [False,True]for current in [100,3750]for enabled in [False,True]]
regions=[('Whole ActionUpdate normal return',0x2d267d0,0x1c8),('ActionStop first-stage and stop-track traversal',0x2d26068,0x364),('Whole track start',0x2d1ffe0,0x168),('Whole one-event Tick runner',0x2d1f36c,0x3c4),('Whole track stop',0x2d20180,0x140),('Action reset flag writes',0x2d28908,0x50),('Queued-stop appender',0x3504510,0x90)]
deps=[ROOT/'public/reference/native-combat'/n for n in ['angela-r-cooldown-recovery.json','angela-r-charge-receiver.json','angela-r-recast-admission.json','hero-cooldown-trigger-phases.json','arthur-u1-cd-trigger.json']]
source=json.loads(deps[3].read_bytes())['angelaRExcluded']
proof=dict(schemaVersion=1,scope='Original whole ActionUpdate natural comparison and ordinary queuedStop firststage; original forced Stop reason/23a gate and selected stop-only track37 traversal with event-entry recorder.',generator=dict(path='tools/extraction/build_native_angela_r_natural_stop.py',sha256=sha(Path(__file__).read_bytes())),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],sourceRoot=source,naturalFixtures=naturalFixtures,stopFixtures=stopFixtures,
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],pointerFixups={hex(k):hex(rel[k])for k in [0x4ad0370,0x4ad03b0,0x4b240a0,0x4acfe40,0x4acfdd0,0x4acfe50]},
 contract=dict(threshold='2d2685c compares duration120 with requestedlocalnow; B.GE at2d26860 selects ordinary update for duration>=now. Natural stop branch requires strictlynow>duration. At3750 root updates normally; firstgreater suppliedlocaltime requestsstop.',clamp='On greater time, Action148=3750 and108=3750−previous, then track update is requested at3750 before any natural Stop request. Equality also updates at3750 without naturalStop.',naturalReason='Ordinary nonloop/noStopdelegate/noDependency ActionUpdate2692c..38 callsActionStop withforcedW1=0,reasonW2=0.',queue='Original active ordinaryStop marks231/237 and calls queuedStop endpoint3504510, returning without stop-track traversal. This proof records the queue endpoint; drain timing and same-stackCD are NOT inferred.',flag='ActionStop preserves false23a and preservestrue23a for every incomingreason except1, which clearsit. Forced cleanup uses suppliedreasonW2 unchanged; fixtures execute entry producer before trackloop ratherthan overwritingreason atfragment.',track='Eligibleflags9/template68 stop-onlytrack37 runs only when track79enabled and Action23atrue in selected template69/6afalse profile. It resets trackclock, temporarily sets Action108=duration3750, Tick-runs at3750, stops track, then restores originalAction10866.',event='Track37evententry is a recorder. Existing source/defaultCD proof identifies it as SkillCDTrigger target0,useSlotTypetrue,slot3,defaultrequestW1..W5zero. This addendum does not execute its CDStart or queue drain.',ordering='Actor CDfirst→ChangeUnit order remains separate. ChangeUnit3300 recovery and Action root3750 naturalStop request are distinct clocks; this proof does not interleave globalActor/ActionManager phases.'),
 emulation=dict(targetInvocations=0,nativeComparisonAndFlagArithmeticStubs=0,wholeActionUpdate=True,stopFragmentBeginsAtOriginalActionStopEntry=True,adapters=['Original track-update call in ActionUpdate records request without executing unrelated root tracks.','Queue3504510 boundary records typed append request; complete manager queue drain is not executed.','Stoptrack37 uses actual original TrackStart/Tick/Stop and native flag gates; evententry records only.','Profiling, owner handle storage and unrelated templates/actor actions are prepared inputs.']),
 limits=['No claim that naturalStop request executes CDtrack37 in the same stack or same outer frame; queued drain remains open.', 'No stopDelegate104, dependency128, looping23b, held144, external callbacks, unrelated tracks or subscriber mutation is modeled.', 'The forced Stop fixture stops after selected track traversal before complete Action destruction/notifications; suppliedreason is preserved at real entry.', 'No active native AngelaR cast, slot binding, wallclock3750 equivalence or root/ChangeUnit global scheduling observation.'])
out=ROOT/'public/reference/native-combat/angela-r-natural-stop.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),naturalCases=len(naturalFixtures),stopCases=len(stopFixtures))))
