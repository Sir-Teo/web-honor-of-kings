"""Configured jungle born AGE graph; deliberately does not admit runtime startup."""
import json, struct
from decode_age_actions import header, namehash
from build_native_hou_yi_s2_slow import ROOT, REF, sha

def load(p): return json.loads(p.read_bytes())
def key(path):
 b=path.lower().replace('\\','/').encode(); f=0x5bd1e995; r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()

cfgPath=ROOT/'public/reference/native-jungle-config/configured-actors.json'
cfg=load(cfgPath)['profiles']; monsterPath=REF/'localization/localized-entity-tables.json'
monsters=load(monsterPath)['tables']['ResMonsterCfgInfo']['rows']
passivePath=REF/'recovered/lian-po-passive-rows.json'; passive=load(passivePath)['ResSkillPassiveCfgInfo']
assert sha((REF/'volume-0'/f"{passive['sourceKey']}.bin").read_bytes())==passive['sourceSha256']
combinePath=REF/'recovered/boot-effect-rows.json'; combines=load(combinePath)['ResSkillCombineCfgInfo']
assert sha((REF/'volume-0'/f"{combines['sourceKey']}.bin").read_bytes())==combines['sourceSha256']
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json'
schemas={s['eventTypeHash']:s for s in load(schemaPath)['classes']}
namesPath=REF/'recovered/native-class-name-index/names.json'
names={c['hash']:c['name'] for c in load(namesPath)['classes']}
programs={}
def program(logical):
 k=key('/RawAssets/Shared/'+logical+'.bytes')
 if k in programs:return k
 b=(REF/'volume-0'/(k+'.bin')).read_bytes(); h=header(b)
 for t in h['tracks']:
  t['eventClass']=names.get(t['typeHash'])
  if t['eventClass']:assert hex(namehash(t['eventClass']))==t['typeHash']
  s=schemas.get(t['typeHash'])
  for e in t['events']:
   for p in e['properties']:
    if s:
     field=s['properties'][p['propertyIndex']];p['name']=field['name'];p['nativeType']=field['nativeValueTypeName']
     raw=bytes.fromhex(p['rawHex'])
     if not raw[0] and p['nativeType']=='int32':p['value']=struct.unpack('<i',raw[1:])[0]
     elif not raw[0] and p['nativeType']=='bool':p['value']=bool(raw[1])
     elif not raw[0] and p['nativeType']=='TArray<int32>':
      n=struct.unpack_from('<I',raw,1)[0];assert len(raw)==5+4*n;p['value']=list(struct.unpack_from('<'+'i'*n,raw,5))
 programs[k]=dict(key=k,logicalPath=logical,sourceSha256=sha(b),**h)
 return k

profiles=[]
for ident,c in cfg.items():
 row=next(r for r in monsters if r['iCfgID']==c['cfgId'] and r['iDifficultyLevel']==c['difficulty'])
 logical=row['strIdBornAge'].get('text'); pids=[p for p in c['passiveSkillIds'] if p]
 profiles.append(dict(identity=ident,cfgId=c['cfgId'],difficulty=c['difficulty'],iBornTime=row['iBornTime'],passiveSkillIds=pids,bornLogicalPath=logical,bornProgramKey=program(logical) if logical else None,hasConfiguredPassive50028=50028 in pids))
p=next(r for r in passive['rows'] if r['iCfgID']==50028)
assert p['strIdActionName']['text']=='Prefab_Characters/Prefab_Hero/commonresource/R0'
pk=program(p['strIdActionName']['text']);hit=programs[pk]['tracks'][0]['events'][0]['properties']
assert {q['name']:q.get('value') for q in hit}=={'targetId':0,'SelfSkillCombineID_1':900032}
c=next(r for r in combines['rows'] if r['iCfgID']==900032)
ck=program(c['strIdPrefab']['text']);ft=programs[ck]['tracks'][0]
assert ft['eventClass']=='AGE::ForbidAbilityDuration'
assert c['iDuration']==2000 and ft['events'][0]['durationRaw']==4000
proof=dict(schemaVersion=1,authority='Configured source asset graph only; no runtime actor creation, passive event delivery or combat availability admission.',dependencies=[dict(path=str(q),sha256=sha(q.read_bytes()))for q in[cfgPath,monsterPath,passivePath,combinePath,schemaPath,namesPath]],passiveTableIdentity=passive['schemaIdentity'],profiles=profiles,passive50028=p,combine900032=c,programs=list(programs.values()),runtimeSpawnAdmitted=False,limits=['Passive table native named loader association remains outstanding in retained decoder; configured graph is not runtime registration proof.','Monster born-program startup consumer, passive eventType1/param2=1 dispatch and actual action rate/rescale require source closure.','RemoveBuffTick authored times are relative to that born action, not absolute match time or point DisplayDelayTime.','ForbidAbilityDuration authored4000 and combine duration2000 must not be flattened into a guessed availability deadline.','Later runtime override, replacement, target/controller acceptance, display message1/12/event44 receivers and scene clock origin remain separate.'])
out=ROOT/'public/reference/native-entities/jungle-born-programs.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),len(profiles),len(programs))
