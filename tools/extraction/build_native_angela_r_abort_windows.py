"""Angela U1 authored abort windows, original duration runner and whole mask helper."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
graphPath=ROOT/'public/reference/native-combat/skill-damage-types.json'
root=next(r for r in json.loads(graphPath.read_bytes())['programs'] if r['key']=='f095c06a024f39f9')
tracks=[root['tracks'][i] for i in [9,10,11]]
for t in tracks:assert t['enabled'] and not t['conditions'] and t['skinOrAvatarIds'] is None and t['eventClass']=='AGE::ForbidAbilityDuration'
props=lambda t:{q['name']:q['value'] for q in t['events'][0]['properties']}
assert props(tracks[1])==dict(attackerId=0,forbidSkill=True,forbidFilterSkill4=True,forbidFilterSkill9=True,forbidFilterJointSkillUniqueID=20240005,forbidSkillAbort=True)
assert props(tracks[2])==dict(attackerId=0,forbidSkill=True,forbidFilterSkill3=True,forbidFilterSkill4=True,forbidFilterSkill9=True,forbidFilterJointSkillUniqueID=20240005,forbidSkillAbort=True,abortFilterSkill3=True)
runnerPath=ROOT/'tools/extraction/build_native_arthur_silence.py';text=runnerPath.read_text()
node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef) and n.name=='runner')
source=ast.get_source_segment(text,node).replace('def runner(times,end=1250):','def runner(times,start,end):').replace('W(ev+0x34,end);W(action+0x120,end)','W(ev+0x30,start);W(ev+0x34,end-start);W(action+0x120,3750)').replace('effectiveDurationMs=end','effectiveDurationMs=end-start')
exec(compile(source,str(runnerPath),'exec'),globals())
durationFixtures=[dict(track=t['index'],startMs=e['startMs'],endMs=e['startMs']+e['durationMs'],**runner(times,e['startMs'],e['startMs']+e['durationMs'])) for t in tracks for e in t['events'] for times in [[0],[1,499,500,501,3299,3300,3301,3750],[500],[501],[3300],[3301]]]
A=0x1000000;EVENT=A;TEMPLATE=A+0x1000;ACTOR=A+0x2000;CONTROL=A+0x3000;SLOT=A+0x4000;MASK=A+0x5000;STACK=A+0xf000;STOP=0x9000000
regions=[(0x2e81f08,0x5f0),(0x22c3024,0x1c),(0x22c3040,0x44),(0x22c3084,0x4c),(0x2fac28c,0x10),(0x2d1f39c,0x394),(0x2e807bc,0xa8)]
def maskFixture(filter3,invalid=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 put(A,bytes(0x10000));put(STOP,bytes(256))
 for a,n in regions:put(a,data(a,n))
 for obj in [ACTOR,CONTROL,SLOT,MASK]:w(obj+0xc,7,'<I')
 for a,v in [(EVENT+0x10,TEMPLATE),(EVENT+0x38,ACTOR),(EVENT+0x50,CONTROL),(EVENT+0x68,SLOT),(SLOT+0x168,MASK)]:w(a,v)
 for a in [EVENT+0x40,EVENT+0x58,EVENT+0x70,SLOT+0x170]:w(a,7,'<I')
 put(MASK+0x11,bytes([1])*15);w(TEMPLATE+0xb8,1,'<B');w(TEMPLATE+0xbd,int(filter3),'<B')
 if invalid=='actor':w(EVENT+0x40,8,'<I')
 if invalid=='control':w(EVENT+0x58,8,'<I')
 if invalid=='slot':w(EVENT+0x70,8,'<I')
 if invalid=='mask':w(SLOT+0x170,8,'<I')
 if invalid=='suppressed80':w(EVENT+0x80,1,'<B')
 for a,v in [(0x4a4e9c8,STOP+4),(0x4a49e80,0x22c3024),(0x4a49e90,0x22c3040),(0x4a49ea0,0x22c3084)]:w(a,v)
 trace=[]
 def hook(u,a,n,_):
  if a==STOP:u.emu_stop()
  elif a==STOP+4:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==0x22c3024:trace.append(dict(kind='bulk-mask',argument=u.reg_read(UC_ARM64_REG_W1)))
  elif a==0x22c3040:trace.append(dict(kind='allow-slot',slot=u.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,EVENT);u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP)
 u.emu_start(0x2e81f08,STOP+256,count=3000)
 after=bytes(u.mem_read(MASK+0x11,15));expected=bytearray([1]*15) if invalid else bytearray(15)
 if not invalid and filter3:expected[3]=1
 assert after==bytes(expected)
 predicates=[]
 for reason in [0,1,2,3,4,9,14,15,16]:
  u.reg_write(UC_ARM64_REG_X0,SLOT);u.reg_write(UC_ARM64_REG_W1,reason);u.reg_write(UC_ARM64_REG_LR,STOP)
  u.emu_start(0x2fac28c,STOP+256,count=100)
  result=u.reg_read(UC_ARM64_REG_W0);assert bool(result)==(reason<=14 and bool(expected[reason]))
  predicates.append(dict(reason=reason,result=bool(result)))
 return dict(abortFilterSkill3=filter3,invalidHandle=invalid,maskBytes11Through1fHex=after.hex(),trace=trace,predicates=predicates)
fixtures=[maskFixture(filter3,invalid) for filter3 in [False,True] for invalid in [None,'actor','control','slot','mask','suppressed80']]
dependencies=[graphPath,runnerPath,ROOT/'public/reference/native-combat/arthur-s2-lifecycle.json',ROOT/'public/reference/native-combat/angela-r-recast-admission.json']
proof=dict(schemaVersion=1,scope='Selected U1 ordinary ForbidAbility duration boundaries and source Slot abort-mask predicate; no full command/UI admission',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes())) for f in dependencies],root=dict(key=root['key'],sourceSha256=root['sourceSha256'],declaredDurationMs=3750,tracks=tracks),durationFixtures=durationFixtures,maskFixtures=fixtures,relocations={hex(a):hex(rel[a]) for a in [0x4adcb20,0x4a49e80,0x4a49e90,0x4a49ea0,0x4ae9e98]},code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n)) for a,n in regions],contract=['U1 track10 lasts0..500; track11 lasts500..3300. Whole ordinary duration runner enters only past start and leaves only past end: exact500 retains track10 and does not freshly enter11; at501 track10 leaves and11 enters. Exact3300 retains11; crossing3300 leaves.', 'With selected raw template fields, valid cached actors/control/slot/abort-state and event80false, original whole2e81f08 calls22c3024(0), clearing mask bytes11..1f. Only the authored later-stage abortFilterSkill3 calls original22c3040(3), restoring byte14 to1.', 'Actual Slot predicate2fac28c tail-calls22c3084 on Slot168. Its reason3 returns false for initial stage and true for later selected stage. This is the same actual predicate GOT4ae9e98 called before old Slot abort, not a name-only inferred filter.', 'The authored general forbidSkill and filterSkill availability fields are distinct from this abort predicate. Their complete controller/input consumers are outside this proof.'],limits=['Duration event callbacks/vector operations are record endpoints; whole mask helper uses prepared source caches and native mask leaves. Their selected source composition is not a live Angela cast.', 'No dynamic field overrides, external mask contributors, event80suppression or stale generations are admitted to ordinary successful cases. Invalid fixtures preserve the existing mask; they do not establish that an invalid helper cache denies a later command.', 'Actor/SkillComponent/controller/ready checks, input-cache replay, context stop and Action queue drain remain separate proofs. Never use this alone as a universal canCast/canCancel result.', 'Leave restore callsite is retained and independently bound by Arthur lifecycle proof; whole ForbidAbility leave effects and other status contributions are not executed here.'])
out=ROOT/'public/reference/native-combat/angela-r-abort-windows.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),durationFixtures=len(durationFixtures),maskFixtures=len(fixtures))))
