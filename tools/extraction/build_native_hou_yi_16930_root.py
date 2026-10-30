"""16930 root's own source/defaults/clock/CD/legacy clip; offline ARM only."""
import ast,json,struct
from unicorn import *
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
O=ROOT/'public/reference/native-combat';flight=json.loads((O/'hou-yi-16930-flight.json').read_bytes());root=next(p for p in flight['programs']if p['key']=='0f72e931bd67af13');assert len(root['tracks'])==20 and root['declaredDurationMs']==1200
props=lambda i:{p['name']:p['value']for p in root['tracks'][i]['events'][0]['properties']}
assert props(11)=={'targetId':0};assert root['tracks'][11]['eventFlags9']==0 and root['tracks'][18]['eventFlags9']==1
assert props(2)==dict(attackerId=0,forbidMove=True,forbidSkillAbort=True,delaySkillAbort=True)
assert props(3)==dict(attackerId=0,forbidMove=True,forbidSkillAbort=True,abortFilterSkill0=True,abortFilterSkill1=True,abortFilterSkill2=True,abortFilterSkill3=True,abortFilterMove=True,delaySkillAbort=True)
def func(path,name):
 s=(ROOT/'tools/extraction'/path).read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef)and n.name==name);return ast.get_source_segment(s,n)
exec(func('build_native_arthur_u1_cd_trigger.py','fixture'),globals());cd=[fixture(*a)for a in[(3,True,True,True),(3,True,True,False),(3,False,True,True),(3,True,False,True),(0,True,True,True)]]
s=func('build_native_arthur_silence.py','runner').replace('def runner(times,end=1250):','def runner(times,start,end):').replace('W(ev+0x34,end);W(action+0x120,end)','W(ev+0x30,start);W(ev+0x34,end-start);W(action+0x120,1200)');exec(s,globals());durations=[dict(track=i,start=start,end=end,**runner(times,start,end))for i,start,end in[(1,0,150),(2,0,350),(3,350,700),(4,0,700),(5,600,700)]for times in[[0],[1,150,151,350,351,600,601,700,701,1200],[701],[1200]]]
# Exact derived constructor stores, uninitialized bytes poison; no base constructor claimed.
def stores(start,end,regs={}):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[start&~4095,0x200000,0x10f4000]:u.mem_map(a,4096)
 u.mem_write(start,data(start,end-start));u.mem_write(0x200000,b'\xa5'*4096);u.reg_write(UC_ARM64_REG_X19,0x200000)
 for a,n in[(0x10f4260,8),(0x10f4ec8,8)]:u.mem_write(a,data(a,n))
 for reg,value in regs.items():u.reg_write(reg,value)
 u.emu_start(start,end,count=200);return bytes(u.mem_read(0x200000,256))
forbid=stores(0x36a1064,0x36a10cc);behavior=stores(0x28e2a3c,0x28e2a68)
anim=stores(0x28889b0,0x28889d8,{UC_ARM64_REG_X8:0x47c34f80,UC_ARM64_REG_D0:struct.unpack('<Q',(REF/'recovered/current-tutorial/angela-playanim-1028-b-layer-pair.bin').read_bytes())[0],UC_ARM64_REG_D1:struct.unpack('<Q',(REF/'recovered/current-tutorial/angela-playanim-1028-b-start-time-pair.bin').read_bytes())[0],UC_ARM64_REG_D2:0x3f8000003f800000,UC_ARM64_REG_Q3:0})
assert forbid[0xa4:0xd4]==bytes(0x30) and forbid[0xd5]==1;assert behavior[0x54]==1 and behavior[0x55:0x62]==bytes(13)
assert struct.unpack_from('<i',anim,0x64)[0]==1 and struct.unpack_from('<f',anim,0x78)[0]==1 and anim[0x90]==0 and anim[0x91]==1
clipfile=ROOT/'public/assets/native/heroes/source-animations/hou-yi-Spell3-4284a903d087d21d.json';clip=json.loads(clipfile.read_bytes());assert clip['legacy']and clip['selfClip']and clip['stop']==1.6000001430511475
# Whole original managed CalculateAnimPlaySpeed + exact direct getter callees.
mf=(REF/'recovered/libil2cpp-valid.so').open('rb');elf=ELFFile(mf);segs=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
def managed(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);mf.seek(a-s['p_vaddr']+s['p_offset']);return mf.read(n)
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);regions=[(0x5c5cc40,0xe0),(0x4ec1df4,0x10),(0x4ec1d14,0x10)];pages={a&~4095 for a,n in regions}|{0xe971000,0x100000,0x200000,0x300000}
for p in pages:u.mem_map(p,4096)
for a,n in regions:u.mem_write(a,managed(a,n))
for a,v in[(0xe971f18,0x4ec1df4),(0xe971e98,0x4ec1d14)]:u.mem_write(a,struct.pack('<Q',v))
f32=lambda n:struct.unpack('<f',struct.pack('<f',n))[0];animation=[]
for legacy in[False,True]:
 for candidate in[1,2,100]:
  b=bytearray(256);event=f32(f32(1200)*f32(.001));struct.pack_into('<5f',b,0x64,0,clip['stop'],event,candidate,candidate);u.mem_write(0x200000,bytes(b))
  for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,int(legacy)),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
  u.emu_start(0x5c5cc40,0x100000,count=300);speed=struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0)))[0];assert speed==(f32(f32(clip['stop'])/event)if legacy else 1)
  animation.append(dict(legacy=legacy,actionRatioCandidate=candidate,playSpeedCandidate=candidate,eventSeconds=event,speed=speed))
profile=dict(skillId=16930,rootDurationMs=1200,releaseTickMs=300,cacheUseTickMs=700,cooldownTrack=11,cooldownTarget=0,contextSlotC8Required=3,normalStopOnlyTrack18=False,forbidWindows=[[0,350],[350,700]],attackDirectionWindow=[0,150],cacheSkillWindow=[0,700],cacheMoveWindow=[600,700],animation=dict(clipName='Spell3',clipUrl='/assets/native/heroes/source-animations/'+clipfile.name,clipSha256=sha(clipfile.read_bytes()),clipSource=clip['source'],legacy=True,selfClip=True,clipStartSeconds=0,clipEndSeconds=clip['stop'],eventDurationMs=1200,playSpeed=1,speedRatio=1,loop=False,applyActionSpeed=False,defaultRequestedLayer=1,defaultCrossFade=f32(.1),ordinaryCrossFade=f32(.15),conditionalLegacySpeed=animation[-1]['speed']))
code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x36a1010,0xd8),(0x28e29ec,0x98),(0x2888924,0xd0),(0x2d1f39c,0x394),(0x28e4264,0x90),(0x2e2c8b0,0x268),(0x2e2cb24,0x524),(0x283cbcc,0x54),(0x2d25e6c,0x80)]]
p=dict(schemaVersion=1,scope='16930 own20-track root source, constructor defaults, prepared CD request and conditional exportedLegacy animation request. No installedFSM/cache/arbitration claim.',root=root,profile=profile,defaults=dict(forbidBytes=forbid.hex(),behaviorBytes=behavior.hex(),animationBytes=anim.hex(),qualification='Only original derived stores; poison unstored bytes retained. Animation D0/D1 use retained same-class constructor runtime pairs pinned in angela-s1-animation dependency; D2/Q3 initializer explicitly supplied.'),durationFixtures=durations,cooldownFixtures=cd,animationFixtures=animation,code=code,managedCode=[dict(rva=hex(a),length=n,bytesHex=managed(a,n).hex(),sha256=sha(managed(a,n)))for a,n in regions],dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['hou-yi-16930-flight','arthur-u1-cd-trigger','arthur-u1-actual-track-start','arthur-silence','arthur-silence-delayed-stop','angela-s1-animation']],limits=['Actual installed action rate is caller supplied; no contextC8zero or Arthur action producer alias.','CD omitted useSlotTypefalse chooses actual valid contextC8; exported prepared default requires3, no slot0 substitution. Actual CDStart/cache calculation and callbacks remain caller-owned.','Source movement/abort/delay contributions are not blanket skill silence. ForbidMoveRotate omittedfalse; effective movement/rotation arbitration/SetAttackDir input consumption remain unported.','SkillInputCacheDuration4/5 and SkillUseCacheTick13 authored requests retained, but omitted cache constructor defaults and actual saved-input/FSM/controller policy remain unclosed; helper does not invent queued casts.','Skin/avatar kind11 blacklist16911 track7, kind9 whitelist16911 track19 and filter6 skin16907 require caller-selected ordinary16900 path admission. Alternate layers/skins remain unported.','Legacy speed is conditional named managed legacy path with resolved clip length equal retained export; callback install/current native clip/state clock/crossfade/recovery unproved.','Root18 flags9=1 stays inactive in ordinaryStart under shared original Start loop. Stop/refund phase rootflag23a/reentrancy remain unported.','Duration fixtures execute original runner with record-only event callbacks/vector storage. Root clock/cleanup clamp remains explicit prepared composition.'],targetCalls=0)
out=O/'hou-yi-16930-root.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-hou-yi-16930-root-profile.ts').write_text('export const NATIVE_HOU_YI_16930_ROOT_SOURCE='+json.dumps(dict(url='/reference/native-combat/hou-yi-16930-root.json',sha256=digest))+' as const;\nexport const NATIVE_HOU_YI_16930_ROOT_PROFILE='+json.dumps(profile)+' as const;\n');print(digest,profile['animation']['conditionalLegacySpeed'])
