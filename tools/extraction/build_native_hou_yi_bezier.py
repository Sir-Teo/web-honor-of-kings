#!/usr/bin/env python3
"""Retained source + host-only ARM64 CBezier cubic fixtures; never calls the target."""
import hashlib,json,struct,sys,math,random,re
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'));from angela_death_static import read
sys.path.insert(0,str(ROOT/'tools/extraction'));from decode_age_actions import header
sha=lambda b:hashlib.sha256(b).hexdigest()
ns={'struct':struct,'math':math};script=(ROOT/'tools/extraction/build_native_skill_damage_profile.py').read_text();exec(script[script.index('def key'):script.index('queue=')],ns)
schemas={v['eventTypeHash']:v for v in json.loads((REF/'android-runtime/age-damage-schemas/schemas.json').read_text())['classes']}
programs=[]
for name in ['a4b11','a4b12','a4b11s1','a4b11s2','a4b11s3','a4b12s1','a4b12s2','a4b12s3']:
 logical='prefab_characters/prefab_hero/169_HouYi/skill/'+name;k=ns['key']('/RawAssets/Shared/'+logical+'.bytes');b=(REF/'volume-0'/f'{k}.bin').read_bytes();h=header(b);tracks=[]
 for t in h['tracks']:
  sc=schemas[t['typeHash']]
  if sc['eventClass']not in ['AGE::BezierBulletDuration','AGE::SpawnObjectDuration']:continue
  events=[]
  for e in t['events']:
   fields={}
   for p in e['properties']:
    f=sc['properties'][p['propertyIndex']];r=bytes.fromhex(p['rawHex']);assert r[0]in[0,1];fields[f['name']]={'reference':p.get('referenceName')}if r[0]else ns['value'](f['nativeValueTypeName'],r[1:])
   events.append({'startMs':e['startRaw'],'durationMs':e['durationRaw'],'fields':fields})
  tracks.append({'index':t['index'],'eventClass':sc['eventClass'],'kind':t['kind'],'skinOrAvatarIds':t.get('skinOrAvatarIds'),'conditions':t['conditions'],'events':events})
 programs.append({'name':name,'key':k,'sourceSha256':sha(b),'durationMs':h['durationRaw'],'tracks':tracks})
# Execute original instructions in a host Unicorn VM. Stop before unrelated world-cell conversion.
def execute(start,end,curve,n,d,coeff=False,ordinary=False):
 uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def install(a,b):
  for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if page not in mapped:uc.mem_map(page,4096);mapped.add(page)
  uc.mem_write(a,b)
 install(0x223a000,read(0x223a000,0x1000));install(0x4327000,read(0x4327000,0x1000));install(0x4befd60,struct.pack('<Q',0x4327730));install(0x60000000,bytes(0x4000));install(0x61000000,bytes(0x2000))
 if ordinary:
  for a,nbytes in [(0x2239000,0x1000),(0x4334000,0x2000),(0x434f000,0x1000),(0x3ff1000,0x1000)]:install(a,read(a,nbytes))
  for slot,target in [(0x4bf0328,0x4334f84),(0x4bf0348,0x4335124),(0x4bf02b8,0x4334ac0),(0x4bf13a0,0x434f9f0),(0x4bf13c8,0x434fc04),(0x4bca120,0x3ff1c24)]:install(slot,struct.pack('<Q',target))
  install(0x102ba50,struct.pack('<2q',0,1));install(0x4d51c40,struct.pack('<i',40960000))
  install(0x49b1870,struct.pack('<2Q',0x60001000,0x60001008));uc.mem_write(0x60001000,struct.pack('<2Q',0x62000000,0x62002000));install(0x62001000,struct.pack('<i',10000));install(0x62003000,struct.pack('<i',0))
 obj=0x60000000;sp=0x61001000;uc.reg_write(UC_ARM64_REG_SP,sp);uc.reg_write(UC_ARM64_REG_X0,obj);uc.reg_write(UC_ARM64_REG_X19,obj)
 uc.mem_write(obj+0x40,struct.pack('<3i',*curve['start']));uc.mem_write(obj+0x50,struct.pack('<3i',*curve['end']))
 if ordinary:
  uc.mem_write(obj+0x28,struct.pack('<i',curve['controlX']))
 elif coeff:
  uc.reg_write(UC_ARM64_REG_X21,curve['control1'][0]&0xffffffff);uc.reg_write(UC_ARM64_REG_X20,curve['control1'][2]&0xffffffff);uc.reg_write(UC_ARM64_REG_X9,curve['control2'][0]&0xffffffff);uc.reg_write(UC_ARM64_REG_X8,curve['control2'][2]&0xffffffff)
 else:
  uc.mem_write(obj+0x60,struct.pack('<3i',*curve['x']));uc.mem_write(obj+0x70,struct.pack('<3i',*curve['z']));uc.mem_write(obj+0xb8,b'\0');uc.mem_write(obj+0xc0,bytes(5));uc.mem_write(obj+0x100,struct.pack('<2q',n,d));uc.reg_write(UC_ARM64_REG_X1,obj+0x100)
 uc.hook_add(UC_HOOK_CODE,lambda u,a,s,_:u.emu_stop()if a==end else None);uc.emu_start(start,end+4,count=10000);assert uc.reg_read(UC_ARM64_REG_PC)==end
 return {'x':list(struct.unpack('<3i',uc.mem_read(obj+0x60,12))),'z':list(struct.unpack('<3i',uc.mem_read(obj+0x70,12)))}if coeff or ordinary else list(struct.unpack('<3i',uc.mem_read(sp-0x70+0x20,12)))
fixtures=[];rng=random.Random(16910)
cases=[([0,1700,0],[3000,1700,0],[0,0,12000],[0,0,12000]),([800,700,-4200],[-2200,700,-4200],[10000,100,-1000],[10000,100,-1000]),([0,-1,0],[-1001,-1,0],[0,3,9999],[0,3,9999])]
for _ in range(20):
 s=[rng.randint(-80000,80000)for _ in range(3)];e=[rng.randint(-80000,80000)for _ in range(3)];p=[s[i]+rng.randint(-3000,3000)for i in range(3)];cases.append((s,p,e,e))
for s,p,q,e in cases:
 curve={'start':s,'control1':p,'control2':q,'end':e};curve.update(execute(0x223a098,0x223a0f0,curve,0,1,True))
 for n,d in [(0,749),(1,749),(66,749),(333,749),(748,749),(749,749)]:fixtures.append({'curve':curve,'numerator':n,'denominator':d,'hostResult':execute(0x223a6cc,0x223adc8,curve,n,d)})
def clockFixture(distance,speed,requested):
 uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for addr,nbytes in [(0x2f00000,0x2000)]:uc.mem_map(addr,nbytes);uc.mem_write(addr,read(addr,nbytes))
 uc.mem_map(0x60000000,4096);uc.mem_map(0x61000000,4096);uc.mem_map(0x49af000,4096);obj=0x60000000
 uc.reg_write(UC_ARM64_REG_X19,obj);uc.reg_write(UC_ARM64_REG_SP,0x61000800);uc.mem_write(obj+0x30,struct.pack('<i',speed));uc.mem_write(obj+0x70,struct.pack('<i',distance))
 uc.emu_start(0x2f00d38,0x2f00e60,count=1000);duration=struct.unpack('<i',uc.mem_read(obj+0x6c,4))[0];entry=bool(uc.mem_read(obj+0x95,1)[0])
 uc.reg_write(UC_ARM64_REG_W21,requested)
 def stop(u,a,n,_):
  if a in [0x2f01b24,0x2f01cb4]:u.emu_stop()
 uc.hook_add(UC_HOOK_CODE,stop);uc.emu_start(0x2f01afc,0x2f01cb8,count=1000)
 arrival=entry or bool(uc.mem_read(obj+0x95,1)[0]);return {'initialHorizontalDistance':distance,'speed':speed,'requestedLocalMs':requested,'durationMs':duration,'arrived':arrival}
clockFixtures=[clockFixture(distance,speed,t)for distance in [0,1,999,11999,12000,21001]for speed in [14000,16000]for t in [0,66,749,750,751,1501]]
ordinaryFixtures=[]
for s,p,q,e in cases:
 for control in [3000,2000,1000,-3000,-2000,-1000]:
  c={'start':s,'end':e,'controlX':control};c.update(execute(0x2239b0c,0x223a0f0,c,0,1,ordinary=True));ordinaryFixtures.append(c)
capture=REF/'recovered/current-tutorial/hou-yi-s1-bezier-1028-d/schemas.json';captured=json.loads(capture.read_text());assert captured['stableUsedBytes'];lit=captured['literals'];assert captured['angle90']['multiplier']==40960000 and captured['angle90']['index']==1024 and [e['value']for e in captured['angle90']['entries']]==[10000,0];assert struct.unpack('<4i',bytes.fromhex(lit['0x102dd80']))[:3]==(0,0,0)
ranges=[(0x287b490,0xe0),(0x2effc9c,0x1620),(0x2f019b8,0x9d4),(0x2239b0c,0x604),(0x223a428,0x150),(0x223a6cc,0x76c),(0x4327730,0x3c),(0x4334f84,0x278),(0x223a574,0x158),(0x434fc04,0x60),(0x3ff1c24,0x20),(0x4334ac0,0x5c)]
proof={'schemaVersion':1,'source':'Android12.1.1.6 retained original instructions; host fixtures do not invoke the game','registeredFactoryCapture':{'path':str(capture),'sha256':sha(capture.read_bytes()),'stableUsedBytes':True,'classes':captured['classes'],'literals':lit},'dependencies':[{'url':'/reference/native-combat/movement-arithmetic.json','sha256':sha((ROOT/'public/reference/native-combat/movement-arithmetic.json').read_bytes())}],'factoryRoute':{'event':'39e2024→39e1f6c→49e4890/3a71834→3a71824→4a032b0/2f05a00; context atwrapper+38','template':'287b458→4a99880/287b44c→49ff9b0 RELA287b490','context':'vtable47614c8 b0→2f05810→2effc9c; d0→2f058ec→2f019b8; CBezier223a428→2239b0c; sample223a6cc'},'sourceCode':[{'rva':hex(a),'bytes':n,'sha256':sha(read(a,n)),'hex':read(a,n).hex()}for a,n in ranges],'programs':programs,'contract':{'preparedCubicKernelAdmitted':True,'wholeExtraArrowMotionAdmitted':False,'commonCellOrdinaryControlProducerAdmitted':True,'noAccelerationDefault':True,'parabolaDefault':False,'fourthControlDefault':False,'pathRotationDefault':0,'moveRotateAuthored':True,'constantSpeedDuration':'int32(trunc(initial horizontal integer chord length * 1000 / positive speed))','arrival':'initial duration==0 or requestedLocalMs>duration; endpoint equality alone does not set Process arrival','retarget':'with bFixEnd defaultfalse, changed destination refreshes endpoint/height and CBezier endpoint; original duration remains unchanged under no acceleration/no useMoveDistanceScale','ordinaryControls':'P1=start+lateralNormalized90*controlX/1000; P2=end. Native normalization and rational90degree rotation are ported under captured initialized table10000/0 at index1024; common-cell admission is caller-owned. ControlY/ControlZ/all InMoveDir defaults zero.','sampling':'Cubic x/z staged rational terms with int32 intermediate and int64 wrapped products; y linear. Explicit prepared controls only.','unadmitted':['Actor generation/current target and coordinate cell routing','Post-update block/end-point checks, target removal, callbacks and successful hit','Scheduler/child clocks and skin branch admission; runtime Bezier execution not observed']},'fixtures':fixtures,'ordinaryControlFixtures':ordinaryFixtures,'angle90':captured['angle90'],'clockFixtures':clockFixtures}
out=ROOT/'public/reference/native-combat/hou-yi-s1-bezier.json';out.write_text(json.dumps(proof,indent=2)+'\n')
module=ROOT/'src/native-hou-yi-bezier.ts';text=module.read_text();line="export const NATIVE_HOU_YI_BEZIER_SOURCE = { url: '/reference/native-combat/hou-yi-s1-bezier.json', sha256: '"+sha(out.read_bytes())+"' } as const;";text=re.sub(r"export const NATIVE_HOU_YI_BEZIER_SOURCE = .*?;\n",'',text);module.write_text(line+'\n'+text);print(out,sha(out.read_bytes()),len(fixtures))
