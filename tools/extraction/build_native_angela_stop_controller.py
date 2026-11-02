"""Source-base StopMove controller callback; publication/FSM remain endpoints."""
from pathlib import Path
import hashlib,json
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('compiled HeroControler C8 thunk',0x35a8054,12),('whole derived stop callback',0x35a8008,0x4c),
 ('whole base stop callback',0x3587d44,0x14c),('whole current move clear including cleanup tails',0x358d3d8,0x514),
 ('whole secondary command clear',0x358d8ec,0x68),('whole physical stop dispatch',0x358c608,0xa8),
 ('state28 predicate',0x358af54,0x10),('whole controller field48 setter',0x358a92c,0x64),
 ('whole AI component stop input flag',0x368c764,0x68),('old move publication wrapper',0x39326fc,0x14),('stopped publication wrapper',0x393283c,0x14)]
CELLS=[0x48af8c8,0x4b2bdd8,0x4b2a1c0,0x4b2a5c0,0x4b2a650,0x4b2a660,0x4b2a3f0,0x4b2a340,0x4b361d8,0x4b5bae0,0x4b5bbe0]
assert [rel[a]for a in CELLS]==[0x35a8054,0x35a8008,0x3587d44,0x358c608,0x358d3d8,0x358d8ec,0x358af54,0x358a92c,0x368c764,0x39326fc,0x393283c]
CASES=[('ordinary-state2',2,1,0,False,False),('stale-physical',2,1,0,True,False),('idle-special3',1,3,1,False,False),
 ('idle-no-counter',1,1,0,False,False),('idle-with-counter',1,1,1,False,False),('state28',28,0,0,False,False),('state0',0,0,0,False,False),('stale-ai-component',2,1,0,False,True)]
def fixture(case):
 name,state,field48,counter,stalePhysical,staleAI=case;m=CacheMachine();calls=[]
 for _,a,n in REGIONS:m.put(a,data(a,n))
 for a in CELLS:m.q(a,rel[a])
 def endpoint(cell,label):
  a=m.nextStub;m.nextStub+=4;m.put(a,bytes.fromhex('c0035fd6'));m.q(cell,a);m.stubLabels[a]=label
 endpoint(0x4b5b660,'empty-move-publication-observers');endpoint(0x4b2a360,'movement-fsm-endpoint')
 endpoint(0x4bc1a98,'empty-controller-field-notification')
 m.enter(14210,66);m.store(2,7,132)
 move=0x1050000;secondary=0x1051000;holder=0x1052000;key=0x1052100;physical=0x1053000
 for obj in [move,secondary,physical]:m.put(obj,bytes(0x200));m.w(obj+8,100);m.w(obj+0xc,7)
 m.byte(move+0x18,131);m.w(move+0x34,11)
 for addr,obj in [(m.cache+0x68,move),(m.controller+0x108,move),(m.controller+0x128,secondary)]:m.q(addr,obj);m.w(addr+8,7)
 m.q(m.actor+0x158,m.controller);m.w(m.actor+0x160,7)
 m.w(m.controller+0x18,7);m.w(m.controller+0x50,state);m.w(m.controller+0x48,field48);m.w(m.controller+0x268,counter)
 m.q(0x49b0050,holder);m.q(holder,key);m.q(m.root+0x3e8,0x1054000)
 # This profile supplies no valid physical component. It does not execute a
 # PlayerMovement stop or claim displacement. Generation failure is separate.
 if stalePhysical:m.q(m.actor+0x140,physical);m.w(m.actor+0x148,8)
 if staleAI:m.w(m.actor+0x178,8)
 def view():return dict(currentMove=bool(m.rq(m.controller+0x108)),secondaryCommand=bool(m.rq(m.controller+0x128)),
  cachedMoveTag=m.rw(m.rq(m.cache+0x68)+0x34),usedD5=m.u.mem_read(m.cache+0xd5,1)[0],usedD6=m.u.mem_read(m.cache+0xd6,1)[0],counterA4=m.u.mem_read(m.cache+0xa4,1)[0],
  skillSlots=m.inspect()['slots'],field48=m.rw(m.controller+0x48),aiStop=bool(m.u.mem_read(m.comp+0x6a2,1)[0]))
 def hook(u,a,n,_):
  label=m.stubLabels.get(a);x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if label=='empty-move-publication-observers':
   payload=x(2);assert m.rq(payload)==m.actor
   calls.append(dict(kind='publication',type=x(1),payloadActorValid=m.rw(payload+8)==7,oldMove=bool(m.rq(payload+24))if x(1)==0x1a4 else None))
  elif label=='movement-fsm-endpoint':assert x(0)==m.controller;calls.append(dict(kind=label,state=x(1),args=[x(i)for i in [2,3,4]]))
  elif label=='empty-controller-field-notification':calls.append(dict(kind=label))
 m.u.hook_add(UC_HOOK_CODE,hook);before=view();m.run(0x35a8054,[m.controller]);after=view();result=m.u.reg_read(UC_ARM64_REG_W0)
 clears=state!=1 or(field48!=3 and counter>=1)
 assert result==1 and after['currentMove']==(not clears) and after['secondaryCommand']==(not clears)
 assert after['aiStop']==(not staleAI)
 assert all(after[k]==before[k]for k in ['cachedMoveTag','usedD5','usedD6','counterA4','skillSlots'])
 assert [c['type']for c in calls if c['kind']=='publication']==([0x1a4,0x27]if clears else [])
 assert sum(c['kind']=='movement-fsm-endpoint'for c in calls)==int(state==2)
 return dict(name=name,input=dict(state50=state,field48=field48,counter268=counter,stalePhysical=stalePhysical,staleAI=staleAI),before=before,after=after,result=result,calls=calls)
fixtures=[fixture(c)for c in CASES];harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py';dep=ROOT/'public/reference/native-combat/angela-move-stop.json'
doc=dict(schema='native-angela-stop-controller-v1',scope='Compiled source-base HeroControler C8 callback through original base cleanup. No valid physical component, publication observers or FSM execution.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/reference/native-combat/angela-move-stop.json',sha256=sha(dep.read_bytes()))],pointerJoins={hex(a):hex(rel[a])for a in CELLS},
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['The source-base C8 callback is a stop operation, not a pure admission predicate: it calls the base stop, sets a valid AI component stop flag and returns true.',
 'Selected non-idle branches and idle state1/field48!=3/counter268>=1 clear current108 and secondary128. Idle state1 with field48=3 or counter268<1 skips this cleanup.',
 'Current108 clearing publishes1a4 with the previous command, clears the reference, then publishes27. Publication callbacks are explicit empty endpoints; their real effects are not inferred.',
 'State2 with no valid physical component requests FSM state0 after cleanup. State28 sets field48=1. The normal queue append occurs after C8 in the separately proven role dispatcher; no deferred drain is needed to explain these immediate source-base effects.'],
 limits=['Compiled source-base48af800, not a captured current C8 runtime pointer or constructor override. The captured current2c8 remains bound separately.',
 'No valid physical component or PlayerMovement stop execution. FSM transition, controller-field notifications and publication observers are prepared endpoints; cached-frame preservation applies only under them.',
 'Managed release publication, D6 processing, actual native ordering, cache observer mutation and final physical motion remain open. No Game cached-tap behavior or phone performance claim.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-stop-controller.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
