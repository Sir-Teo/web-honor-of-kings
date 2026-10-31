"""Original ARM64 Recovery duration, periodic, HP request and slot5 clocks.

Every original helper runs offline over explicit inputs. Render publication,
property getters, final heal hooks and skill-slot notification effects remain
separate from these admitted arithmetic and clock paths.
"""
from pathlib import Path
import ast
import hashlib
import json
import struct
import sys
from unicorn import *
from unicorn.arm64_const import *

ROOT=Path(__file__).resolve().parents[2]
ref=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(ref/'recovered/angela-s3-particle-transform'))
from core_code import data as raw, rel as rels, dis
data=raw
sha=lambda b:hashlib.sha256(b).hexdigest()

def function(path,name,namespace,replace=()):
 s=(ROOT/path).read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef)and n.name==name)
 source=ast.get_source_segment(s,n)
 for a,b in replace:
  assert a in source,(name,a)
  source=source.replace(a,b)
 exec(compile(source,str(path),'exec'),namespace)
 return namespace[ast.parse(source).body[0].name]

amount=function(Path('tools/extraction/build_native_arthur_s1_combat.py'),'percent_fixture',globals())
amounts=[amount(h,0,mode=mode,flat=param) for h in [0,1,19,20,99,3328,3628,7000,20000,2147483647] for mode,param in [(0,106),(1,5)]]

# Execute original duration setter with the real distinct action/event lengths.
set_duration=function(Path('tools/extraction/build_native_angela_s2_initial_control.py'),'setduration',globals(),[
 ('def setduration(value):','def setduration(value,authored,event_span):'),
 ('W(A+0x120,1500)','W(A+0x120,authored)'),('W(E+0x34,1500)','W(E+0x34,event_span)')])
durations=[dict(authoredActionMs=a,authoredEventMs=e,result=set_duration(5000,a,e)) for a,e in [(3000,3000),(10000,9966)]]
assert [f['result']['eventDuration']for f in durations]==[5000,4983]

# Generalize the existing original full periodic fixture's supplied frequency
# only. A render=true event executes the same phase worker before entering the
# separate cosmetic branch; the latter is stopped at its existing epilogue.
periodic=function(Path('tools/extraction/native_arthur_passive_fixtures.py'),'periodic',globals(),[
 ('def periodic(times,accurate=False):','def periodic(times,accurate=False,render=False):'),
 ('W(E+0x9c,2000)','W(E+0x9c,1000)'),
 ("Q(E+0x10,T);u.mem_write(T+0x58,bytes([int(accurate)]));", "Q(E+0x10,T);u.mem_write(T+0x58,bytes([int(accurate)]));u.mem_write(T+0x59,bytes([int(render)]));"),
 ('if a==INIT:', "if a==0x2eaf75c:c.reg_write(UC_ARM64_REG_PC,0x2eb0250)\n  elif a==0x2eb1060:c.reg_write(UC_ARM64_REG_PC,0x2eb1b54)\n  elif a==INIT:")])
traces=[]
for render in [False,True]:
 for times in [[0,999,1000,1000,2056,2999,3056,4983,5000],[66*i for i in range(1,77)],[5000,5000,6000]]:
  traces.append(dict(renderFlag=render,relativeTimes=times,observations=periodic(times,render=render)))
assert traces[0]['observations']==traces[3]['observations']

# Full nonbasic slot5 countdown, with actual original arithmetic/encoded stores.
# Slot notifications and config-ID getter are supplied without side effects.
enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
tick=function(Path('tools/extraction/build_native_basic_attack_cd_state.py'),'fixture',globals(),[
 ('def fixture(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):','def cooldown_fixture(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):'),
 ('(0x4a58000,0x1000)', '(0x4a58000,0x1000),(0x49af000,0x1000),(0x4ae9000,0x1000),(0x4b5d000,0x1000)'),
 ("put(slot+0x35,'<B',int(ready));", "put(slot+0x35,'<B',int(ready));put(slot+0xa8,'<I',5);"),
 ("entry={'tick':", "put(0x4ae9e38,'<Q',0x3000000);put(0x4b5dfb0,'<Q',0x3000000);put(0x4b5dfc0,'<Q',0x3000000);put(0x49afff0,'<Q',0x1002500);put(0x1002500,'<Q',0x1002600);put(0x1002600,'<Q',0x1002700);put(0x1002700+0x3e8,'<Q',0x1002800)\n entry={'tick':")])
cooldowns=[cooldown_fixture('tick',n,30000,30000,ready,dt) for n,ready,dt in [(30000,False,66),(66,False,66),(65,False,66),(67,False,66),(0,False,0),(100,True,1000)]]

source_path=ROOT/'public/reference/native-combat/recovery-source.json'
source=json.loads(source_path.read_bytes())
combines=json.loads((ref/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']
combine_raw=(ref/'volume-0'/(combines['sourceKey']+'.bin')).read_bytes()
assert sha(combine_raw)==combines['sourceSha256']
base_duration=function(Path('tools/extraction/build_native_angela_s2_initial_control.py'),'duration',globals())
base_durations=[]
for ident in [90000,900009,90019]:
 i=next(i for i,r in enumerate(combines['rows'])if r['iCfgID']==ident)
 row=combine_raw[152+i*1048:152+(i+1)*1048]
 base_durations.append(dict(combineId=ident,calculatedDurationMs=base_duration()))
assert all(r['calculatedDurationMs']==5000 for r in base_durations)

regions=[(0x36af39c,0x25c),(0x2d27844,0x314),(0x28871a4,0x84),(0x2eae33c,0x68),
 (0x2eaf650,0xcd8),(0x2eb0f6c,0xcdc),(0x412aeb4,0xac),(0x4131e60,0x74),
 (0x2fea76c,0x220),(0x2fea98c,0x378),(0x2ff164c,0x14c),(0x2c47f20,0x340)]
out=ROOT/'public/reference/native-combat/recovery-timing.json'
proof=dict(schemaVersion=1,scope='Literal Recovery source HP requests, rescaled periodic windows and prepared nonbasic countdown; no live effective mode or full heal pipeline.',
 dependencies=[dict(path=str(source_path.relative_to(ROOT)),sha256=sha(source_path.read_bytes()))],
 helper=dict(path='src/native-recovery-timing.ts',sha256=sha((ROOT/'src/native-recovery-timing.ts').read_bytes())),
 generator=dict(path='tools/extraction/build_native_recovery_timing.py',sha256=sha(Path(__file__).read_bytes())),
 amountFixtures=amounts,durationFixtures=durations,baseDurationFixtures=base_durations,periodicFixtures=traces,cooldownFixtures=cooldowns,
 code=[dict(rva=hex(a),length=n,bytesHex=raw(a,n).hex(),sha256=sha(raw(a,n)),assembly=dis(a,n))for a,n in regions],
 findings=['Type3 flat0/106 produces106 before modifiers; mode1/5 produces trunc(maxHP*5/100), with64bit product.',
 'Configured Buff duration5000 rescales ordinary full3000 event to5000; Heal3E1 duration9966 within10000 action rescales to4983.',
 'Periodic BaseEnter dispatches phase0; Update frequency1000 with accurateTimingfalse resets accumulator0, emits at most once, and discards overshoot.',
 'bOpenClientRender controls a separate post-worker cosmetic path; phase0/1 functional dispatch precedes it for both render values.',
 'Nonbasic slot5 ordinary countdown uses integer effective Actor delta, <=0 ready, and preserves already-ready slots.'],
 limits=['Native active variant90000/90003 selection remains unobserved.',
 'Duration setter fixtures admit valid enabled Duration objects and scalable start/duration virtuals; actual selected template/context overrides remain caller admissions.',
 'Periodic fixtures supply original initializer result frequency1000 and eligibilitytrue; functional worker records its phase. Cosmetic branches are skipped only after mandatory functional dispatch.',
 'Amount fixtures supply target maxHP and neutral optional contributions; final heal bonuses/reductions/permissions and HP commit are not reconstructed.',
 'Countdown fixtures have valid slot5 and no rate owner, special flags or notification effects; full live cache/haste/event publication remains unbound.',
 'No native calls, memory writes or UI actions.'])
out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),amountFixtures=len(amounts),periodicTraces=len(traces))))
