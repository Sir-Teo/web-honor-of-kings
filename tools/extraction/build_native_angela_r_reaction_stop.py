"""Ordinary Angela R reaction-stop composition and concrete query C0 cleanup."""
import ast,sys,struct,json
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
ROOT=Path(__file__).resolve().parents[2]
for file,name in [('build_native_angela_r_natural_stop.py','Machine'),('build_native_angela_r_queued_stop.py','QueueMachine')]:
 p=ROOT/'tools/extraction'/file;s=p.read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name==name);exec(compile(ast.get_source_segment(s,n),str(p),'exec'),globals())
class Probe(QueueMachine):
 def __init__(self,trigger_leave=False):
  super().__init__(previous=600,active=False);self.trace=[];self.ev=[];A=self.A;self.w(A+0x1ac,3);self.w(A+0x1a8,3)
  self.q(0x49b0068,0x260000);self.q(0x260000,0x260100)
  self.q(0x4ad04c0,self.S+32);self.q(0x4bc9988,self.S+36)
  for j,idx in enumerate([28,29,37]):
   tr=0x210000+j*0x1000;tp=0x220000+j*0x1000;ev=0x230000+j*0x1000
   self.put(tr,bytes(0x1000));self.put(tp,bytes(0x1000));self.put(ev,bytes(0x1000));self.q(A+0x7000+j*24,tr);self.w(A+0x7000+j*24+8,7);self.q(tr+0x10,tp);self.w(tr+0x74,idx);self.w(tr+8,100);self.w(tr+12,7);self.q(tr+0x50,A);self.put(tr+0x79,b'\1');self.put(tp+0x6c,b'\1');self.q(tr,A+0xe000)
   if idx==37:
    self.put(tp+0x68,b'\1');self.q(tr+0x1c,ev);self.w(tr+0x18,1);self.q(ev,A+0x4000);self.q(A+0x4000+0xb0,self.S+12)
   else:
    template=0x240000+j*0x1000;self.put(template,bytes(0x1000));self.run(0x3512ac8,[template]);self.put(template+0x2a3,bytes([trigger_leave]));self.ev.append(ev)
    self.q(ev,0x4767720);self.q(ev+0x10,template);self.q(ev+0x100,template);self.q(tr+0x38,ev);self.w(tr+0x34,1);self.put(tr+0x7b,b'\1')
  ctrl=0x250000;ctx=0x251000;self.put(ctrl,bytes(0x1000));self.put(ctx,bytes(0x1000));self.q(ctrl+0xe0,ctx);self.w(ctrl+0xe8,7);self.w(ctx+12,7);self.q(ctx,0x473c798);self.q(ctx+0x28,A);self.w(ctx+0x30,7);self.q(0x4ac65c8,self.S);self.ctrl=ctrl;self.ctx=ctx
 def hook(self,u,pc,n,_):
  if pc==0x1f6be8c:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_X30));return
  if hasattr(self,'trace'):
   if pc==0x2f571e8:self.trace.append(dict(kind='event-C0',event=hex(u.reg_read(UC_ARM64_REG_X0))))
   if pc==0x2f485a4:self.trace.append(dict(kind='component-leave'))
   if pc==self.S+32:self.trace.append(dict(kind='result-publication',flags=[u.reg_read(UC_ARM64_REG_W2),u.reg_read(UC_ARM64_REG_W3),u.reg_read(UC_ARM64_REG_W4)]));return
   if pc==self.S+36:self.w(u.reg_read(UC_ARM64_REG_X0),0);return
   if pc==0x2f4f4f4:self.trace.append(dict(kind='leave-worker',forceLeave=u.reg_read(UC_ARM64_REG_W2)));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_X30));return
  super().hook(u,pc,n,_)

import hashlib
sha=lambda b:hashlib.sha256(b).hexdigest()
assert rel[0x4767720+0xc0]==0x2f571e8 and rel[0x4ae5370]==0x2f57194 and rel[0x4ae4f98]==0x2f485a4 and rel[0x4ab5280]==0x2af3474
def fixture(trigger_leave):
 m=Probe(trigger_leave);m.phase='external';m.run(0x2faa134,[m.ctrl,0,13]);before=dict(contextAction=struct.unpack('<Q',m.u.mem_read(m.ctx+0x28,8))[0],queueCount=m.word(m.M+0x18c),trace=list(m.trace));r=m.manager(66)
 return dict(triggerWhenLeaveOverride=trigger_leave,before=before,trace=m.trace,managerEvents=r['events'],remainingQueue=r['queueCountAfter'],trackActive=[bool(m.u.mem_read(0x210000+j*0x1000+0x7b,1)[0])for j in range(3)],defaults=[{hex(o):m.u.mem_read(0x240000+j*0x1000+o,1)[0]for o in [0x29e,0x2a3,0x2ad]}for j in range(2)])
fixtures=[fixture(False),fixture(True)]
for f in fixtures:
 assert f['before']==dict(contextAction=0,queueCount=1,trace=[])
 assert sum(t['kind']=='event-C0' for t in f['trace'])==2 and sum(t['kind']=='component-leave' for t in f['trace'])==2
 assert sum(t['kind']=='leave-worker' for t in f['trace'])==(2 if f['triggerWhenLeaveOverride'] else 0)
 assert f['remainingQueue']==0 and not any(f['trackActive'])
 assert all(d['0x29e']==0 and d['0x2ad']==0 and d['0x2a3']==int(f['triggerWhenLeaveOverride']) for d in f['defaults'])
 assert all(t['forceLeave']==1 for t in f['trace'] if t['kind']=='leave-worker')
 assert sum(e['kind']=='track37-event-entry' for e in f['managerEvents'])==1
folder=ROOT/'public/reference/native-combat';context=json.loads((folder/'angela-r-context-stop.json').read_bytes());graph=json.loads((folder/'skill-damage-types.json').read_bytes());root=next(p for p in graph['programs']if p['key']=='f095c06a024f39f9');tracks=[t for t in root['tracks']if t['index']in[5,10,11,28,29,37]]
for t in tracks:
 if t['index']in[10,11]:assert not any(p['name']=='delaySkillAbort' for p in t['events'][0]['properties'])
 if t['index']in[28,29]:assert not any(p['nativeFieldOffset']in[0x29e,0x2a3,0x2ad] for p in t['events'][0]['properties'])
paths=['public/reference/native-combat/'+n+'.json' for n in ['angela-r-context-stop','arthur-knockup-delayed-stop','arthur-delayed-stop-teardown','angela-r-queued-stop','angela-r-hit-scheduler','skill-damage-types','angela-s3-self-effect']]+['docs/native-beam-code.json','docs/native-beam-clock.json']
image=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so');digest=sha(image.read_bytes());assert digest=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
doc=dict(schemaVersion=1,authority='Offline original reason13 controller/ordinary context/ActionStop/manager/TrackStop replay with actual HitTriggerDuration virtualC0 and full selected ordinary component leave. No native process execution or current-slot capture.',
 dependencies=[dict(path=p,sha256=sha((ROOT/p).read_bytes()))for p in paths],nativeImage=dict(path=str(image),sha256=digest),sourceRows=context['sourceRows'],sourceRoot=dict(key=root['key'],sha256=root['sourceSha256'],durationMs=root['declaredDurationMs'],tracks=tracks),
 bindings={hex(a):hex(rel[a])for a in[0x47677e0,0x4ae5370,0x4ae4f98,0x4ab5280]},fixtures=fixtures,
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for name,a,n in[('HitTrigger C0 wrapper and body',0x2f57194,0x60),('Complete component leave including alternate branches',0x2f485a4,0x868),('Complete template constructor',0x3512ac8,0x25c),('Complete active TrackStop',0x2d20180,0x140)]],
 harnesses=[dict(path='tools/extraction/'+name,sha256=sha((ROOT/'tools/extraction'/name).read_bytes()))for name in['build_native_angela_r_natural_stop.py','build_native_angela_r_queued_stop.py']],
 contract=['Current14230 slot3/base ordinary context and no external AD is the prepared Game producer. Preferred14231 does not imply it became current. Both source locks omit AD; ordinary forbidSkillAbort masks do not deny reason13 reaction stop.',
 'Reason13 controller supplies ordinary virtual78(0,0), clears its context Action and queues ActionStop(false,0). This does not call the separate old-Slot abort/replacement recovery route.',
 'Actual manager drain invokes both active HitTrigger C0 callbacks and the stop-only37 CD event once. Actual template constructor clears bTriggerMode29e, bTriggerWhenLeave2a3 and loopTransmitUntilFindFinalPos2ad. Beam authors none of those fields; no dynamic override is admitted.',
 'Ordinary full component leave takes neither final-hit worker, TriggerMode cleanup nor loop-transmit path. A sole2a3true counterfactual requests two leave workers withforceLeave1, establishing a positive control.',
 'Game stops only the bound beam/query and own channel/pose at its selected shared drain. Already accepted auxiliary/self children and independent replacement timer remain alive; unrelated controls and areas retain ownership.'],
 limits=['Native actor/control/current-slot publication, optional observer mutation/reentrancy, external AD writers, positive execution-depth resume and global cross-family scheduling remain caller boundaries.',
 'Preallocated native vectors and empty Action subscribers use retained bounded adapters. Constructor ownership initializer, profiling, result publication, list clear and final dictionary removal are explicit nonmutating or bounded recording endpoints. Leave worker in the positive control records rather than applying hits.',
 'Actual Forbid controller-counter C0 effects are not executed here. Game represents its existing own movement/input restriction through the root lifecycle and releases that ownership; no external contributor is cleared.',
 'No camera/particles/Unity controller teardown parity, preferred14231 execution, generalized ability interruption or physical-phone benchmark is claimed.'])
out=folder/'angela-r-reaction-stop.json';encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(written=int(changed),bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),defaultLeaveWorkers=0)))
