#!/usr/bin/env python3
"""Exact configured jungle skill/AGE/hurt graph, isolated from hero profiles."""
from pathlib import Path
import json,struct,hashlib,math,collections
from decode_age_actions import header,namehash
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
# Reuse the established native typed AGE value codec, without executing its CLI/source writes.
source=Path(__file__).with_name('build_native_skill_damage_profile.py').read_text();exec(source[source.index('def value('):source.index('queue=collections.deque()')])
cfgPath=ROOT/'public/reference/native-jungle-config/configured-actors.json';cfg=read(cfgPath);stPath=REF/'recovered/tdr-decoded-candidates.json';st=read(stPath)['ResSkillCfgInfo'];cbPath=REF/'recovered/boot-effect-rows.json';cb=read(cbPath)['ResSkillCombineCfgInfo'];skills={r['iCfgID']:r for r in st['rows']};combines={r['iCfgID']:r for r in cb['rows']}
for t in [st,cb]:assert sha((REF/'volume-0'/(t['sourceKey']+'.bin')).read_bytes())==t['sourceSha256']
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json';schemas={r['eventTypeHash']:r for r in read(schemaPath)['classes']};namePath=REF/'recovered/native-class-name-index/names.json';names={r['hash']:r['name']for r in read(namePath)['classes']}
queue=collections.deque();programs={};edges=[];usedCombines={};missing=[]
def programRef(logical):
 logical=logical.removesuffix('.xml').removesuffix('.bytes');queue.append(logical);return key('/RawAssets/Shared/'+logical+'.bytes')
def combineRef(cid):
 if cid in usedCombines:return
 row=combines.get(cid)
 if row is None:missing.append(dict(combineId=cid));return
 usedCombines[cid]=row;p=row['strIdPrefab'].get('text')
 if p:edges.append(dict(source='combine:'+str(cid),target='program:'+programRef(p),kind='combinePrefab'))
roots=[];actors=[]
for identity,c in cfg['profiles'].items():
 slots=[dict(slot=i,skillId=sid)for i,sid in enumerate(c['skillIds'])if sid];actors.append(dict(identity=identity,cfgId=c['cfgId'],difficulty=c['difficulty'],slots=slots,passiveIds=[x for x in c['passiveSkillIds']if x]))
for sid in sorted({s['skillId']for a in actors for s in a['slots']}):
 row=skills[sid];logical=row['strIdPrefab']['text'];roots.append(dict(skillId=sid,programKey=programRef(logical),logicalPath=logical,skillCfg=row))
while queue:
 logical=queue.popleft();k=key('/RawAssets/Shared/'+logical+'.bytes')
 if k in programs:continue
 assert len(programs)<256,'Bounded graph exceeded';p=REF/'volume-0'/(k+'.bin')
 if not p.exists():missing.append(dict(logicalPath=logical,key=k));continue
 b=p.read_bytes()
 if b[:4]!=struct.pack('<I',1001):missing.append(dict(logicalPath=logical,key=k,notAge=True));continue
 h=header(b);tracks=[]
 for t in h['tracks']:
  schema=schemas.get(t['typeHash']);name=names.get(t['typeHash']);assert not name or hex(namehash(name))==t['typeHash'];events=[]
  for e in t['events']:
   props=[]
   for q in e['properties']:
    prop=dict(q);raw=bytes.fromhex(q['rawHex'])
    if schema:
     field=schema['properties'][q['propertyIndex']];prop.update(name=field['name'],nativeType=field['nativeValueTypeName'],nativeFieldOffset=field['nativeFieldOffset']);v=dict(reference=q.get('referenceName'))if raw[0]else value(field['nativeValueTypeName'],raw[1:]);prop['value']=v
     if isinstance(v,str)and v.lower().startswith('prefab_characters/'):
      target=programRef(v);edges.append(dict(source='program:'+k,target='program:'+target,kind='AGEProgramReference',eventClass=name,track=t['index'],event=e['index'],property=field['name'],startMs=e['startRaw'],durationMs=e['durationRaw'],enabled=t['enabled'],conditions=t['conditions'],trackKind=t['kind']))
     if 'SkillCombine'in field['name']and isinstance(v,int)and v:
      combineRef(v);edges.append(dict(source='program:'+k,target='combine:'+str(v),kind='combineDispatch',eventClass=name,track=t['index'],event=e['index'],property=field['name'],startMs=e['startRaw'],durationMs=e['durationRaw'],enabled=t['enabled'],conditions=t['conditions'],trackKind=t['kind']))
    props.append(prop)
   events.append(dict(index=e['index'],sourceByteOffset=e['byteOffset'],startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],eventClass=name,typeHash=t['typeHash'],schemaBound=schema is not None,enabled=t['enabled'],kind=t['kind'],skinOrAvatarIds=t.get('skinOrAvatarIds'),conditions=t['conditions'],flags=t['flags'],events=events))
 programs[k]=dict(key=k,logicalPath=logical,sourceSha256=sha(b),sourceBytes=len(b),declaredDurationMs=h['durationRaw'],flags=h['flags'],tracks=tracks)
for r in roots:
 todo=['program:'+r['programKey']];seen=set()
 while todo:
  n=todo.pop()
  if n in seen:continue
  seen.add(n);todo.extend(e['target']for e in edges if e['source']==n)
 r['reachablePrograms']=[k for k in programs if 'program:'+k in seen];r['reachableCombines']=[k for k in usedCombines if 'combine:'+str(k)in seen]
 r['hurtRecords']=[dict(combineId=cid,functionIndex=i,type=f['nSkillFuncType'],parameters=[p['iParam']for p in f['astSkillFuncParam_bytes']['elements']],growth=[p['iParam']for p in f['astSkillFuncParamGrowth_bytes']['elements']]if 'astSkillFuncParamGrowth_bytes'in f else None,raw=f)for cid in r['reachableCombines']for i,f in enumerate(usedCombines[cid]['astSkillFuncInfo_bytes']['elements'])if f['nSkillFuncType']in[0,1,2]]
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Exact configured jungle table skillIDs→skill prefab→typed AGE/Combine graph; conditional asset dispatch only, not native AI/accepted cast/cadence.',dependencies=[dict(path=str(p),sha256=sha(p.read_bytes()))for p in [cfgPath,stPath,cbPath,schemaPath,namePath]],tables={name:dict(sourceKey=t['sourceKey'],sha256=t['sourceSha256'])for name,t in [('skillCfg',st),('combineCfg',cb)]},actors=actors,roots=roots,programs=list(programs.values()),edges=edges,combines=usedCombines,missing=missing,admission=dict(exactConfiguredSkillIds=True,nativeAiOrAttackCadence=False,effectiveStatDamage=False,childClockMode=False),limits=['Track gates/conditions/skin filters and referenced dynamic fields remain explicit; graph reachability is not unconditional execution.','Unknown event schemas retain raw indexed payloads; names are source class-hash identities, not invented field offsets.','Zero table cooldown, AGE program length and animation duration are separate values, not attackRate.','Caller must admit accepted source context, effective rank/properties, installed target shape and action/child clock; no native battle was invoked.'])
out=ROOT/'public/reference/native-jungle-combat/attack-programs.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),'actors',len(actors),'roots',len(roots),'programs',len(programs),'combines',len(usedCombines),'missing',missing)
# Compact action records preserve each source gate/window independently of AI scheduling.
prop=lambda event:{p['name']:p['value']for p in event['properties']if 'name'in p}
compactPrograms={k:dict(key=k,logicalPath=p['logicalPath'],sourceSha256=p['sourceSha256'],declaredDurationMs=p['declaredDurationMs'],events=[dict(track=t['index'],event=e['index'],eventClass=t['eventClass'],enabled=t['enabled'],kind=t['kind'],conditions=t['conditions'],startMs=e['startMs'],durationMs=e['durationMs'],properties=prop(e))for t in p['tracks']if t['eventClass']in ['AGE::PlayAnimDuration','AGE::SpawnBulletTick','AGE::SpawnObjectDuration','AGE::SetCollisionTick','AGE::MoveBulletDuration','AGE::HitTriggerTick','AGE::HitTriggerDuration','AGE::SkillFuncInstant','AGE::FilterTargetType','AGE::SetBehaviourModeTick','AGE::SetAttackDirDuration','AGE::ForbidAbilityDuration','AGE::SkillInputCacheDuration','AGE::SkillUseCacheTick']for e in t['events']])for k,p in programs.items()}
compactRoots={r['skillId']:dict(skillId=r['skillId'],programKey=r['programKey'],reachablePrograms=r['reachablePrograms'],reachableCombines=r['reachableCombines'],skillCfg={k:r['skillCfg'][k]for k in ['iCoolDown','iCoolDownGrowth','iMaxAttackDistance','iFixedDistance','iSearchDistance','iGuideDistance','bSkillTargetRule','bAgeImmeExcute','bNoInfluenceAnim']if k in r['skillCfg']})for r in roots}
compactCombines={k:dict(id=k,programKey=key('/RawAssets/Shared/'+v['strIdPrefab']['text'].removesuffix('.xml').removesuffix('.bytes')+'.bytes')if v['strIdPrefab'].get('text')else None,durationMs=v['iDuration'],ageImmediate=v['bAgeImmeExcute'],growthType=v['bGrowthType'],statSlotType=v['bStatSlotType'],functions=[dict(type=f['nSkillFuncType'],frequencyMs=f['dwSkillFuncFreq'],parameters=[v['iParam']for v in f['astSkillFuncParam_bytes']['elements']],growthGroups=[v['iParam']for v in f['astSkillFuncGroup_bytes']['elements']],extraParameters=[v['iParam']for v in f['astSkillFuncExtraParam_bytes']['elements']])for f in v['astSkillFuncInfo_bytes']['elements']])for k,v in usedCombines.items()}
module=ROOT/'src/native-jungle-attack-profile.ts';module.write_text('// Generated configured source actions; no AI/cadence/effective damage admission.\nexport const NATIVE_JUNGLE_ATTACK_SOURCE = '+json.dumps(dict(url='/reference/native-jungle-combat/attack-programs.json',sha256=sha(out.read_bytes())))+' as const;\nexport const NATIVE_JUNGLE_ATTACK_ACTORS = '+json.dumps({a['identity']:a for a in actors},separators=(',',':'))+' as const;\nexport const NATIVE_JUNGLE_ATTACK_ROOTS = '+json.dumps(compactRoots,separators=(',',':'))+' as const;\nexport const NATIVE_JUNGLE_ATTACK_PROGRAMS = '+json.dumps(compactPrograms,separators=(',',':'))+' as const;\nexport const NATIVE_JUNGLE_ATTACK_COMBINES = '+json.dumps(compactCombines,separators=(',',':'))+' as const;\n')
