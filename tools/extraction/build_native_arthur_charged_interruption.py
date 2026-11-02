"""Charged16603 delayed-byte association and original queued-stop pass ordering."""
import ast,sys,struct
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
ROOT=Path(__file__).resolve().parents[2]
for file,name in [('build_native_angela_r_natural_stop.py','Machine'),('build_native_angela_r_queued_stop.py','QueueMachine')]:
 p=ROOT/'tools/extraction'/file;s=p.read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name==name);exec(compile(ast.get_source_segment(s,n),str(p),'exec'),globals())
class Probe(QueueMachine):
 def __init__(self):
  super().__init__(previous=330,active=True);self.calls=[];A=self.A
  self.w(A+0x120,1200);self.w(A+0x1ac,2)
  self.put(A+0xf000,bytes(0x1000));self.q(A+0x7000+24,A+0xf000)
  for tr,tp,idx in [(A+0x1000,A+0x2000,4),(A+0xf000,A+0xf200,5)]:
   self.q(tr+0x10,tp);self.put(tp+8,bytes(2));self.put(tr+0x7b,b'\1');self.put(tr+0x7c,b'\0');self.w(tr+0x74,idx);self.q(tr+0x50,A);self.q(tr,A+0xe000);self.w(tr+0x34,0)
  self.q(0x4acfdd0,self.S+32);self.put(self.S+32,bytes.fromhex('c0035fd6'))
 def hook(self,u,pc,n,_):
  if hasattr(self,'calls') and pc==self.S+32:
   track=u.reg_read(UC_ARM64_REG_X0);idx=self.word(track+0x74);self.calls.append(dict(track=idx,phase=self.phase))
   if idx==4 and len(self.calls)==1:
    u.reg_write(UC_ARM64_REG_X0,self.A);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_PC,0x2d26068)
   return
  super().hook(u,pc,n,_)

import json,hashlib
sha=lambda b:hashlib.sha256(b).hexdigest()
m=Probe();result=m.manager(1)
assert [c['track'] for c in m.calls if c['phase']=='active-action-updates']==[4,5]
assert any(e['kind']=='original-queue-append-entry' and e['phase']=='active-action-updates' for e in result['events'])
assert any(e['kind']=='manager-removal-endpoint' and e['phase']=='post-action-drain' for e in result['events'])
folder=ROOT/'public/reference/native-combat'
names=['arthur-s1-combat','arthur-charged-action-rate','arthur-silence-delayed-stop','arthur-knockup-delayed-stop','arthur-delayed-stop-teardown','angela-r-queued-stop']
proofs=[json.loads((folder/(n+'.json')).read_bytes()) for n in names]
charged=proofs[1];row=bytes.fromhex(charged['skillRow']['bytesHex']);assert row[0x60]==0
program=next(p for p in proofs[0]['programs'] if p['key']=='028a0b0570c683ff')
windows=[t for t in program['tracks'] if t['eventClass']=='AGE::ForbidAbilityDuration']
assert [t['index'] for t in windows]==[4,5]
assert all(next(p['value'] for p in t['events'][0]['properties'] if p['name']=='delaySkillAbort') for t in windows)
doc=dict(schemaVersion=1,authority='Static exact16603 association plus bounded original manager/Action dispatcher/stop replay. No live current-slot capture.',
 dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes())) for n in names]+[dict(url='/reference/native-jungle-combat/ai-action-end.json',sha256=sha((ROOT/'public/reference/native-jungle-combat/ai-action-end.json').read_bytes()))],
 skillRow=charged['skillRow'],forbidTracks=windows,
 fixture=dict(calls=m.calls,events=result['events'],finalExecutionDepth=m.word(m.A+0x144),remainingStopQueue=result['queueCountAfter']),
 code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex()) for a,n in [(0x2d26e90,0x2ac),(0x2d26068,0x544),(0x3502c18,0x1fc)]],
 harnesses=[dict(path='tools/extraction/'+name,sha256=sha((ROOT/'tools/extraction'/name).read_bytes())) for name in ['build_native_angela_r_natural_stop.py','build_native_angela_r_queued_stop.py']],
 contract=['Exact16603 kind60zero selects the retained ordinary factory; Game supplies same-generation current slot0/no other AD writers.',
 'Both authored delay windows storeAD rather than incrementing a contributor count. At positive crossing330, track4leave clearsAD and drainsAC before track5entry restoresAD.',
 'Selected original dispatcher continues track5 after track4 queues non-immediate stop: it checks pending238, not ended231, between tracks. Complete manager drains the queue at postfix after active snapshot work.',
 'Game finishes the selected charged root pass before its chosen depth-zero drain. Accepted child commands, self effects, cooldown and replacements retain independent ownership.'],
 limits=['The two original dispatcher track-update endpoints are recorders; the first explicitly invokes original ActionStop(false,false). Real Forbid entry/leave and controller handle resolution are independently retained dependencies, not executed by this fixture.',
 'Prepared one Action/two enabled ordinary tracks; original manager/dispatcher/stop and original queue storage execute. Allocation buffers and final dictionary removal are inherited bounded host adapters.',
 'No native current producer, cross-family global Action ordering, reentrancy/callback mutation, dynamic flags, nonzero execution-depth resume or general ability cancellation claim.'])
out=folder/'arthur-charged-interruption.json';encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(written=int(changed),bytes=len(encoded),sha256=sha(encoded),activeTrackOrder=[c['track'] for c in m.calls if c['phase']=='active-action-updates'])))
