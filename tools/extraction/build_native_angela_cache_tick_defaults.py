"""Typed historical SkillUseCacheTick maker to exact source constructor defaults.

No live capture, native invocation, unqualified relocation override or movement
release semantics are inferred. The original whole Tick runs under those fields.
"""
from pathlib import Path
import hashlib,json,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
CAP=REF/'recovered/arthur-solo/skill-use-cache-makers-1029-ex'
sha=lambda b:hashlib.sha256(b).hexdigest()
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
summaryRaw=(CAP/'summary.json').read_bytes();summary=json.loads(summaryRaw)
assert sha(summaryRaw)=='f6eecb275b8688555eb1e15452502befdb79c9bf1814947db76f707543d6f775'
assert summary['stableUsedBytes'] and summary['usedMappingsEqual'] and not summary['changedRanges']
addendum=json.loads((CAP/'pt-load-addendum.json').read_bytes());assert addendum['summarySha256']==sha(summaryRaw)
receipts={r['name']:r for r in summary['receipts']};retained=[]
for r in summary['receipts']:
 b=(CAP/(r['name']+'.bin')).read_bytes();assert len(b)==r['length'] and sha(b)==r['sha256']
 if r['name'].endswith('-end'):assert b==(CAP/(r['name'][:-4]+'.bin')).read_bytes()
for rv,n in [(0x3c51e94,0x7c),(0x25cae60,0x6c)]:assert (CAP/('source-'+hex(rv)+'.bin')).read_bytes()==data(rv,n)
for c in summary['classes']:
 for suffix in ['descriptor','name','makers150-168']:
  name=c['name']+'-'+suffix;b=(CAP/(name+'.bin')).read_bytes()
  retained.append(dict(name=name,receipt=receipts[name],bytesHex=b.hex()))
 head=(CAP/(c['name']+'-descriptor.bin')).read_bytes()
 name=(CAP/(c['name']+'-name.bin')).read_bytes().split(b'\0')[0].decode()
 assert name==c['name'] and struct.unpack_from('<I',head,24)[0]==int(c['hash'],16)
 makers=(CAP/(c['name']+'-makers150-168.bin')).read_bytes()
 assert [hex(q(makers,o)-int(summary['bias'],16))if q(makers,o)else None for o in [0,8,16,24]]==c['makers']
for name in ['class-registry-global','class-registry-header']:
 b=(CAP/(name+'.bin')).read_bytes();retained.append(dict(name=name,receipt=receipts[name],bytesHex=b.hex()))
for index in sorted({i for c in summary['classes']for i in c['registryPath']}):
 name='registry-row-'+str(index);b=(CAP/(name+'.bin')).read_bytes()
 retained.append(dict(name=name,receipt=receipts[name],bytesHex=b.hex()))
template=next(c for c in summary['classes']if c['name']=='AGETemplate::SkillUseCacheTick')
assert template['makers']==['0x28e9d44','0x28e9d5c',None,None]
assert rel[0x4a9fb30]==0x28e9d38 and rel[0x49fec00]==0x28e9d7c
sourcePath=ROOT/'public/reference/native-combat/angela-move-cache.json';source=json.loads(sourcePath.read_bytes())
cachePath=ROOT/'public/reference/native-combat/angela-input-cache.json'
REGIONS=[('whole typed default maker thunk',0x28e9d44,0xc),('whole placement bridge thunk',0x28e9d38,0xc),
 ('whole generic placement bridge',0x1f6beec,0x30),('whole selected template constructor',0x28e9d7c,0x8c)]
DEFAULTS=dict(targetId=-1,useSkillFlag=0,excuteRotation=False,excuteMoveCmd=True,excuteCommonAtk=False,onlyExecImmediateSkill=False,useChargingCache=False,dynamicMask=0)

def machine():
 m=CacheMachine()
 for c in source['code']:m.put(int(c['rva'],16),bytes.fromhex(c['bytesHex']))
 for _,a,n in REGIONS:m.put(a,data(a,n))
 m.q(0x4a9fb30,rel[0x4a9fb30]);m.q(0x49fec00,rel[0x49fec00])
 m.q(0x4aaec68,rel[0x4aaec68]);m.q(0x4ac74b8,rel[0x4ac74b8])
 # Original constructor relocation callback can install runtime field records.
 # The selected source-base literal defaults declare that hook an identity.
 m.put(0x1f6be8c,bytes.fromhex('c0035fd6'))
 obj=0x1031000;event=0x1030000;m.put(event,bytes(0x2000));m.put(obj,bytes([0xa5])*0x80)
 m.q(event+0x10,obj);calls=[]
 def hook(u,a,n,_):
  if a==0x1f6be8c:calls.append(dict(kind='identity-constructor-relocation-endpoint'))
  elif a==0x2c60fec:calls.append(dict(kind='native-cache-use',flags=[u.reg_read(UC_ARM64_REG_X0+i)for i in range(2,7)]))
 m.u.hook_add(UC_HOOK_CODE,hook);m.run(0x28e9d44,[obj]);assert m.u.reg_read(UC_ARM64_REG_X0)==obj
 fields=lambda:dict(targetId=struct.unpack('<i',m.u.mem_read(obj+0x48,4))[0],useSkillFlag=m.rw(obj+0x4c),
  **{name:bool(m.u.mem_read(obj+off,1)[0])for name,off in [('excuteRotation',0x50),('excuteMoveCmd',0x51),('excuteCommonAtk',0x52),('onlyExecImmediateSkill',0x53),('useChargingCache',0x54)]},dynamicMask=m.u.mem_read(obj+0x55,1)[0])
 assert fields()==DEFAULTS and m.rq(obj)==0x4664fc8 and m.rq(obj+0x40)==obj+0x55
 ctor=dict(fields=fields(),compiledVtable=hex(m.rq(obj)),dynamicMaskRelativeOffset=m.rq(obj+0x40)-obj,calls=list(calls))
 return m,obj,event,calls,fields,ctor

def fixture(skill,kind):
 m,obj,event,calls,fields,ctor=machine();m.enter(skill,66)
 slot=2 if skill==14210 else 1
 if kind!='empty':m.store(slot,7,132)
 m.leave(396 if skill==14210 else 330);m.ready=kind!='unready';m.accept=kind!='rejected'
 # Authored Q/E cache Tick overrides only targetId=0. No bool is written here.
 m.w(obj+0x48,0);assert fields()==dict(DEFAULTS,targetId=0)
 calls.clear();m.calls=[];m.run(0x2a6c8a8,[event,m.actionHandle])
 assert calls==[dict(kind='native-cache-use',flags=[0,1,0,0,0])]
 replay=[c for c in m.calls if c['kind']=='controller-replay']
 assert len(replay)==int(kind not in ['empty','unready'])
 assert m.inspect()['slots']==[]
 return dict(skillId=skill,kind=kind,sourceOverrides=dict(targetId=0),effectiveFields=fields(),nativeCalls=list(calls),controllerCalls=m.calls,after=m.inspect(),constructor=ctor)

# Execute just the own derived stores against poison, stopping before a base hook.
m=CacheMachine();obj=0x1031000;m.put(obj,bytes([0xa5])*0x80);m.put(0x28e9dcc,data(0x28e9dcc,0x24))
m.u.reg_write(UC_ARM64_REG_X19,obj);m.u.emu_start(0x28e9dcc,0x28e9df0,count=32);assert m.u.reg_read(UC_ARM64_REG_PC)==0x28e9df0
ownBytes=bytes(m.u.mem_read(obj+0x48,14));assert ownBytes==bytes.fromhex('ffffffff00000000000100000000')
assert bytes(m.u.mem_read(obj+0x56,0x2a))==bytes([0xa5])*0x2a
fixtures=[fixture(s,k)for s in [14210,14220]for k in ['empty','ready','unready','rejected']]
roots=[]
for r in json.loads(cachePath.read_bytes())['roots']:
 tick=next(t for t in r['tracks']if t['eventClass']=='AGE::SkillUseCacheTick')
 assert tick['events'][0]['properties'][0]['name']=='targetId' and len(tick['events'][0]['properties'])==1
 roots.append(dict(skillId=r['skillId'],track=tick))
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-cache-tick-defaults-v1',scope='Historical exact typed maker binding, original placement/constructor own stores and whole Q/E cache Tick under source-base defaults. No new native process/capture or REA invocation.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/'+str(d.relative_to(ROOT/'public')),sha256=sha(d.read_bytes()))for d in [sourcePath,cachePath]],
 typedMakerCapture=dict(directory=str(CAP),summarySha256=sha(summaryRaw),summary={k:v for k,v in summary.items()if k!='receipts'},ptLoadAddendumSha256=sha((CAP/'pt-load-addendum.json').read_bytes()),retained=retained,qualification='October29 metadata endpoint, host HOU169 paused; shared class identity only, not a current Angela cast/template instance. Sequential equality is not atomicity.'),
 pointerJoins={hex(a):hex(rel[a])for a in [0x4a9fb30,0x49fec00,0x4aaec68,0x4ac74b8]},
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],
 ownDerivedStores=dict(start='0x28e9dcc',stopBefore='0x28e9df0',relative48Through55BytesHex=ownBytes.hex(),followingPoisonUntouched=True,fields=DEFAULTS),
 defaults=DEFAULTS,roots=roots,fixtures=fixtures,
 contract=['The preserved typed registry binds AGETemplate::SkillUseCacheTick to maker15028e9d44. Actual thunk4a9fb30→28e9d38→1f6beec uses callback49fec00→28e9d7c. Source own stores set move=true, rotation/common/immediate/charging=false, skill mask0 and target-1.',
 'Own derived stores execute against poison before a base callback. Whole original typed placement and constructor also execute under an explicit identity relocation endpoint; no current runtime override is inferred.',
 'Both ordinary source cache Ticks override only targetId0. Whole original Tick2a6c8a8 calls actual cache use2c60fec with flags0/1/0/0/0. Empty, ready, unready and rejected-controller cases preserve the existing source skill-frame attempt/removal behavior with no stored movement frame.'],
 limits=['The capture authenticates its October29 metadata endpoint, not present publication. Current relocation-table field overrides, different constructors/providers, dynamic operands and loaded template instances remain unobserved.',
 'No move frame is supplied in the default Tick fixtures. Independent explicitly prepared movement fixtures establish move-state priority, while release/stop routing, D6 processing, complete controller acceptance and cached-tap Game integration remain separate.',
 'No runtime performance or physical-phone claim; full Android12.1.1.6/rev5193994 parity is incomplete.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-cache-tick-defaults.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
