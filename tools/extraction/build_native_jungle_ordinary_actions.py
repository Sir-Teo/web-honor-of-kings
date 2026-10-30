#!/usr/bin/env python3
"""Bounded ordinary camp root/followup/child graph, separate from old sealed inventory."""
from pathlib import Path
import json,struct,hashlib,math,collections
from decode_age_actions import header,namehash
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_bytes())
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
source=Path(__file__).with_name('build_native_skill_damage_profile.py').read_text();exec(source[source.index('def value('):source.index('queue=collections.deque()')])
metricsPath=ROOT/'public/reference/native-jungle-combat/basic-metrics.json';metrics=load(metricsPath);skillsTable=load(REF/'recovered/tdr-decoded-candidates.json')['ResSkillCfgInfo'];combinesTable=load(REF/'recovered/boot-effect-rows.json')['ResSkillCombineCfgInfo'];skills={r['iCfgID']:r for r in skillsTable['rows']};combines={r['iCfgID']:r for r in combinesTable['rows']}
for t in[skillsTable,combinesTable]:assert sha((REF/'volume-0'/(t['sourceKey']+'.bin')).read_bytes())==t['sourceSha256']
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json';schemas={r['eventTypeHash']:r for r in load(schemaPath)['classes']};namePath=REF/'recovered/native-class-name-index/names.json';names={r['hash']:r['name']for r in load(namePath)['classes']};queue=collections.deque();roots={};programs={};usedCombines={};edges=[]
def program(logical):
 logical=logical.removesuffix('.xml').removesuffix('.bytes');queue.append(logical);return key('/RawAssets/Shared/'+logical+'.bytes')
def skill(sid):
 if sid in roots:return
 row=skills[sid];pk=program(row['strIdPrefab']['text']);roots[sid]=dict(skillId=sid,programKey=pk,skillFields={k:row[k]for k in['iCoolDown','iCoolDownGrowth','iMaxAttackDistance','bImmediateUse','bNoInfluenceAnim','bAtkSpeedNoInfluenceCD','bAgeImmeExcute','bSkillTargetRule']})
def combine(cid):
 if cid in usedCombines:return
 row=combines[cid];usedCombines[cid]=row;logical=row['strIdPrefab'].get('text');pk=program(logical)if logical else None
 if pk:edges.append(dict(source='combine:'+str(cid),target='program:'+pk,kind='combinePrefab'))
for sid in sorted({v['skillId']for v in metrics['records'].values()}):skill(sid)
while queue:
 logical=queue.popleft();pk=key('/RawAssets/Shared/'+logical+'.bytes')
 if pk in programs:continue
 assert len(programs)<96
 raw=(REF/'volume-0'/(pk+'.bin')).read_bytes();h=header(raw);tracks=[]
 for t in h['tracks']:
  schema=schemas.get(t['typeHash']);name=names.get(t['typeHash']);events=[];assert not name or hex(namehash(name))==t['typeHash']
  for e in t['events']:
   properties=[]
   for q in e['properties']:
    prop=dict(q);b=bytes.fromhex(q['rawHex'])
    if schema:
     field=schema['properties'][q['propertyIndex']];v=dict(reference=q.get('referenceName'))if b[0]else value(field['nativeValueTypeName'],b[1:]);prop.update(name=field['name'],nativeType=field['nativeValueTypeName'],nativeFieldOffset=field['nativeFieldOffset'],value=v)
     if isinstance(v,str)and v.lower().startswith('prefab_characters/'):
      child=program(v);edges.append(dict(source='program:'+pk,target='program:'+child,kind='program',track=t['index'],startMs=e['startRaw']))
     if 'SkillCombine'in field['name']and isinstance(v,int)and v:combine(v);edges.append(dict(source='program:'+pk,target='combine:'+str(v),kind='combine',track=t['index'],startMs=e['startRaw']))
     if name=='AGE::ChangeSkillTriggerTick'and field['name']in['changeSkillID','recoverSkillID']and isinstance(v,int)and v:skill(v);edges.append(dict(source='program:'+pk,target='skill:'+str(v),kind=field['name'],track=t['index'],startMs=e['startRaw']))
    properties.append(prop)
   events.append(dict(index=e['index'],startMs=e['startRaw'],durationMs=e['durationRaw'],properties=properties))
  tracks.append(dict(index=t['index'],eventClass=name,schemaBound=schema is not None,enabled=t['enabled'],kind=t['kind'],flags=t['flags'],conditions=t['conditions'],events=events))
 programs[pk]=dict(key=pk,logicalPath=logical,sourceSha256=sha(raw),declaredDurationMs=h['durationRaw'],tracks=tracks)
for sid,r in roots.items():
 p=programs[r['programKey']];classes={t['eventClass']for t in p['tracks']};r['family']='box-duration'if'AGE::HitTriggerDuration'in classes else'projectile'if'AGE::SpawnBulletTick'in classes else'direct-target-tick'if'AGE::HitTriggerTick'in classes else'unsupported';r['declaredDurationMs']=p['declaredDurationMs']
compactPrograms={k:dict(key=k,sourceSha256=p['sourceSha256'],declaredDurationMs=p['declaredDurationMs'],events=[dict(track=t['index'],event=e['index'],eventClass=t['eventClass'],enabled=t['enabled'],kind=t['kind'],flags=t['flags'],conditions=t['conditions'],startMs=e['startMs'],durationMs=e['durationMs'],properties={v['name']:v['value']for v in e['properties']if'name'in v})for t in p['tracks']if t['eventClass']in['AGE::PlayAnimDuration','AGE::SpawnBulletTick','AGE::SpawnObjectDuration','AGE::SetCollisionTick','AGE::MoveBulletDuration','AGE::HitTriggerTick','AGE::HitTriggerDuration','AGE::FilterTargetType','AGE::SkillFuncInstant','AGE::ChangeSkillTriggerTick','AGE::ForbidAbilityDuration','AGE::SkillUseCacheTick']for e in t['events']])for k,p in programs.items()}
compactCombines={cid:dict(id=cid,durationMs=c['iDuration'],growthType=c['bGrowthType'],statSlotType=c['bStatSlotType'],programKey=key('/RawAssets/Shared/'+c['strIdPrefab']['text'].removesuffix('.xml').removesuffix('.bytes')+'.bytes')if c['strIdPrefab'].get('text')else None,functions=[dict(type=f['nSkillFuncType'],parameters=[x['iParam']for x in f['astSkillFuncParam_bytes']['elements']],growthGroups=[x['iParam']for x in f['astSkillFuncGroup_bytes']['elements']])for f in c['astSkillFuncInfo_bytes']['elements']])for cid,c in usedCombines.items()}
p=dict(schemaVersion=1,authority='Exact ordinary configured Slot0 roots plus authored ChangeSkill successors, referenced attack children and combines. Prepared accepted action only; no native AI repeat cadence.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in[metricsPath,schemaPath,namePath]],tables={name:dict(key=t['sourceKey'],sha256=t['sourceSha256'])for name,t in[('skill',skillsTable),('combine',combinesTable)]},configuredInitialSkills={k:v['skillId']for k,v in metrics['records'].items()},roots=list(roots.values()),programs=list(programs.values()),edges=edges,combines=usedCombines,compact=dict(roots=roots,programs=compactPrograms,combines=compactCombines),admission=dict(configuredReachability=True,acceptedAttackRequest=False,nativeRepeatCadence=False,successfulHp=False),limits=['Followupskill reachability is an authored ChangeSkill transition, not an unconditional recurring request or proof that its timer survives replacement.','Unknown schemas retain indexed bytes; no generic event defaults or candidate roles are invented.','Caller must admit actual accepted skill/controller/slot context, supplied source-scaled integer Action clock and condition/filter results.','Direct target, actor2 box duration and projectile families require distinct dispatch/motion contracts. Root duration never supplies repeat cadence.'])
out=ROOT/'public/reference/native-jungle-combat/ordinary-actions.json';out.write_text(json.dumps(p,indent=2)+'\n');(ROOT/'src/native-jungle-ordinary-action-profile.ts').write_text('// Generated ordinary attack metadata; no native AI/cadence admission.\nexport const NATIVE_JUNGLE_ORDINARY_ACTION_SOURCE = '+json.dumps(dict(url='/reference/native-jungle-combat/ordinary-actions.json',sha256=sha(out.read_bytes())))+' as const;\nexport const NATIVE_JUNGLE_ORDINARY_ROOTS = '+json.dumps(roots,separators=(',',':'))+' as const;\nexport const NATIVE_JUNGLE_ORDINARY_PROGRAMS = '+json.dumps(compactPrograms,separators=(',',':'))+' as const;\nexport const NATIVE_JUNGLE_ORDINARY_COMBINES = '+json.dumps(compactCombines,separators=(',',':'))+' as const;\n');print(sha(out.read_bytes()),'roots',len(roots),'programs',len(programs),'combines',len(usedCombines));print([(sid,r['family'],r['declaredDurationMs'])for sid,r in roots.items()])
