"""Compose stored movement, source-base stop cleanup and actual default cache Tick."""
from pathlib import Path
import hashlib,json,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
names=['angela-move-cache','angela-move-abort','angela-stop-controller','angela-cache-tick-defaults','angela-voluntary-abort']
paths=[ROOT/'public/reference/native-combat'/f'{n}.json'for n in names];proofs={n:json.loads(q.read_bytes())for n,q in zip(names,paths)}
def fixture(skillId,mode):
 m=CacheMachine();calls=[]
 for n in ['angela-move-cache','angela-stop-controller','angela-voluntary-abort']:
  for c in proofs[n]['code']:m.put(int(c['rva'],16),bytes.fromhex(c['bytesHex']))
  for a,b in proofs[n]['pointerJoins'].items():m.q(int(a,16),int(b,16))
 # Keep bounded ownership assignment from the shared harness.
 def endpoint(cell,label,result=None):
  a=m.nextStub;m.nextStub+=8;m.put(a,bytes.fromhex('c0035fd61f2003d5')if result is None else struct.pack('<II',0x52800000|(result<<5),0xd65f03c0));m.q(cell,a);m.stubLabels[a]=label;return a
 endpoint(0x4a58680,'assign-reference')
 for cell in [0x4a4e9e8,0x4ab5ed8,0x4a4ea88,0x4bdc848,0x4b24090]:endpoint(cell,'unchanged-optional-hook',0)
 endpoint(0x4b35df8,'remaining-movement-query',0);endpoint(0x4b240a0,'ActionStop-queue-endpoint')
 endpoint(0x4b5bfd0,'empty-move-duration-observers');endpoint(0x4b5b660,'empty-stop-observers')
 endpoint(0x4b2a360,'movement-state-endpoint');endpoint(0x4ad9f50,'Slot6-companion-endpoint')
 endpoint(0x4bc1a98,'empty-controller-notification')
 slot=m.slots[1 if skillId==14210 else 2];skill=slot+0x300;unit=0x1030000;vt=0x1031000;manager=0x1032000
 forbid=0x1033000;forbidTemplate=0x1034000;moveEvent=0x1035000;moveTemplate=0x1036000;tick=0x1037000;tickTemplate=0x1038000
 frame=0x1039000;provider=0x103a000;pub=0x103b000;pubVt=0x103c000;keyHolder=0x103d000;key=0x103e000
 for obj in [unit,manager,m.action,frame]:m.w(obj+0xc,7);m.w(obj+8,100)
 m.q(m.comp+0x90,slot);m.w(m.comp+0x98,7);m.q(skill+0x28,m.action);m.w(skill+0x30,7)
 m.q(slot+0x150,unit);m.q(unit,vt);m.byte(unit+0x8a,1);m.byte(unit+0x10,1)
 m.q(skill,0x473c798);m.q(0x473c810,0x2d292fc);m.byte(m.action+0x23a,1)
 m.q(m.root+0x460,manager);m.w(m.root+0x468,7);endpoint(vt+0x68,'ChangeUnit-recovery-endpoint')
 m.q(forbid+0x10,forbidTemplate);m.byte(forbidTemplate+0xb8,1)
 for off,obj in [(0x38,m.actor),(0x50,m.comp),(0x68,slot)]:m.q(forbid+off,obj);m.w(forbid+off+8,7)
 description=0x103f000;m.q(slot+0x168,description);m.put(description+0x11,bytes([1])*15)
 m.run(0x2e81f08,[forbid]);m.enter(skillId,66)
 if mode in ['skill-unready','skill-rejected','skill-accepted']:m.store(2,7,132)
 m.q(moveEvent+0x10,moveTemplate);m.byte(moveTemplate+0x69,1);m.w(moveEvent+0x34,100)
 m.q(moveEvent+0x38,m.comp);m.w(moveEvent+0x40,7);m.run(0x2b20808,[moveEvent,m.actionHandle])
 m.q(m.actor+0x158,m.controller);m.w(m.actor+0x160,7);m.w(m.controller+0x18,7);m.w(m.controller+0x50,2)
 m.q(m.controller+0x108,frame);m.w(m.controller+0x110,7);m.byte(frame+0x18,131);m.put(frame+0x1a,struct.pack('<h',123))
 m.run(0x35a6e40,[m.controller]);assert m.rq(m.cache+0x68)==frame and not m.u.mem_read(m.action+0x231,1)[0]
 m.q(m.root+0x3e8,0x1040000);m.q(0x49b0050,keyHolder);m.q(keyHolder,key)
 end=350 if skillId==14210 else 300
 m.clock(end+1);m.leave(end+1);m.run(0x2b212c0,[moveEvent,m.actionHandle])
 if mode!='mask-denied':
  m.u.reg_write(UC_ARM64_REG_X20,forbid);m.u.reg_write(UC_ARM64_REG_X3,forbidTemplate+0xb8);m.u.reg_write(UC_ARM64_REG_SP,m.stack)
  m.u.emu_start(0x2e807bc,0x2e8080c,count=1000);assert m.u.reg_read(UC_ARM64_REG_PC)==0x2e8080c
 if mode=='released':m.run(0x35a8054,[m.controller]);assert m.rq(m.controller+0x108)==0
 if mode=='stale-current':m.w(m.controller+0x110,8)
 if mode=='rotation-forbidden':m.w(m.controller+0x250,1)
 m.q(tick+0x10,tickTemplate);m.w(tickTemplate+0x48,0)
 defaults=proofs['angela-cache-tick-defaults']['defaults'];assert defaults['excuteMoveCmd']and not any(defaults[k]for k in ['excuteRotation','excuteCommonAtk','onlyExecImmediateSkill','useChargingCache'])
 m.byte(tickTemplate+0x51,1);m.q(m.root+0x298,pub);m.q(pub,pubVt);endpoint(pubVt+0x1a0,'movement-publication-endpoint')
 # No physical component is needed when the actual default rotation flag is0.
 m.ready=mode!='skill-unready';m.accept=mode!='skill-rejected'
 def view():return dict(currentMove=bool(m.rq(m.controller+0x108)),currentMoveValid=m.rq(m.controller+0x108)!=0 and m.rw(m.controller+0x110)==7,
  retainedFrame=m.rq(m.cache+0x68)==frame,visitedD5=bool(m.u.mem_read(m.cache+0xd5,1)[0]),actionStopQueued=bool(m.u.mem_read(m.action+0x231,1)[0]),skillActionCleared=m.rq(skill+0x28)==0,skillSlots=m.inspect()['slots'])
 def hook(u,a,n,_):
  label=m.stubLabels.get(a);x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if a==0x2fac28c:calls.append(dict(kind='mask-query',reason=x(1)))
  elif a==0x2d26068:calls.append(dict(kind='ActionStop',forced=x(1),reason=x(2)))
  elif a==0x2c4ce90:calls.append(dict(kind='ChangeUnit-abort',reason=x(1)))
  elif label=='ChangeUnit-recovery-endpoint':m.byte(unit+0x10,0);calls.append(dict(kind=label))
  elif label in ['ActionStop-queue-endpoint','movement-state-endpoint','movement-publication-endpoint','controller-replay']:
   calls.append(dict(kind=label,args=[x(i)for i in range(1,5)]if label=='movement-state-endpoint'else None))
 m.u.hook_add(UC_HOOK_CODE,hook);before=view();m.run(0x2a6c8a8,[tick,m.actionHandle]);after=view();first=list(calls)
 skillAttempt=mode.startswith('skill-');abort=not skillAttempt and mode not in ['mask-denied','rotation-forbidden']
 assert after['retainedFrame']and after['visitedD5'];assert after['actionStopQueued']==abort and after['skillActionCleared']==abort,(mode,first,after)
 moves=[c for c in first if c['kind']=='movement-state-endpoint'];assert len(moves)==int(mode=='held'),(mode,first,after)
 assert len([c for c in first if c['kind']=='movement-publication-endpoint'])==int(mode=='held')
 assert [c['reason']for c in first if c['kind']=='mask-query']==([]if skillAttempt or mode=='rotation-forbidden'else[14])
 calls.clear();m.run(0x2a6c8a8,[tick,m.actionHandle]);assert not any(c['kind']in ['mask-query','ActionStop','movement-state-endpoint','movement-publication-endpoint']for c in calls)
 return dict(skillId=skillId,mode=mode,before=before,after=after,calls=first,repeatedCalls=list(calls))
fixtures=[fixture(skill,mode)for skill in [14210,14220]for mode in ['held','released','stale-current','rotation-forbidden','mask-denied','skill-unready','skill-rejected','skill-accepted']]
def entryFixture(begin,now):
 m=CacheMachine();m.put(0x2d1f39c,data(0x2d1f39c,0x394))
 track=0x1040000;definition=0x1041000;options=0x1042000
 m.w(track+0x18,1);m.q(track+0x1c,m.event);m.q(track+0x10,m.template);m.q(track+0x50,m.action);m.w(track+0x6c,0)
 m.byte(m.template+0x6b,1);m.w(m.event+0x30,begin);m.w(m.event+0x34,100)
 m.q(m.action+0x18,definition);m.q(definition+0x10,options);m.w(m.action+0x120,1066)
 def boundary(u,a,n,_):
  if a in [0x2d1f4c8,0x2d1f4f8]:u.emu_stop()
 m.u.hook_add(UC_HOOK_CODE,boundary);m.u.reg_write(UC_ARM64_REG_X0,track);m.u.reg_write(UC_ARM64_REG_W1,now)
 m.u.reg_write(UC_ARM64_REG_SP,m.stack);m.u.reg_write(UC_ARM64_REG_LR,m.end);m.u.emu_start(0x2d1f39c,m.end,count=300)
 pc=m.u.reg_read(UC_ARM64_REG_PC);assert pc in [m.end,0x2d1f4c8,0x2d1f4f8]
 assert (pc==0x2d1f4c8)==(now>begin)
 return dict(beginMs=begin,nowMs=now,reachesEnter=pc==0x2d1f4c8,stopRva=hex(pc),qualification='Original single-event entry predicate with previous0, ordinary template6btrue and Action length1066; stops before virtual Enter or post-entry continuation.')
entryFixtures=[entryFixture(begin,now)for begin in [250,200]for now in [begin-1,begin,begin+1]]
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
windows={str(r['skillId']):r['moveTrack']['events'][0]for r in proofs['angela-move-cache']['roots']}
profile=dict(moveCacheStartMs={s:e['startMs']for s,e in windows.items()},moveCacheEndMs={s:e['startMs']+e['durationMs']for s,e in windows.items()},tickMove=True,tickRotate=False)
doc=dict(schema='native-angela-move-tick-v1',scope='Original movement denial/store and Duration close, source-base stop callback, mask restore and complete default Tick composed offline. Declared empty observers and ownership/FSM endpoints.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/reference/native-combat/'+q.name,sha256=sha(q.read_bytes()))for q in paths],profile=profile,fixtures=fixtures,entryFixtures=entryFixtures,
 code=[dict(name='Whole single-event runner; fixtures stop at entry predicate boundary',rva='0x2d1f39c',length=0x394,bytesHex=data(0x2d1f39c,0x394).hex(),sha256=sha(data(0x2d1f39c,0x394)),instructions=dis(0x2d1f39c,0x394))],
 contract=['Default rotationfalse/movetrue visits retained frame131 once. Rotation counter250>0 skips the abort attempt; a selected skill attempt suppresses movement even when unready or rejected.',
 'With no main skill attempt, actual reason14 query/SkillStop/ActionStop runs BEFORE current108 validation. Source-base Stop callback clearing108 does not prevent this cast stop under declared empty notification observers.',
 'A valid current108 is independently required before movement-state2 and publication. Held input reaches those endpoints; released or stale current command does not. Retained cached68 is not copied back to108.',
 'All selected attempts markD5 and retain68. A repeated visit never retries the same frame. Game can preserve no-motion release while honoring the queued parent stop; this does not authorize synthetic tap movement.'],
 limits=['Source-base C8 and identity constructor defaults; no current override/cadence/managed pointerup observation.',
 'Empty stop/Duration observers, prepared active actor/slot/Action/ChangeUnit and absent physical component; allocation/ref ownership, recovery, queue, skill replay, FSM and publication are endpoints. No native physical displacement or complete observer behavior claimed.',
 'D6 consumer, rotation-enabled/common/force/control-protection variants and external controller/cache mutation remain separate. Ordinary fixed Game phases and held input remain browser adapters. Full Android12.1.1.6/rev5193994 parity incomplete.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-move-tick.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
profilePath=ROOT/'src/native-angela-move-tick-profile.ts';source='// Generated by tools/extraction/build_native_angela_move_tick.py.\nexport const NATIVE_ANGELA_MOVE_TICK_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-move-tick.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\nexport const NATIVE_ANGELA_MOVE_TICK_PROFILE='+json.dumps(profile,separators=(',',':'))+' as const;\n';profileWritten=not profilePath.exists()or profilePath.read_text()!=source
if profileWritten:profilePath.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written)+int(profileWritten))))
