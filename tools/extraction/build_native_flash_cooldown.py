"""Offline Flash default context-slot request and neutral nonbasic CD clocks."""
from pathlib import Path
import ast, hashlib, json, struct, sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data, dis, rel, p
sha=lambda b:hashlib.sha256(b).hexdigest()
enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff

def function(path,name,newname,replacements=()):
    text=(ROOT/path).read_text()
    node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef) and n.name==name)
    text=ast.get_source_segment(text,node).replace('def '+name+'(', 'def '+newname+'(',1)
    for old,new in replacements:
        assert old in text,old
        text=text.replace(old,new)
    exec(text,globals())
    return globals()[newname]

trigger=function('tools/extraction/build_native_arthur_u1_cd_trigger.py','fixture','trigger')
start=function('tools/extraction/build_native_arthur_cd_start_arithmetic.py','fixture','start')
address=0x2c48304
code=data(address,0x5a0)
calculate=function('tools/extraction/build_native_skill_rank_cooldown.py','fixture','calculate',[
    ('def calculate(row,rank,flag36):','def calculate(row,rank,flag36,index):'),
    ('w(SLOT+0xa8,1)','w(SLOT+0xa8,index)')])
tick=function('tools/extraction/build_native_basic_attack_cd_state.py','fixture','tick',[
    ('def tick(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):','def tick(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0,index=6):'),
    ('(0x4a58000,0x1000)', '(0x4a58000,0x1000),(0x49af000,0x1000),(0x4ae9000,0x1000),(0x4b5d000,0x1000)'),
    ("put(slot+0x35,'<B',int(ready));", "put(slot+0x35,'<B',int(ready));put(slot+0xa8,'<I',index);"),
    ("entry={'tick':", "put(0x4ae9e38,'<Q',0x3000000);put(0x4b5dfb0,'<Q',0x3000000);put(0x4b5dfc0,'<Q',0x3000000);put(0x49afff0,'<Q',0x1002500);put(0x1002500,'<Q',0x1002600);put(0x1002600,'<Q',0x1002700);put(0x1002700+0x3e8,'<Q',0x1002800)\n entry={'tick':")])

source_path=ROOT/'public/reference/native-combat/flash-source.json'
source=json.loads(source_path.read_bytes())
root=source['roots'][0]
assert root['skillId']==80115 and root['configuredCooldownMs']==120000
table=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
row=table[root['source']['byteOffset']:root['source']['byteOffset']+1088]
assert struct.unpack_from('<i',row,0)[0]==80115
assert struct.unpack_from('<i',row,192)[0]==120000
request_cases=[trigger(index,cv,sv,ready) for index in [5,6,7,9] for cv,sv,ready in [(True,True,True),(True,True,False),(False,True,True),(True,False,True)]]
calculate_cases=[dict(slotIndex=index,**calculate(dict(skillId=80115,raw=row),rank,flag,index)) for index in [5,6,7,9] for rank in [1,2,6] for flag in [0,1]]
assert all(c['nativeCalculatedMs']==120000 for c in calculate_cases)
start_cases=[start(120000,*args) for args in [(0,0,0),(5000,66,0),(0,120000,0),(0,0,1000)]]
countdown_cases=[dict(slotIndex=index,**tick('tick',remaining,120000,120000,ready,delta,index=index)) for index in [6,9] for remaining,ready,delta in [(120000,False,66),(66,False,66),(65,False,66),(67,False,66),(0,False,0),(120000,True,1000)]]
dependencies=[source_path,ROOT/'public/reference/native-hud-layout/utility-bindings.json',ROOT/'public/reference/native-combat/arthur-u1-cd-trigger.json',ROOT/'public/reference/native-combat/arthur-cd-start-arithmetic.json',ROOT/'public/reference/native-combat/recovery-timing.json']
regions=[(0x28e4264,0x90),(0x2e2cb24,0x524),(0x2c48304,0x5a0),(0x2c48e40,0x158),(0x2c47f20,0x340)]
proof=dict(schemaVersion=1,authority='Original ARM64 host fixtures and exact Flash source row; configured practice selection, no active native slot observation.',
    generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
    nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),
    dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in dependencies],
    fixtureGenerators=[dict(path=str(f),sha256=sha((ROOT/f).read_bytes()))for f in [Path('tools/extraction/build_native_arthur_u1_cd_trigger.py'),Path('tools/extraction/build_native_arthur_cd_start_arithmetic.py'),Path('tools/extraction/build_native_skill_rank_cooldown.py'),Path('tools/extraction/build_native_basic_attack_cd_state.py')]],
    sourceRow=dict(skillId=80115,configuredCooldownMs=120000,bytesHex=row.hex(),sha256=sha(row),source=root['source']),
    requestFixtures=request_cases,calculatedFixtures=calculate_cases,startFixtures=start_cases,countdownFixtures=countdown_cases,
    code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],
    contract=dict(slot='Source self0 does not mean slot0. Omitted useSlotType=false resolves current SkillUseContext+c8. Explicit prepared indices5/6/7/9 select corresponding SkillComponent handle. No native Flash-specific constant slot is introduced.',
      request='Default ratio0, override0, elapsed0 and specifiedCfg0 request the existing cached cooldown; slotReady alone does not block the default repeated=false event.',
      baseline='Actual Flash1088B row gives120000ms under neutral nonbasic configuration, zero owner/optional modifiers and ranks1/2/6.',
      start='Default request starts full cached120000ms; positive ratios, elapsed and overrides obey original separate arithmetic fixtures.',
      countdown='Nonbasic ordinary countdown consumes effective integer Actor delta, including equality reaching ready. Already-ready slots remain unchanged.',
      reductions='GetCD2c48630..640 grants the special calculated-property contribution only to slot indices1..4. Other owner/CD/property contributions still exist for nonbasic slots. No universal Flash haste immunity or browser float-percent rule is inferred.'),
    limits=['Actual selected summoner skill and native initialization slot remain unobserved; default UI6->native6 plus hero recommendations do not prove selectedFlash->slot6.',
      'Prepared Map20011 source selection establishes Recovery5/Recall7; it does not supply Flash summoner selection.',
      'Neutral fixtures exclude owner/property/buff/cachedCD overrides, dynamic replacements, notifications and final acceptance callbacks.',
      '120000 is the configured neutral baseline, not a live observed remaining cooldown. No Game edits or native calls/writes/hooks/UI.'])
out=ROOT/'public/reference/native-combat/flash-cooldown.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
print(dict(path=str(out),requestCases=len(request_cases),calculatedCases=len(calculate_cases),startCases=len(start_cases),countdownCases=len(countdown_cases)))
