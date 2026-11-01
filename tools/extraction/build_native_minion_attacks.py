"""Recover selected lane attack programs, source slot mapping and compact runtime inputs."""
from pathlib import Path
import collections,hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(ROOT/'tools/extraction'));sys.path.insert(0,str(REF/'recovered'))
from decode_age_actions import header
from angela_death_static import read,p as binary
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
def normalized(path):return path.removesuffix('.xml').removesuffix('.bytes')
def value(typ,b):
 if typ in ['int32','uint32','float','bool']:return struct.unpack('<'+{'int32':'i','uint32':'I','float':'f','bool':'?'}[typ],b)[0]
 if typ=='StringId':assert struct.unpack_from('<I',b)[0]==len(b)-4;return b[4:].decode()
 if typ in ['VInt3','Vector3','Quaternion']:return list(struct.unpack('<'+{'VInt3':'3i','Vector3':'3f','Quaternion':'4f'}[typ],b))
 return {'nativeType':typ,'rawHex':b.hex()}
skillTable=json.loads((REF/'recovered/tdr-decoded-candidates.json').read_bytes())['ResSkillCfgInfo'];skills={r['iCfgID']:r for r in skillTable['rows']};skillBytes=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();assert sha(skillBytes)==skillTable['sourceSha256']=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
combineTable=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];combines={r['iCfgID']:r for r in combineTable['rows']};combineBytes=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(combineBytes)==combineTable['sourceSha256']=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
layoutPath=REF/'recovered/boot-effect-layout.json';layout=json.loads(layoutPath.read_bytes())['layouts'][0]['fields']
offsetPath=REF/'android-runtime/boot-skillcombine-field-offsets.bin';offsetBytes=offsetPath.read_bytes();offsetReceipt=json.loads(offsetPath.with_suffix('.bin.json').read_bytes());assert sha(offsetBytes)==offsetReceipt['sha256']
registered=struct.unpack('<101i',offsetBytes);assert all(registered[i+3]-f['offset']==8 for i,f in enumerate(layout));combineOffsets={f['name']:f['offset']for f in layout}
skillOffsetPath=ROOT/'public/reference/native-roster/field-offset-validation.json';skillFields=next(t for t in json.loads(skillOffsetPath.read_bytes())['types']if t['type']=='ResSkillCfgInfo')['fields'];skillOffsets={f['field']:f['tdrOffset']for f in skillFields}
sourceRows=[]
def bound_row(table,blob,sid,stride,offsets,names):
 index=next(i for i,r in enumerate(table['rows'])if r['iCfgID']==sid);row=table['rows'][index];start=152+index*stride;raw=blob[start:start+stride];assert struct.unpack_from('<i',raw)[0]==sid
 for name in names:
  value=row[name];offset=offsets[name]
  if isinstance(value,dict):
   assert struct.unpack_from('<Q',raw,offset)[0]==int(value['idHex'],16);assert ((int(value['idHex'],16)>>40)&0xffffff)*4==value['dictionaryOffset'];text=value['text'].encode();pos=value['dictionaryOffset'];assert blob[pos+8:pos+8+len(text)+1]==text+b'\x00'
  else:
   size=1 if name.startswith('b')else 4;assert int.from_bytes(raw[offset:offset+size],'little',signed=size==4)==value
 sourceRows.append(dict(tableKey=table['sourceKey'],id=sid,rowIndex=index,byteOffset=start,bytesHex=raw.hex(),sha256=sha(raw),fieldOffsets={n:offsets[n]for n in names}));return row,raw
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json';schemas={r['eventTypeHash']:r for r in json.loads(schemaPath.read_bytes())['classes']}
metrics=json.loads((ROOT/'public/reference/native-combat/attack-metric-profile.json').read_bytes());units={k:r['basicSkill']['id']for k,r in metrics['minions'].items()};assert len(units)==31 and set(units.values())=={10010,10012,10020,100121,100145,1001451}
usedSkills=set(units.values());usedCombines=set();queue=collections.deque(skills[i]['strIdPrefab']['text']for i in sorted(usedSkills));programs={}
while queue:
 logical=normalized(queue.popleft());k=key('/RawAssets/Shared/'+logical+'.bytes')
 if k in programs:continue
 assert len(programs)<24;raw=(REF/'volume-0'/(k+'.bin')).read_bytes();h=header(raw);tracks=[]
 for t in h['tracks']:
  schema=schemas.get(t['typeHash']);events=[]
  for ev in t['events']:
   props=[]
   for pr in ev['properties']:
    b=bytes.fromhex(pr['rawHex']);field=schema['properties'][pr['propertyIndex']]if schema else None
    val={'reference':pr['referenceName']}if b[0]else value(field['nativeValueTypeName'],b[1:])if field else {'rawHex':b[1:].hex()}
    name=field['name']if field else str(pr['propertyIndex']);props.append(dict(name=name,value=val,sourceByteOffset=pr['byteOffset'],rawHex=pr['rawHex']))
    if name=='ActionName'and isinstance(val,str):queue.append(val)
    if name in ['changeSkillID','recoverSkillID']and isinstance(val,int)and val:
     assert val in skills;usedSkills.add(val);queue.append(skills[val]['strIdPrefab']['text'])
    if 'SkillCombine'in name and isinstance(val,int)and val:
     assert val in combines;usedCombines.add(val);queue.append(combines[val]['strIdPrefab']['text'])
   events.append(dict(startMs=ev['startRaw'],durationMs=ev['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],typeHash=t['typeHash'],eventClass=schema['eventClass']if schema else None,enabled=t['enabled'],kind=t['kind'],conditions=t['conditions'],flags=t['flags'],skinOrAvatarIds=t.get('skinOrAvatarIds'),events=events))
 programs[k]=dict(logicalPath=logical,key=k,sourceSha256=sha(raw),bytesHex=raw.hex(),declaredDurationMs=h['durationRaw'],flags=h['flags'],tracks=tracks)
def prog(path):return programs[key('/RawAssets/Shared/'+normalized(path)+'.bytes')]
def event(t):assert len(t['events'])==1;v=t['events'][0];return v,{p['name']:p['value']for p in v['properties']}
roots={}
for sid in sorted(usedSkills):
 row,_=bound_row(skillTable,skillBytes,sid,1088,skillOffsets,['strIdPrefab','iCoolDown','iCoolDownGrowth','bAgeImmeExcute','bAtkSpeedNoInfluenceCD','iMaxAttackDistance']);pr=prog(row['strIdPrefab']['text']);events=[(t,*event(t))for t in pr['tracks']if t['enabled']]
 assert row['iCoolDown']==row['iCoolDownGrowth']==row['bAgeImmeExcute']==0
 release=[(t,e,p)for t,e,p in events if t['eventClass']in ['AGE::HitTriggerTick','AGE::SpawnBulletTick']];assert len(release)==1
 t,e,p=release[0];assert not t['conditions']and t['kind']==0
 animation=[(t,e,p)for t,e,p in events if t['eventClass']=='AGE::PlayAnimDuration'];changes=[dict(startMs=e['startMs'],conditions=t['conditions'],nextSkillId=p['changeSkillID'],recoverSkillId=p['recoverSkillID'],effectTimeMs=p['effectTime'])for t,e,p in events if t['eventClass']=='AGE::ChangeSkillTriggerTick']
 child=None
 if t['eventClass']=='AGE::SpawnBulletTick':
  ch=prog(p['ActionName']);ce=[(t,*event(t))for t in ch['tracks']if t['enabled']];spawn=next((t,e,p)for t,e,p in ce if t['eventClass']=='AGE::SpawnObjectDuration');move=next((t,e,p)for t,e,p in ce if t['eventClass']=='AGE::MoveBulletDuration');hit=next((t,e,p)for t,e,p in ce if t['eventClass']=='AGE::HitTriggerTick');assert move[2]['targetId']==2 and move[2]['destId']==1 and move[1]['startMs']==0 and hit[0]['conditions']==[dict(id=move[0]['index'],value=True)]
  for forbidden in ['acceleration','gravity','MoveType','bTargetPrecisePosition']:assert forbidden not in move[2]
  child=dict(programKey=ch['key'],durationMs=ch['declaredDurationMs'],moveEndMs=move[1]['durationMs'],velocityRaw=move[2]['velocity'],translationRaw=spawn[2]['translation'],combineId=hit[2]['TargetSkillCombine_1'])
 else:assert p['triggerId']==1
 roots[sid]=dict(skillId=sid,programKey=pr['key'],durationMs=pr['declaredDurationMs'],releaseMs=e['startMs'],combineId=p.get('TargetSkillCombine_1'),projectile=child,animations=[dict(clipName=p['clipName'],speedRatio=p.get('speedRatio',1),durationMs=e['durationMs'],conditions=t['conditions'])for t,e,p in animation],changes=changes,skillFields={n:row[n]for n in ['iCoolDown','iCoolDownGrowth','bAgeImmeExcute','bAtkSpeedNoInfluenceCD','iMaxAttackDistance']})
compactCombines={}
for cid in sorted(usedCombines):
 row,raw=bound_row(combineTable,combineBytes,cid,1048,combineOffsets,['strIdPrefab','bAgeImmeExcute','iDuration']);pr=prog(row['strIdPrefab']['text']);instant=[(t,*event(t))for t in pr['tracks']if t['enabled']and t['eventClass']=='AGE::SkillFuncInstant'];assert len(instant)==1
 t,ev,p=instant[0];assert not p and not t['conditions']and ev['startMs']==0
 array=row['astSkillFuncInfo_bytes'];serialized=b''
 for f in array['elements']:
  serialized+=struct.pack('<h2xI',f['nSkillFuncType'],f['dwSkillFuncFreq'])
  for name in ['astSkillFuncParam_bytes','astSkillFuncGroup_bytes','astSkillFuncExtraParam_bytes']:
   values=[p['iParam']for p in f[name]['elements']];data=struct.pack('<'+'i'*len(values),*values);assert data.hex()==f[name]['hex'];serialized+=data
 assert serialized.hex()==array['hex'];off=combineOffsets['astSkillFuncInfo_bytes'];assert raw[off:off+len(serialized)]==serialized
 functions=[f for f in row['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']!=-1];assert len(functions)==1;f=functions[0];params=[p['iParam']for p in f['astSkillFuncParam_bytes']['elements']];growth=[p['iParam']for p in f['astSkillFuncGroup_bytes']['elements']];assert f['nSkillFuncType']==0 and params==[0,0,10000]+[0]*16 and growth==[0]*19 and row['bAgeImmeExcute']==0 and f['astSkillFuncExtraParam_bytes']['hex']=='00'*16
 compactCombines[cid]=dict(programKey=pr['key'],durationMs=pr['declaredDurationMs'],immediate=0,tickMs=0,physicalADBasis=10000)
# Original comparator with original jump table, no external calls or stubs.
jumpProof=json.loads((ROOT/'public/reference/native-combat/angela-s2-passive-mark-gate.json').read_bytes());jump=bytes.fromhex(jumpProof['operator']['jumpBytesHex']);assert sha(jump)==jumpProof['captures']['s2-filter-comparator-jump']['receipt']['sha256']
fixtures=[]
for op in [2,4]:
 for sample in range(10):
  u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
  for page in [0x22cd000,0x10f8000,0x100000]:u.mem_map(page,4096)
  u.mem_write(0x22cd330,read(0x22cd330,0x90));u.mem_write(0x10f8ac5,jump);u.mem_write(0x100000,struct.pack('<2i',sample,7))
  for r,v in [(UC_ARM64_REG_W0,op),(UC_ARM64_REG_X1,0x100000),(UC_ARM64_REG_X2,0x100004),(UC_ARM64_REG_LR,0x100100)]:u.reg_write(r,v)
  u.emu_start(0x22cd330,0x100100,count=50);result=bool(u.reg_read(UC_ARM64_REG_W0));assert result==(sample<=7 if op==2 else sample>7);fixtures.append(dict(operator=op,sample=sample,threshold=7,result=result))
deps=[]
for path in ['native-combat/attack-metric-profile.json','native-entities/minion-stat-profile.json','native-combat/basic-attack-cycle.json','native-combat/basic-attack-lifecycle.json','native-combat/basic-attack-destination.json','native-combat/angela-s1-trajectory.json','native-combat/angela-s1-spawn-space.json','native-combat/angela-s1-spawn-context.json','native-combat/angela-s2-passive-mark-gate.json','native-combat/child-action-startup.json','native-equipment/boot-effects.json','native-roster/field-offset-validation.json','native-combat/structure-hurt-actions.json']:
 f=ROOT/'public/reference'/path
 assert f.exists(),f
 deps.append(dict(url='/reference/'+path,sha256=sha(f.read_bytes())))
proof=dict(schemaVersion=1,codeVersion='12.1.1.6',binarySha256=sha(binary.read_bytes()),scope='Selected31 lane slots,9 initial/changed skills,16 byte-complete AGE programs; authored roots/projectile/instant hurt declarations. No native active cast/controller/HP parity claim.',tables=dict(skillSha256=sha(skillBytes),combineSha256=sha(combineBytes)),schemaSha256=sha(schemaPath.read_bytes()),sourceRows=sourceRows,registeredCombineLayout=dict(layoutCacheSha256=sha(layoutPath.read_bytes()),receipt=offsetReceipt,bytesHex=offsetBytes.hex(),registeredMinusTableLayout=8),units=units,roots=roots,combines=compactCombines,programs=list(programs.values()),comparatorCode=[dict(rva='0x22cd330',length=0x90,bytesHex=read(0x22cd330,0x90).hex(),sha256=sha(read(0x22cd330,0x90))),dict(rva='0x10f8ac5',length=5,bytesHex=jump.hex(),sha256=sha(jump),authority='Initialized historical passive capture; file-backed ELF data differs and is not substituted')],comparatorFixtures=fixtures,dependencies=deps,limits=['Native RNG producer/bounds remain unjoined. Browser chooses uniform0..9 as an explicit prepared policy; comparator2<=7 and4>7 are original-worker verified.','Root/child unit rates, manager phase placement, accepted target/handle/visibility/collision and full abort/AI behavior remain browser preparation, not observed native mode state.','Unknown0xc10a035c audio tracks retain raw bytes but are not executed. Animation speedRatio/conditions are preserved; full legacy layer/clip timing and particle/audio parity are separate.','All roots and four hurt combines are non-immediate. Complete source common Tick/Spawn/Move0 arithmetic and defaults are dependencies; no native target app calls or writes.','All four ordinary physical functions are flat0,AD10000,other19 parameters/growth0. Full hurt packet modifiers, immunity/shield/crit/output hooks remain separate.'])
out=ROOT/'public/reference/native-combat/minion-attack-actions.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
# Normal dev/build preparation owns the derived delivery module and reuses unchanged outputs.
import subprocess
subprocess.run(['node',str(ROOT/'scripts/prepare-runtime-profiles.mjs')],cwd=ROOT,check=True)
print(json.dumps(dict(output=str(out),sha256=digest,slots=len(units),roots=len(roots),programs=len(programs),combines=len(compactCombines),comparatorFixtures=len(fixtures))))
