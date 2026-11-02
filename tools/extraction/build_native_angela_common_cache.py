"""Original ordinary common-frame admission, priority and cache clearing.

Incoming frame classification and final common-controller effects are endpoints.
"""
from pathlib import Path
import hashlib,json
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
names=['angela-input-cache','angela-cache-callers','angela-cache-tick-defaults','angela-move-cache','basic-input-route']
paths=[ROOT/'public/reference/native-combat'/f'{n}.json'for n in names];proofs={n:json.loads(path.read_bytes())for n,path in zip(names,paths)}
REGIONS=[('whole ordinary common callback',0x35a6ea8,0x64),('whole common abort/ready query',0x3589be0,0x3c),
 ('whole common frame producer',0x2c5fd2c,0x1a4),('whole common clear',0x2c61790,0xac)]
assert rel[0x4b2bc98]==0x35a6ea8 and rel[0x4b2a2c0]==0x3589be0 and rel[0x4ac7458]==0x2c5fd2c
PLANS=['common-only','common-not-ready','skill-then-common','common-then-skill','common-replacement','common-rejected','unready-skill-then-common','closed-common','expiry-exact','expiry-cross']
def fixture(skillId,plan):
 m=CacheMachine();calls=[];trace=[]
 for c in proofs['angela-move-cache']['code']:m.put(int(c['rva'],16),bytes.fromhex(c['bytesHex']))
 for _,a,n in REGIONS:m.put(a,data(a,n))
 for cell in [0x4b2a2c0,0x4ac7458,0x4aaec68,0x4ac7528]:m.q(cell,rel[cell])
 def endpoint(cell,label):
  a=m.nextStub;m.nextStub+=8;m.put(a,bytes.fromhex('c0035fd61f2003d5'));m.q(cell,a);m.stubLabels[a]=label
 endpoint(0x4b2a830,'common-replay-endpoint');endpoint(0x4ad9f50,'Slot6-companion-endpoint')
 # Whole Slot/Skill mask queries execute against a prepared active Action mask0.
 # Ordinary matching Forbid producer is already authenticated independently.
 slot=m.slots[1 if skillId==14210 else 2];m.q(m.comp+0x90,slot);m.w(m.comp+0x98,7);m.q(slot+0x300+0x28,m.action);m.w(slot+0x300+0x30,7);m.q(slot+0x168,0x101d000)
 m.q(m.actor+0x158,m.controller);m.w(m.actor+0x160,7)
 m.enter(skillId,66);tick=0x1038000;template=0x1039000;m.q(tick+0x10,template);m.w(template+0x48,0);m.byte(template+0x51,1)
 # These source-base default fields do not pass excuteCommonAtk to cache use.
 assert proofs['angela-cache-tick-defaults']['defaults']['excuteCommonAtk']is False
 def view():
  frame=m.rq(m.cache+0x50)
  return dict(**m.inspect(),commonPayload=m.rw(frame+0x1c)if frame else None,commonAC=bool(m.u.mem_read(m.cache+0xac,1)[0]),
   ignoredEC=bool(m.u.mem_read(m.cache+0xec,1)[0]),noPendingD4=bool(m.u.mem_read(m.cache+0xd4,1)[0]),
   preserveSkillsFC=bool(m.u.mem_read(m.cache+0xfc,1)[0]),commonPriorityIndex=m.rw(m.cache+0xf8),forceA5=m.u.mem_read(m.cache+0xa5,1)[0])
 def hook(u,a,n,_):
  label=m.stubLabels.get(a);x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if a==0x2fac28c:calls.append(dict(kind='mask-query',reason=x(1)))
  elif a==0x2c5fd2c:calls.append(dict(kind='common-producer'))
  elif a==0x2c60fec:calls.append(dict(kind='cache-use',flags=[x(i)for i in range(2,7)]))
  elif a==0x2faad1c:calls.append(dict(kind='skill-readiness',slot=m.rw(x(0)+0x10)))
  elif label=='controller-replay':calls.append(dict(kind='skill-replay',slot=m.rw(m.rq(x(2))+0x54)))
  elif label=='common-replay-endpoint':
   assert x(0)==m.controller and x(2)==0
   calls.append(dict(kind=label,frameKind=m.u.mem_read(m.rq(x(1))+0x18,1)[0],payload=m.rw(m.rq(x(1))+0x1c),slotsAtCallback=m.inspect()['slots']))
   u.reg_write(UC_ARM64_REG_W0,int(plan!='common-rejected'))
 m.u.hook_add(UC_HOOK_CODE,hook)
 def step(operation,fn):
  calls.clear();fn();trace.append(dict(operation=operation,after=view(),calls=list(calls)))
 def common(tag,clock):
  m.clock(clock);frame=0x1030000+tag*0x100;ref=frame+0x40
  m.put(frame,bytes(0x80));m.w(frame+8,100);m.w(frame+0xc,7);m.byte(frame+0x18,132);m.w(frame+0x1c,tag);m.q(ref,frame);m.w(ref+8,7)
  m.run(0x35a6ea8,[m.controller,int(plan!='common-not-ready'),ref,0]);assert m.u.reg_read(UC_ARM64_REG_W0)==1
 if plan in ['skill-then-common','unready-skill-then-common','before-ignore-boundary','at-ignore-boundary','after-ignore-boundary','sticky-ignore','full-list-skill-after-common','duplicate-skill-after-common']:
  step('store skill2',lambda:m.store(2,7,100))
 if plan=='full-list-skill-after-common':step('store skill3',lambda:m.store(3,8,110))
 if plan=='closed-common':step('leave before common',lambda:m.leave(132))
 when=415 if plan=='before-ignore-boundary'else 416 if plan=='at-ignore-boundary'else 417 if plan=='after-ignore-boundary'else 132
 step('common1',lambda:common(1,when))
 if plan in ['common-replacement','sticky-ignore']:step('common2',lambda:common(2,500 if plan=='sticky-ignore'else 198))
 if plan=='common-then-skill':step('store skill2',lambda:m.store(2,7,198))
 if plan=='full-list-skill-after-common':step('full list skill2 attempt',lambda:m.store(2,9,198))
 if plan=='duplicate-skill-after-common':step('duplicate skill2 attempt',lambda:m.store(2,7,198))
 if plan=='unready-skill-then-common':m.ready=False
 tickMs=5066 if plan=='expiry-exact'else 5067 if plan=='expiry-cross'else 566 if plan=='sticky-ignore'else max(396 if skillId==14210 else 330,when+66)
 if plan!='closed-common':step('Duration leave',lambda:m.leave(tickMs))
 step('default Tick',lambda:(m.clock(tickMs),m.run(0x2a6c8a8,[tick,m.actionHandle])))
 first=trace[-1];selected=[c['kind']for c in first['calls']if c['kind']in ['common-replay-endpoint','skill-replay','skill-readiness']]
 retainedCommon=skillId==14210 and plan in ['skill-then-common','unready-skill-then-common','before-ignore-boundary','sticky-ignore','duplicate-skill-after-common']
 expected='empty'if plan in ['closed-common','expiry-cross']else 'skill'if plan in ['common-then-skill','full-list-skill-after-common','duplicate-skill-after-common']or retainedCommon else 'common'
 assert ('common-replay-endpoint'in selected)==(expected=='common'),(skillId,plan,selected,first['after'])
 assert ('skill-readiness'in selected)==(expected=='skill'),(skillId,plan,selected)
 if expected=='common':assert first['after']['slots']==[]and first['after']['commonPayload']is None
 if retainedCommon:assert first['after']['commonPayload']==(2 if plan=='sticky-ignore'else 1)
 if plan in ['common-then-skill','full-list-skill-after-common']:assert trace[-3]['after']['commonPayload']is None
 step('second explicit Tick',lambda:(m.clock(tickMs+66),m.run(0x2a6c8a8,[tick,m.actionHandle])))
 second=[c for c in trace[-1]['calls']if c['kind']=='common-replay-endpoint']
 assert len(second)==int(retainedCommon),(plan,second)
 return dict(skillId=skillId,plan=plan,expectedFirstSelection=expected,trace=trace)
fixtures=[fixture(s,plan)for s in [14210,14220]for plan in PLANS]+[fixture(14210,p)for p in ['before-ignore-boundary','at-ignore-boundary','after-ignore-boundary','sticky-ignore','full-list-skill-after-common','duplicate-skill-after-common']]
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-common-cache-v1',scope='Offline original common abort-denial callback/producer and whole default cache Tick priority/clear policy. Incoming common-frame classification and replay controller are declared endpoints.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/reference/native-combat/'+q.name,sha256=sha(q.read_bytes()))for q in paths],
 pointerJoins={hex(a):hex(rel[a])for a in [0x4b2bc98,0x4b2a2c0,0x4ac7458,0x4b2a830,0x4ac74b8]},
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in REGIONS],fixtures=fixtures,
 contract=['Original callback35a6ea8 invokes reason0 through actual component/Slot/mask query when readytrue; blocked input calls2c5fd2c. Callback handled1 does not prove retention if DCclosed and accuracyB6false.',
 'A readyfalse callback directly reports blocked and reaches storage without a mask query. With DCopen the producer replaces common50, setsAC and clearsD4. A pre-deadline input setsEC; equality does not. Later replacements do not clear an already setEC.',
 'EC affects priority against a valid selected skill, not an unconditional rejection of the common frame: without a selected skill the fallback can still replay common. The false template excuteCommonAtk field controls a separate prepass; it does not disable this normal common selection.',
 'An admitted skill input under ordinary F4false clears the previous common frame, including a full-list storage failure. A duplicate frame rejected by the earlier filter preserves common. Common input after a skill can take priority when ECfalse. Selected common invokes its controller endpoint then slot0 removal; with ordinary FCfalse removal discards queued skills even when controller rejects.',
 'When ECtrue and a selected skill exists, it gets one readiness/attempt and removal; even an unready attempt leaves common for a later explicit cache-use call. That call is not an admitted automatic retry scheduler.',
 'Expiry at5000 remains eligible; strict5001 clears pending common/skills before selection. Actual original Duration leave closes admission but retains the selected cached references.'],
 limits=['Prepared incoming type132 fields match the independently recovered SGW common-frame shape, but ordinary input/derived control producer classification into35a6ea8 remains admitted. No semantic name is inferred for payload1c.',
 'Common replay358f348 and its target/control/FSM path are endpoints. No attack acceptance, target repair, hit/damage, Game common buffering or live native input ordering is certified.',
 'Prepared ordinary active Slot with Action mask0; nonmutating observers, vector storage/ref ownership, skill replay/ready-owner suffix, default constructor identity and no external F4/F5/FC/index/force mutation. Full native/UI/phone fidelity remains incomplete.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-common-cache.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
