"""Bounded original cache callers: skill-only frames do not satisfy the common guard."""
from pathlib import Path
import hashlib,json
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_W0,UC_ARM64_REG_PC,UC_ARM64_REG_LR
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('complete actor-context caller',0x2d0f0a0,0x8c),('complete FSM caller',0x31f3334,0x270),('complete common-frame producer',0x2c5fd2c,0x1a4)]
assert rel[0x4ac74b8]==0x2c60fec
assert rel[0x4b02150]==0x31f3334

def fixture(caller,state):
 m=CacheMachine()
 for _,a,n in REGIONS:m.put(a,data(a,n))
 # Original skill buffering establishes d4=false and leaves common flagAC=false.
 m.enter(14210,66);m.store(2,1,132);m.store(3,2,198)
 initial=m.inspect();assert initial['slots']==[2,3]
 skillOnlyFlags=dict(d4=m.u.mem_read(m.cache+0xd4,1)[0],commonAC=m.u.mem_read(m.cache+0xac,1)[0])
 assert skillOnlyFlags==dict(d4=0,commonAC=0)
 if state in ['common-present','common-cleared','invalid-cache-generation','null-cache']:
  # The producer sees a valid prepared frame reference; its dispatch/classification
  # into this common producer is admitted, not an original controller input join.
  frameRef=0x1020160
  m.run(0x2c5fd2c,[m.cache,frameRef])
  assert m.u.mem_read(m.cache+0xac,1)[0]==1
  if state=='common-cleared':m.run(0x2c61790,[m.cache])
 if state=='no-pending':m.byte(m.cache+0xac,1);m.byte(m.cache+0xd4,1)
 if state=='invalid-cache-generation':m.w(m.comp+0xb0,8)
 if state=='null-cache':m.q(m.comp+0xa8,0)
 flags=dict(d4=m.u.mem_read(m.cache+0xd4,1)[0],commonAC=m.u.mem_read(m.cache+0xac,1)[0],ignoredCommon=bool(m.u.mem_read(m.cache+0xec,1)[0]))
 # Prepared direct actor reference in both original reference resolution paths.
 host=0x1030000;actorContext=0x1031000;fsmContext=0x1032000;yes=0x1033000;no=0x1034000;tail=0x3001800
 m.q(host+0x108,actorContext);m.q(actorContext+0x10,m.actor);m.w(actorContext+0x18,7)
 m.w(fsmContext+0x48,-1);m.put(fsmContext+0x30,bytes(m.u.mem_read(m.actorHandle,24)))
 fsm=0x1035000;m.w(fsm+8,0);m.q(fsm+0x24,fsmContext);m.q(fsm+0x14,yes);m.q(fsm+0x1c,no)
 m.q(0x4b498b8,tail);m.put(tail,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(u,a,n,_):
  x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if a==0x2c60fec:
   actorRef=x(1)
   calls.append(dict(kind='cache-use-endpoint',cache=x(0)==m.cache,actor=m.rq(actorRef)==m.actor,actorGeneration=m.rw(actorRef+8),flags=[x(i)for i in range(2,7)]))
   # False outcome deliberately proves caller acceptance/branch is an attempt,
   # not proof of a successful common or skill replay. Cache use itself is retained
   # independently in angela-input-cache.json; not executed in these caller cases.
   u.reg_write(UC_ARM64_REG_W0,0);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==tail:
   calls.append(dict(kind='FSM-continuation-endpoint',branch='common'if x(0)==yes else'other'if x(0)==no else'unknown',payload=x(1),status=x(2)))
   u.reg_write(UC_ARM64_REG_W0,0x77)
 m.u.hook_add(UC_HOOK_CODE,hook);m.calls=[]
 if caller=='actor-context':m.run(0x2d0f0a0,[host])
 else:m.run(0x31f3334,[fsm,0,0,0x1234,0x17])
 attempts=[c for c in calls if c['kind']=='cache-use-endpoint'];expected=state=='common-present'
 assert len(attempts)==int(expected)
 if attempts:assert attempts[0]==dict(kind='cache-use-endpoint',cache=True,actor=True,actorGeneration=7,flags=[0,0,1,0,0])
 returned=m.u.reg_read(UC_ARM64_REG_W0)
 if caller=='actor-context':assert returned==int(expected)
 else:assert returned==0x77 and calls[-1]==dict(kind='FSM-continuation-endpoint',branch='common'if expected else'other',payload=0x1234,status=0x17)
 assert m.inspect()['slots']==initial['slots']
 return dict(caller=caller,state=state,skillOnlyFlags=skillOnlyFlags,flags=flags,calls=calls,returned=returned,slotsBefore=initial['slots'],slotsAfter=m.inspect()['slots'])

fixtures=[fixture(c,s)for c in ['actor-context','FSM']for s in ['skill-only','common-present','common-cleared','no-pending','invalid-cache-generation','null-cache']]
base=ROOT/'public/reference/native-combat/angela-input-cache.json';harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-cache-callers-v1',scope='Offline original ARM64 whole callers with direct prepared actor references, opaque common frame classification and declared cache-use/FSM continuation endpoints. No native process or REA execution.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/reference/native-combat/angela-input-cache.json',sha256=sha(base.read_bytes()))],
 relocations=[dict(cell=hex(a),target=hex(rel[a]))for a in [0x4ac74b8,0x4b02150,0x4b498b8]],
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['Both complete callers require a valid cache component reference, no-pendingD4==0 and common-frame flagAC!=0 before making one cache-use call. A nonempty skill list alone is insufficient.',
 'Actual original skill admission/storage produces slots2/3 withD4=0 andAC=0. Prepared common producer2c5fd2c setsAC=1; original common clear2c61790 resets it. Source-common classification/dispatch remains admitted.',
 'Both pass flags2/3/5/6=0,4=1. The cache-use endpoint returnsfalse; actor-context caller still returns1 and FSM chooses its common continuation. Neither return nor continuation proves a successfully accepted replay.',
 'No extra skill-only drain/retry is justified by these two callers. Their scheduling, actual tree/class installation, externalAC writers, control-protection2c620d8 and all other cache-use callers remain separate joins.'],
 limits=['Prepared direct actor reference branch (FSM context index-1); indexed/indirect parameter storage is present in original bytes but not claimed exercised.',
 'Profiling hook remains unchanged, cache-use body and FSM continuation are explicit endpoints. Existing independent source proof covers cache-use attempts. No common command execution, target repair, global input ordering or mobile performance claim.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-cache-callers.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
