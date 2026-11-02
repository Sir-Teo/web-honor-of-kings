"""Exact ordinary Angela cache fields, source GlobalInfo and bounded original consumers."""
from pathlib import Path
import hashlib,json,struct
from native_angela_input_cache_fixture import CacheMachine,REGIONS,data,dis,p,rel,REF
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'public/reference/native-combat'
sha=lambda b:hashlib.sha256(b).hexdigest()
graph=json.loads((OUT/'skill-damage-types.json').read_bytes())
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json'
schema=next(c for c in json.loads(schemaPath.read_bytes())['classes']if c['eventClass']=='AGE::SkillInputCacheDuration')
fields={p['name']:p['nativeFieldOffset'] for p in schema['properties']}
assert {k:fields[k]for k in ['targetId','cacheSkill','cacheSkillList','cacheSkillListTimeBegin','maxCacheNum']}==dict(targetId=0x4c,cacheSkill=0x60,cacheSkillList=0x71,cacheSkillListTimeBegin=0x54,maxCacheNum=0x58)
roots=[]
for id,key,tick in [(14210,'b6dce0f3c45d047d',13),(14220,'358860a2070bc182',11)]:
 r=next(r for r in graph['programs']if r['key']==key);tracks=[t for t in r['tracks']if t['index']in [3,4,tick]]
 assert tracks[-1]['eventClass']=='AGE::SkillUseCacheTick'
 props=lambda t:{p['name']:p['value']for p in t['events'][0]['properties']}
 assert props(tracks[0])['cacheSkill'] and props(tracks[1])['cacheMove'] and props(tracks[-1])==dict(targetId=0)
 roots.append(dict(skillId=id,programKey=key,sourceSha256=r['sourceSha256'],tracks=tracks))
globalPath=REF/'volume-0/d35a73e1a13e5716.bin';raw=globalPath.read_bytes()
assert sha(raw)=='91b056762abba796ca2a39dee8eff6221b378cf592d8eef3911617a6e86dacc7'
rows=[]
for key,value in [(1197,2),(1198,5000)]:
 offsets=[o for o in range(152,len(raw)-7,8)if struct.unpack_from('<I',raw,o)[0]==key];assert len(offsets)==1;o=offsets[0]
 assert struct.unpack_from('<II',raw,o)==(key,value)
 rows.append(dict(key=key,value=value,sourceOffset=o,bytesHex=raw[o:o+8].hex()))
def case(name,steps):
 m=CacheMachine();trace=[]
 for s in steps:
  start=len(m.calls);getattr(m,s[0])(*s[1:]);trace.append(dict(operation=s[0],args=s[1:],after=m.inspect(),calls=m.calls[start:]))
 return dict(name=name,trace=trace)
fixtures=[
 case('S1 exact10 replaces then strict crossing appends; full list preserves old frames',[
  ['enter',14210,66],['store',2,1,66],['store',3,2,76],['store',2,3,77],['store',1,4,78],['leave',396],['use',396],['use',462]]),
 case('S2 default single frame always replaces',[
  ['enter',14220,66],['store',1,1,66],['store',3,2,132],['store',1,3,200],['leave',330],['use',330]]),
 case('not-ready first frame is removed without replaying the next one',[
  ['enter',14210,66],['store',2,1,132],['store',3,2,198],['leave',396],['use',396,False],['use',462,True]]),
 case('controller rejection still consumes one selected frame',[
  ['enter',14210,66],['store',2,1,132],['store',3,2,198],['leave',396],['use',396,True,False]]),
 case('expiry retains exact5000 and clears only after5000',[
  ['enter',14210,66],['store',2,1,132],['store',3,2,198],['leave',396],['use',5066],['use',5067]]),
 case('source Leave preserves frames for a later root cache Tick',[
  ['enter',14210,66],['store',2,1,132],['store',3,2,198],['leave',200],['enter',14220,266],['leave',596],['use',596]]),
 case('same-slot source row policy0 permits storing its command',[
  ['enter',14210,66],['store',1,1,132],['leave',396],['use',396,False]]),
 case('same frame handle is not appended twice',[
  ['enter',14210,66],['store',2,1,132],['store',2,1,198],['leave',396],['use',396]]),
]
assert fixtures[0]['trace'][2]['after']['tags']==[2]
assert fixtures[0]['trace'][4]['after']['tags']==[2,3]
assert fixtures[0]['trace'][5]['after']['enabled'] is False and fixtures[0]['trace'][5]['after']['tags']==[2,3]
assert fixtures[0]['trace'][6]['after']['tags']==[3] and fixtures[0]['trace'][7]['after']['tags']==[]
assert not any(c['kind']=='controller-replay'for c in fixtures[2]['trace'][4]['calls'])
assert fixtures[2]['trace'][4]['after']['tags']==[2]
assert fixtures[4]['trace'][4]['after']['tags']==[2] and fixtures[4]['trace'][5]['after']['tags']==[]
profile=dict(maxSkillFrames=2,expiryMs=5000,listBeginMs={'14210':10,'14220':None},ignoreCommonAttackMs={'14210':350,'14220':0})
# Original derived constructor stores, stopping before its next base callback.
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X19
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2890000,0x1000);u.mem_map(0x100000,0x1000)
u.mem_write(0x2890d90,data(0x2890d90,0x24));u.mem_write(0x100000,bytes([0xa5])*0x80);u.reg_write(UC_ARM64_REG_X19,0x100000)
u.emu_start(0x2890d90,0x2890db4,count=30)
defaults=bytes(u.mem_read(0x100000,0x80));assert struct.unpack_from('<i',defaults,0x4c)[0]==-1 and defaults[0x50:0x7b]==bytes(0x2b)
defaultProof=dict(startRva='0x2890d90',endExclusiveRva='0x2890db4',targetId=-1,maxCacheNum=0,allBoolFieldsFalse=True,
 dynamicMask77Through7aHex=defaults[0x77:0x7b].hex(),codeHex=data(0x2890d90,0x24).hex(),qualification='Exact derived stores only; untouched poison and later base callbacks are not claimed initialized.')
deps=['skill-damage-types','angela-s1-root','angela-s2-root','angela-voluntary-abort','basic-attack-amount']
doc=dict(schemaVersion=1,authority='Exact serialized ordinary Angela cache fields and source GlobalInfo rows, original ARM64 entered-duration/storage/controller-callback/cache-use fixtures. No native target calls or REA/live execution.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path='tools/extraction/native_angela_input_cache_fixture.py',sha256=sha((ROOT/'tools/extraction/native_angela_input_cache_fixture.py').read_bytes())),
 nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((OUT/f'{n}.json').read_bytes()))for n in deps],
 schemaSource=dict(path=str(schemaPath),sha256=sha(schemaPath.read_bytes()),selected=schema),roots=roots,
 globalInfo=dict(sourceKey=globalPath.stem,sourceSha256=sha(raw),rowStride=8,headerBytes=152,rows=rows,selection='Retained source table91/GlobalInfo wrapper selection; current overrides and live values1197/1198 are not observed.'),
 profile=profile,templateDefaultStores=defaultProof,code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['Controller callback35a6d84 uses actual3589b50→component3686a00→Slot2faa734→maskquery to test abort denial. With the admitted current maskfalse, it runs the original failed-command producer. Readiness/mana rejection alone is not this buffer admission.',
 'Selected Duration enter2b20808 sets cacheSkillDC and logical stampD8. S1 cacheSkillList sets F0=logicalNow+10; maxCacheNum remains0 and uses GlobalInfo1197=2. S2 omits list and uses ordinary single-frame replacement after normal preceding Leave clearsF0.',
 'Storage2c5faec replaces the single frame through exactF0. When F0nonzero and unsignedlogicalNow>F0 it appends, preserving earlier entries, until the selected limit. Full-list input does not evict old frames. Source callback handled=true is not proof a new frame was retained.',
 'Matching cache Duration Leave disablesDC and clearsF0/max/list-common option, but preserves stored skill frames/parameters. Parent interruption is not itself a command-list clear in this selected Leave consumer.',
 'Cache use2c60fec expires only when unsigned(logicalNow-D8)>GlobalInfo1198=5000. It chooses one frame in source order for defaultmask0, checks requested-slot readiness before controller replay, stamps nativeFrame5c and marksSkillParam50fromCache1 only for a ready replay.',
 'Not-ready and rejected-controller attempts remove only their selected slot entry and do not fall through to another frame in that same cache-use call. The selected frame stays in the list during the callback and is removed afterward. Free-point frame129/targetActor0 does not enter actor-target retargeting.'],
 limits=['Prepared matching event/typed-template consumers and valid current actor/component/cache/slot/Action references. Named schema and field/index association are retained; no new live typed maker/current cache instance is captured.',
 'Vector allocation/reference bookkeeping, slot lookup, successful ready-owner suffix (with ABI-preserving return), controller execution result, notifications and empty mutable observers are declared endpoints. Original whole duration/storage/cache-use/filter bodies execute; endpoint effects are not native allocation/lifetime or full command execution evidence.',
 'Only ordinary hero skill frames1/2/3, free point targetActor0, no common-attack/movement/immediate caches, no accuracy/force flags, no dynamic operand/method hooks, independent control-protection event writes, attached-unit recursion or callback reentrancy.',
 'Native pre-first-Action cache installation, actual controller/FrameSynchr ingress/publication, idle-FSM extra cache-use callers, actor-target repair, control protection and universal input/cancellation behavior remain separate joins. Default source globals can be overridden; the selected source-base profile is explicit.',
 'These fixtures do not establish physical-phone performance or complete Android12.1.1.6/rev5193994 gameplay parity.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=OUT/'angela-input-cache.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
dest=ROOT/'src/native-angela-input-cache-profile.ts';source='export const NATIVE_ANGELA_INPUT_CACHE_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-input-cache.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\nexport const NATIVE_ANGELA_INPUT_CACHE_PROFILE='+json.dumps(profile,separators=(',',':'))+' as const;\n';profileWritten=not dest.exists()or dest.read_text()!=source
if profileWritten:dest.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written)+int(profileWritten))))
