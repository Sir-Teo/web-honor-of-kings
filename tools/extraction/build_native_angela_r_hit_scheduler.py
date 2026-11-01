#!/usr/bin/env python3
"""R tracks28/29 original cadence, target histories and unrestricted candidate route."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_INVALID
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest();base=ROOT/'tools/extraction/build_native_angela_r_natural_stop.py';s=base.read_text();node=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name=='Machine');exec(compile(ast.get_source_segment(s,node),str(base),'exec'),globals())
REL_PAGES={}
for k,v in rel.items():REL_PAGES.setdefault(k&~4095,[]).append((k,v))
class HitMachine(Machine):
 def put(self,a,b):
  for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if page not in self.pages:
    self.u.mem_map(page,4096);self.pages.add(page)
    try:self.u.mem_write(page,data(page,4096))
    except StopIteration:pass
    for k,v in REL_PAGES.get(page,[]):self.u.mem_write(k,struct.pack('<Q',v))
  self.u.mem_write(a,b)

 def __init__(self):
  super().__init__();self.C=self.A+0x1000;self.T=self.A+0x2000;self.ACTOR=self.A+0x3000;self.CTX=self.A+0x4000;self.ACT=self.A+0x5000;self.TARGET=self.A+0x6000;self.H=self.A+0x7000
  self.q(self.C+0x250,self.ACTOR);self.w(self.C+0x258,7);self.w(self.ACTOR+12,7);self.q(self.C+0xc8,self.T);self.w(self.C+0x324,250);self.w(self.C+0x32c,30);self.put(self.C+0x337,b'\1');self.q(self.CTX,self.ACT);self.q(self.ACT+0x1d0,self.A+0x8000);self.q(0x49b0c30,self.A+0x8000);self.q(self.H,self.TARGET);self.w(self.TARGET+0x34,123)
  self.w(self.T+0x140,250);self.w(self.T+0x148,30)
  for o in [0x180,0x19c,0x1a0]:self.w(self.T+o,-1)
  self.q(0x4ae51b8,self.S+24);self.q(0x4ad0058,self.S);self.q(0x4ac53c8,rel[0x4ac53c8])
 def hook(self,u,pc,n,_):
  if pc==self.S+24:self.events.append(dict(kind='worker',relative=self.word(self.C+0x314)));return
  if pc==self.S+28:self.events.append(dict(kind='candidate',actorId=self.word(struct.unpack('<Q',u.mem_read(u.reg_read(UC_ARM64_REG_X2),8))[0]+0x34)));return
  super().hook(u,pc,n,_)
def cadence(times,ineligible=()):
 m=HitMachine();out=[]
 for now in times:
  b=len(m.events);m.put(m.C+0xc4,bytes([now in ineligible]));m.run(0x2f48dac,[m.C,m.CTX,now]);out.append(dict(relativeMs=now,workerCalls=len(m.events)-b,previous=m.word(m.C+0x310),accumulator=m.word(m.C+0x318)))
 return dict(times=times,ineligible=list(ineligible),results=out)
def target(now,last=None,count=0,limit=-1,allStop=False):
 m=HitMachine();m.w(m.C+0x314,now);m.w(m.T+0x19c,limit);m.put(m.C+0x336,bytes([allStop]));
 for off,value,present in [(0x1f0,last,last is not None),(0x1d0,count,True)]:
  buf=m.A+0x9000+off;m.q(m.C+off,buf);m.w(m.C+off+0x1c,int(present));m.w(buf,123);m.w(buf+4,value or 0)
 m.run(0x2f4cdec,[m.C,m.H]);interval=bool(m.u.reg_read(UC_ARM64_REG_W0));m.run(0x2f4ce60,[m.C,m.H]);return dict(now=now,last=last,count=count,limit=limit,totalStopped=allStop,intervalRejected=interval,countRejected=bool(m.u.reg_read(UC_ARM64_REG_W0)))
def candidates(count,budget):
 m=HitMachine();C=m.C;m.w(m.T+0x180,budget);m.w(C+0x1ac,count);buf=0x240000;m.put(buf,bytes(24*max(1,count)));m.q(C+0x190,buf)
 for i in range(count):actor=0x250000+0x100*i;m.w(actor+0x34,i+1);m.q(buf+24*i,actor)
 m.q(0x4ae51a8,rel[0x4ae51a8]);m.q(0x4ae51c8,rel[0x4ae51c8]);m.q(0x4a7edf8,m.S);m.q(0x4ae5228,m.S+28)
 m.u.reg_write(UC_ARM64_REG_SP,m.ST+0x2f00);m.u.reg_write(UC_ARM64_REG_X19,C);m.u.reg_write(UC_ARM64_REG_X20,m.CTX);m.u.reg_write(UC_ARM64_REG_W21,0);m.u.reg_write(UC_ARM64_REG_X26,C+0x190);m.u.reg_write(UC_ARM64_REG_X28,C+0xd0);m.u.reg_write(UC_ARM64_REG_X29,C+0xc8)
 # Actual worker tail; ends before unrelated post-dispatch callbacks.
 end=0x2f50660
 if budget>0 and budget<count:end=0x2f507a8
 m.u.emu_start(0x2f50530,end,count=100000);assert m.u.reg_read(UC_ARM64_REG_PC)==end
 return dict(candidateCount=count,budget=budget,route='positive-smaller-budget'if end!=0x2f50660 else 'all-candidates',dispatches=m.events)
def total(cap,before):
 m=HitMachine();m.w(m.T+0x1a0,cap);m.w(m.C+0x330,before);m.u.reg_write(UC_ARM64_REG_X19,m.C);m.u.reg_write(UC_ARM64_REG_SP,m.ST+0x2f00);m.u.emu_start(0x2f51aa0,0x2f51828,count=1000);return dict(cap=cap,before=before,after=m.word(m.C+0x330),stopped=bool(m.u.mem_read(m.C+0x336,1)[0]))
def defaults():
 m=Machine();T=m.A+0x1000;zero=m.A+0x2000;m.q(0x49b0068,zero);m.q(zero,zero+0x100)
 def hook(u,pc,n,_):
  if pc==0x1f6be8c:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_X30))
 m.u.hook_add(UC_HOOK_CODE,hook);m.run(0x3512ac8,[T]);return {hex(o):struct.unpack('<i',m.u.mem_read(T+o,4))[0]for o in [0x140,0x144,0x148,0x14c,0x180,0x19c,0x1a0]}
D=defaults();assert D=={'0x140':66,'0x144':0,'0x148':30,'0x14c':0,'0x180':-1,'0x19c':-1,'0x1a0':-1}
fs=[cadence(x)for x in [[0,249,250,251,500],[33,250,283],[0,1000,1000,1000,1000,1000],[3000,3000],[66,132,198,264,330,396,462,528]]]
fs.append(cadence([0,249,250,251,300],[250,251]))
targets=[target(n,l,c,k,s)for n,l,c,k,s in [(100,None,100,-1,False),(100,100,0,-1,False),(130,100,100,-1,False),(131,100,100,-1,False),(100,None,0,1,False),(100,None,1,1,False),(100,None,40,-1,True)]]
cs=[candidates(n,b)for n,b in [(0,-1),(1,-1),(33,-1),(65,-1),(65,1),(65,32),(32,32),(33,40)]]
ts=[total(k,n)for k,n in[(-1,0),(-1,100),(1,0),(2,0),(2,1)]]
gp=ROOT/'public/reference/native-combat/skill-damage-types.json';g=json.loads(gp.read_bytes());root=next(p for p in g['programs']if p['key']=='f095c06a024f39f9');tracks=[t for t in root['tracks']if t['index']in[28,29]];assert len(tracks)==2
regions=[('Whole HitTrigger template constructor',0x3512ac8,0x25c),('Whole component cadence',0x2f48dac,0x248),('Whole target interval gate',0x2f4cdec,0x74),('Whole repeat count gate',0x2f4ce60,0x140),('Whole target dictionary lookup',0x2c359fc,0x6c),('Worker candidate budget tail',0x2f50530,0x130),('Whole dispatch list',0x2f50c88,0x14c),('Whole optional target history preparation',0x2f4f324,0x1d0),('Accepted count and timestamp bookkeeping',0x2f51820,0x184),('Total count gate producer',0x2f51aa0,0x14),('Total count cap branch',0x2f51cfc,0x4c),('Total cap getter',0x2f52d60,0x54)]
deps=[gp,ROOT/'docs/native-beam-clock.json',ROOT/'public/reference/native-combat/angela-s1-hit-cadence.json',ROOT/'public/reference/native-combat/angela-s1-hit-filters.json']
p=dict(schemaVersion=1,scope='Root R HitTriggerDuration28/29 source-bound cadence and target-history/cap/candidate-count gates, prepared eligible unchanged full-template profile.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harnessDefinition=dict(path=str(base.relative_to(ROOT)),sha256=sha(base.read_bytes())),dependencies=[dict(path=str(x.relative_to(ROOT)),sha256=sha(x.read_bytes()))for x in deps],source=dict(rootKey=root['key'],rootSha256=root['sourceSha256'],tracks=tracks),constructorDefaults=D,cadenceFixtures=fs,targetFixtures=targets,candidateFixtures=cs,totalFixtures=ts,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],contract=dict(cadence='Each reset component has independent first337, previous310 and accumulator318. First eligible worker is immediate and skips overshoot accumulation. Subsequent eligible updates add current-relative minus previous, invoke worker at most once when accumulator>=250, and subtract250 once, even if current is unchanged and effective delta zero while backlog remains.',eligibility='Update first validates actor250 generation then flagsC4/33B before clearing335 or storing current314. Ineligible calls preserve previous310, accumulator318 and first337; skipped time enters next eligible delta.',historyKey='Both timestamp1f0 and accepted-count1d0 dictionaries use unsigned ActorRoot word34 as key. Generation-qualified handles guard actors elsewhere but do not extend these dictionary keys. Do not group these histories by a browser life token without a separate actorID lifecycle join.',target='TriggerActorInterval omitted30 rejects recorded target when current314-lastAccepted<=30. Missing target record passes. Accepted-dispatch count/timestamp accounting is per component, not proof of positive HP damage.',counts='CollideMaxCount19c=-1 bypasses per-target count gate; DurationCollideMaxTotalCount1a0=-1 bypasses total increment/stop gate. Positive total cap counts accepted dispatches and sets336 on reaching cap. Raw336true rejects all through count gate.',budget='TriggerActorCount180 omitted constructor default is-1, NOT32. Worker50590 tests>=1 before capped candidate selection. Default-1 takes50628 and dispatches complete formed vector190/count1ac through2f50c88. Positive budget smaller than vector count branches into separate selection. No37a0330 selection or random ordering is reached by the admitted default unrestricted route.',independence='Tracks28/29 are separate HitTriggerDuration events/components. Their current/first/accumulator/history/count storage does not alias; source combines142300 and142101 differ. End3300inclusive and no worker on crossing are separately bound by beam clock proof.'),emulation=dict(targetInvocations=0,wholeTemplateConstructor=True,wholeCadence=True,wholePerTargetIntervalAndCount=True,originalDictionaryLookup=True,wholeCandidateDispatchLoop=True,adapters=['Constructor-only ownership initializer1f6be8c is nonmutating endpoint; exact original default stores execute.','Cadence worker records invocation; final action publication/logger nonmutating.','Candidate fixtures begin at original worker budget tail with alreadyformed vector; entire dispatch loop executes and candidate callback records ID. No geometry/filter/apply result is invented.','Positive-smaller-budget fixtures end at actual branch507a8 before source selection; no selected target/order claim.','Total cap fixture executes producer and getter until original shared accepted-accounting join51828.']),limits=['Candidate formation, collision/category filtering, positive-budget selection ordering and accepted effect body remain separate contracts.','No whole combined worker-to-hit fixture or global render/Actor/Action phase observation.','30ms target interval can reject repeated same-current backlog queries even though global cadence still invokes worker.','No fixed wall-clock count; event eligibility, action rates, notifications/property overrides and target state remain material.'])
out=ROOT/'public/reference/native-combat/angela-r-hit-scheduler.json';out.write_text(json.dumps(p,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),cadence=len(fs),target=len(targets),candidate=len(cs),total=len(ts))))
