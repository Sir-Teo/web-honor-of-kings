"""Associate exact14210 parent records with retained ordinary startup/stop evidence."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
folder=ROOT/'public/reference/native-combat'
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['skill-damage-types','child-action-startup','angela-s1-spawn-space','angela-s1-spawn-context',
 'angela-s1-direction','arthur-silence-delayed-stop','arthur-charged-interruption','angela-r-context-stop',
 'buff-context-startup','arthur-u1-current-cd-event','arthur-ultimate-cd-track-order','hou-yi-16930-root']
proofs=[json.loads((folder/(n+'.json')).read_bytes()) for n in names]
program=next(p for p in proofs[0]['programs'] if p['key']=='b6dce0f3c45d047d')
assert program['declaredDurationMs']==1066
assert sha((REF/'volume-0/b6dce0f3c45d047d.bin').read_bytes())==program['sourceSha256']
tracks=[t for t in program['tracks'] if t['index']!=6 and t['index']<=12]
get=lambda i:next(t for t in tracks if t['index']==i)
fields=lambda t:{p['name']:p['value'] for p in t['events'][0]['properties']}
assert get(2)['events'][0]['durationMs']==350
assert fields(get(2))==dict(attackerId=0,forbidMove=True,forbidSkillAbort=True,delaySkillAbort=True)
for i in range(7,12):
 t=get(i);assert t['eventClass']=='AGE::SpawnBulletTick' and t['events'][0]['startMs']==0
 assert fields(t)==dict(targetId=0,ActionName=f'prefab_characters/prefab_hero/142_caiwenji/skill/s1b{i-6}',bDestroyedBySpecialBullet=True)
assert get(12)['eventClass']=='AGE::SkillCDTriggerTick' and fields(get(12))==dict(targetId=0)
assert all(t['eventFlags9']==0 for t in tracks)
table=json.loads((REF/'recovered/tdr-decoded-candidates.json').read_bytes())['ResSkillCfgInfo']
index=next(i for i,r in enumerate(table['rows']) if r['iCfgID']==14210);cfg=table['rows'][index]
assert cfg['strIdPrefab']['text']==program['logicalPath']
raw=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
assert sha(raw)==table['sourceSha256']=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
offset=152+index*1088;row=raw[offset:offset+1088]
assert struct.unpack_from('<i',row)[0]==14210 and row[0x60]==0
profile=dict(skillId=14210,contextSlot=1,rootDurationMs=1066,releaseTickMs=0,forbidEndMs=350,animationClip='Spell1')
doc=dict(schemaVersion=1,authority='Static exact14210 row/parent association with retained original factory, child startup, spawn space/context, delay byte and CD evidence. No new native execution or current-slot capture.',
 dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes())) for n in names],
 skillRow=dict(skillId=14210,rowIndex=index,byteOffset=offset,sha256=sha(row),bytesHex=row.hex(),kind60=0,resolvedPrefab=cfg['strIdPrefab'],bAgeImmeExcute=cfg['bAgeImmeExcute'],wBCanBeAbortBeforeAction=cfg['wBCanBeAbortBeforeAction']),
 root={**{k:v for k,v in program.items() if k!='tracks'},'tracks':tracks},profile=profile,
 contract=['Exact14210 kind60zero uses the retained ordinary factory; Game supplies current slot1, owner generation, unit root rate and nonmutating callbacks.',
 'Forbid2 enters after0, retains movement/AD through350 and leaves after350. A delayed reaction setsAC; default noDelayfalse matching Leave consumes it and may queue a stop. The current source pass still visits later tracks.',
 'Spawn7..11 run once in authored order after0, before default CD12 on contextSlot1. All five omit bAgeImmeExcute: constructor defaultfalse, with selected level d72false, gives no initial child update.',
 'Game queues accepted children for its next fixed Action snapshot; zero deltas do not enter. Each eligible child receives that pass full positive delta, without fake1 or root overshoot.',
 'Ordinary fresh copied context retains coordinate-override1eafalse. At child Enter, objectSpace0 resolves the admitted actor0 position and raw forward; refreshed parent+68 is not an active birth override. The copied kind2 target remains separate and fixed.',
 'Parent stop after emission cannot revoke accepted children. Before CD12, stop removes only matching pending slot1 without refunding cost. Own movement/pose cleanup does not clear newer effects.'],
 limits=['Root acceptance scheduling, installed unit rate, next-snapshot ordering, current-slot publication, input caches and rotation remain explicit Game policies. Skill-row bAgeImmeExcute is source data, not proof of its root startup consumer.',
 'Actual native level d72 installation, cross-family/global queue order, actor generation and handle lifetime, reentrancy, external sharedAD/AC mutations, full skin/controller behavior and Android parity are unjoined.',
 'Game resolves an existing actor ID at child Enter even when dead; an absent actor cancels the pending child. This is the existing selected actor resolver policy, not a native generation-lifetime claim. Target/nav/geometry/trajectory guards retain their earlier scope. No phone performance measurement.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();dest=folder/'angela-s1-root.json'
changed=not dest.exists() or dest.read_bytes()!=encoded
if changed:dest.write_bytes(encoded)
dest=ROOT/'src/native-angela-s1-root-profile.ts'
source='export const NATIVE_ANGELA_S1_ROOT_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-s1-root.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\nexport const NATIVE_ANGELA_S1_ROOT_PROFILE='+json.dumps(profile,separators=(',',':'))+' as const;\n'
profileChanged=not dest.exists() or dest.read_text()!=source
if profileChanged:dest.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),written=int(changed)+int(profileChanged))))
