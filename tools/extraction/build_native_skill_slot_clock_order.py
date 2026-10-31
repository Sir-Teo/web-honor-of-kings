"""Original ordinary Slot/CD/ChangeSkillUnit clock ordering, offline only."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest();enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
base=ROOT/'tools/extraction/build_native_basic_attack_cd_state.py';src=base.read_text();node=next(x for x in ast.parse(src).body if isinstance(x,ast.FunctionDef)and x.name=='fixture');source=ast.get_source_segment(src,node)
def replace(a,b):
 global source
 assert a in source,a
 source=source.replace(a,b)
replace('def fixture(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):','def fixture(changeRemaining,delta,remaining=0,ready=True,paused=False):\n kind="tick";total=cache=5000;requested=requestedTotal=0')
replace("entry={'tick':",'''unit,unitVT,cdVT=0x1003000,0x1004000,0x1005000
 for a,n in [(unit,0x3000),(0x2faa000,0x1000),(0x2c4d000,0x1000),(0x4ae9000,0x1000)]:u.mem_map(a,n)
 for a,n in [(0x2faab84,0x18c),(0x2c4d6b4,0x124)]:u.mem_write(a,data(a,n))
 put(cd+0xc,'<I',3);put(slot+0xf8,'<QI',cd,3);put(cd,'<Q',cdVT);put(cdVT+0x68,'<Q',0x2c47f20)
 put(slot+0x150,'<QI',unit,4);put(unit+0xc,'<I',4);put(unit,'<Q',unitVT);put(unitVT+0x70,'<Q',0x2c4d6b4);put(unitVT+0x68,'<Q',0x3000030)
 put(unit+0x10,'<B',1);put(unit+0x88,'<B',int(paused));put(unit+0x1c,'<i',changeRemaining)
 put(0x4ae9b38,'<Q',0x3000040)
 for a in [0x3000030,0x3000040]:u.mem_write(a,bytes.fromhex('00008052c0035fd6'))
 actor,skill,skillVT,subsystem,subVT,sentinel=range(0x1006000,0x100c000,0x1000)
 for a,n in [(actor,0x6000),(0x3877000,0x1000),(0x3684000,0x1000),(0x4a6b000,0x1000),(0x49b0000,0x1000),(0x4b36000,0x1000),(0x4ab7000,0x1000)]:u.mem_map(a,n)
 for a,n in [(0x38770c4,0x240),(0x36842bc,0x2d4)]:u.mem_write(a,data(a,n))
 put(actor+0x385,'<B',1);put(actor+0x170,'<QI',skill,7);put(skill+0xc,'<I',7);put(skill,'<Q',skillVT);put(skillVT+0x90,'<Q',0x36842bc);put(skill+0x10,'<Q',actor)
 put(skill+0x48,'<Q',subsystem);put(subsystem,'<Q',subVT);put(subVT+0x90,'<Q',0x3000040)
 put(skill+0xc0,'<QI',slot,1);put(slot,'<Q',vt);put(vt+0x68,'<Q',0x2faab84)
 put(0x4a6b6b0,'<Q',sentinel);put(0x49b0ec8,'<Q',sentinel+0x100);put(sentinel+0x100,'<Q',sentinel+0x200)
 for a in [0x4b361b0,0x4b361c0,0x4ab72d0,0x4a4ea10]:put(a,'<Q',0x3000040)
 calls=[];dispatch=[]
 dec=lambda o:struct.unpack('<i',struct.pack('<I',((struct.unpack('<I',u.mem_read(cd+o,4))[0]>>13)|(struct.unpack('<I',u.mem_read(cd+o,4))[0]<<19))&0xffffffff))[0]
 def observe(c,pc,n,_):
  if pc in [0x38770c4,0x36842bc,0x2faab84]:dispatch.append(hex(pc))
  if pc in [0x2c47f20,0x2c4d6b4]:calls.append(dict(kind='cd-tick'if pc==0x2c47f20 else'change-tick',delta=c.reg_read(UC_ARM64_REG_W1),cdRemaining=dec(0x3c)))
  if pc==0x3000030:
   calls.append(dict(kind='prepared-recovery-cd-start',cdRemainingBefore=dec(0x3c),changeRemaining=struct.unpack('<i',u.mem_read(unit+0x1c,4))[0]))
   put(unit+0x10,'<B',0);put(cd+0x3c,'<I',enc(5000));put(slot+0x35,'<B',0)
 u.hook_add(UC_HOOK_CODE,observe)
 entry={'tick':''')
replace('u.emu_start(entry,0x9000000,count=10000)','u.reg_write(UC_ARM64_REG_X0,actor);u.emu_start(0x38770c4,0x9000000,count=20000)')
replace('return dict(kind=kind,before=',"return dict(dispatch=dispatch,changeRemainingBefore=changeRemaining,changeRemainingAfter=struct.unpack('<i',u.mem_read(unit+0x1c,4))[0],activeAfter=bool(u.mem_read(unit+0x10,1)[0]),paused=paused,calls=calls,kind=kind,before=")
exec(compile(source,str(base),'exec'),globals())
fixtures=[fixture(r,d,remaining=cd,ready=ready,paused=pause)for r,d,cd,ready,pause in [(3300,66,0,True,False),(66,66,0,True,False),(0,0,0,True,False),(0,1,0,True,False),(65,66,1000,False,False),(66,67,66,False,False),(1,66,0,True,True),(3300,3300,0,True,False),(3300,3301,0,True,False)]]
for f in fixtures:
 assert [x['kind']for x in f['calls'][:2]]==['cd-tick','change-tick']
 recovered=not f['paused']and f['changeRemainingBefore']-f['deltaMs']<0
 assert any(x['kind']=='prepared-recovery-cd-start'for x in f['calls'])==recovered
 if recovered:assert f['after']['remainingMs']==5000 and not f['after']['ready']
regions=[('Whole ActorRoot ordinary update',0x38770c4,0x240),('Whole ordinary Slot update',0x2faab84,0x18c),('Slot update thunk',0x2faad10,0xc),('Whole CD update',0x2c47f20,0x340),('Whole ChangeSkillUnit update',0x2c4d6b4,0x124),('Whole base SkillComponent update and forward slot loop',0x36842bc,0x2d4),('Base SkillComponent update thunk',0x3684590,0xc)]
slots={k:rel[k]for k in [0x476e5f0,0x4ae9db8,0x48bd988,0x4b35918,0x4ac6230,0x4ac6648]}
proof=dict(schemaVersion=1,authority='Retained source dispatch/loop and original complete Slot/CD/ChangeSkillUnit host fixtures. Recovery endpoint explicitly prepares a fresh CD to expose ordering; no native target access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in ['tools/extraction/build_native_basic_attack_cd_state.py','public/reference/native-combat/basic-attack-cd-state.json','public/reference/native-combat/hero-cooldown-tick.json','public/reference/native-combat/angela-r-cooldown-recovery.json']},nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),pointerJoins={hex(k):hex(v)for k,v in slots.items()},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],fixtures=fixtures,contract=dict(slotOrder='Validated Slot+f8 virtual68 (CD) executes before validated Slot+150 virtual70 (ChangeSkillUnit), then readiness/resource/passive work. A CD begun by later recovery has no second CD tick in the same Slot update.',actor='Active Actor+385 and validated Actor+170 dispatch SkillComponent virtual90 at3877238. The same original caller pass reaches the current valid slot before Actor suffix callbacks.',componentLoop='Base SkillComponent virtual90 dispatch reaches36842bc. Slot loop36843bc..440c visits handle array beginning+c0 with24-byte stride in forward order, validating generations before Slot virtual68. Specialized component overrides require their own admission.',expiry='Unpaused active unit SUBW remaining1c−ActorDelta; B.PL preserves active at exact0. Strictly negative invokes recovery virtual68. At3300 with delta3300 it remains active; delta3301 recovers.',firstPass='If AGE first-pass installation precedes this Actor/SkillComponent phase as admitted separately, newly active3300 unit receives the entire current ActorDelta here. Actor66 produces3234. This fixture does not independently establish AGE→Actor scheduling.'),emulation=dict(originalWholeBodies=['ActorRoot.Update38770c4','SkillComponent.Update36842bc','Slot.Update2faab84','SkillCD.Update2c47f20','ChangeSkillUnit.Update2c4d6b4'],preparedEndpoints=['Recovery virtual68 records prior values and installs explicit5000 CD/readyfalse; actual recovery and CD calculation pinned separately.','Actor unrelated component handles null; component48 subsystem and SkillComponent suffix endpoints inert; empty sentinel contexts and one valid slot. Readiness returnsfalse; no passive events installed; debug/feature/ready-notification endpoints inert.','CD owner null excludes rate and smart-overshoot paths; hero neutral rate and actual ready notifications are established by separate hero-cooldown-tick proof.']),limits=['Whole Actor and base SkillComponent bodies execute on prepared active actor, one valid slot and inert unrelated consumers. No live actor/controller/slot installation or observed update history.','No claim on specialized component overrides, reentrant callbacks or component order outside admitted ordinary path.','No Game edits; no rootAction duration or wall-clock equivalence inferred.'])
out=ROOT/'public/reference/native-combat/skill-slot-clock-order.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
