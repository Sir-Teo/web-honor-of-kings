"""Associate14220 parent records with retained ordinary stop/start/CD evidence."""
from pathlib import Path
import json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=ROOT/'public/reference/native-combat'
names=['skill-damage-types','angela-s2-flight','arthur-silence-delayed-stop','arthur-charged-interruption',
 'angela-r-context-stop','buff-context-startup','arthur-u1-current-cd-event',
 'arthur-ultimate-cd-track-order','hou-yi-16930-root']
proofs=[json.loads((folder/(n+'.json')).read_bytes()) for n in names]
program=next(p for p in proofs[0]['programs'] if p['key']=='358860a2070bc182')
assert program['declaredDurationMs']==1000
assert sha((REF/'volume-0/358860a2070bc182.bin').read_bytes())==program['sourceSha256']
tracks=[t for t in program['tracks'] if t['index'] in [0,1,2,3,4,5,7,9,11]]
fields=lambda t:{p['name']:p['value'] for p in t['events'][0]['properties']}
forbid=next(t for t in tracks if t['index']==2);f=fields(forbid)
assert forbid['events'][0]['startMs']==0 and forbid['events'][0]['durationMs']==300
assert f==dict(attackerId=0,forbidMove=True,forbidSkillAbort=True,delaySkillAbort=True)
spawn=next(t for t in tracks if t['index']==7);assert spawn['events'][0]['startMs']==200
assert fields(spawn)['bAgeImmeExcute'] and fields(spawn)['bulletTypeId']==1421101
cd=next(t for t in tracks if t['index']==9);assert cd['eventClass']=='AGE::SkillCDTriggerTick' and fields(cd)=={'targetId':0}
assert all(t['eventFlags9']==0 for t in program['tracks'])
table=json.loads((REF/'recovered/tdr-decoded-candidates.json').read_bytes())['ResSkillCfgInfo']
index=next(i for i,r in enumerate(table['rows']) if r['iCfgID']==14220);cfg=table['rows'][index]
assert cfg['strIdPrefab']['text']==program['logicalPath']
raw=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();assert sha(raw)==table['sourceSha256']=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
offset=152+index*1088;row=raw[offset:offset+1088];assert struct.unpack_from('<i',row)[0]==14220 and row[0x60]==0
profile=dict(skillId=14220,contextSlot=2,rootDurationMs=1000,releaseTickMs=200,forbidEndMs=300,animationClip='Spell2')
doc=dict(schemaVersion=1,authority='Static exact14220 row/parent association with existing original ordinary factory, delay-byte, Action traversal, immediate-child and default-CD evidence. No new native execution/current-slot capture.',
 dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes())) for n in names],
 skillRow=dict(skillId=14220,rowIndex=index,byteOffset=offset,sha256=sha(row),bytesHex=row.hex(),kind60=0,resolvedPrefab=cfg['strIdPrefab'],bAgeImmeExcute=cfg['bAgeImmeExcute'],wBCanBeAbortBeforeAction=cfg['wBCanBeAbortBeforeAction']),
 root={**{k:v for k,v in program.items() if k!='tracks'},'tracks':tracks},profile=profile,childStartup=proofs[1]['startup'],
 contract=['Exact14220 kind60zero selects the retained ordinary factory. Game supplies current slot2, owner generation, unit root rate and nonmutating callbacks.',
 'Forbid2 enters at positive0, keeps movement/AD through exact300, and leaves after300. A delayed reaction duringAD setsAC; matching defaultnoDelayfalse Leave consumes it and can queue reason13 stop.',
 'Spawn7 is a Tick at200, requiring strict crossing. It authors bAgeImmeExcutetrue; the existing original startup proof advances the child by the supplied full frame, never root-minus200. Its first flight update belongs inside Spawn7 before later CD9 and is not repeated in the ordinary projectile snapshot.',
 'Root1000 is retained after release; accepted missile/pool/control/slow/hurt/auxiliary lifetimes are independent. Stop before a root visit suppresses later root ticks; a queued stop from within its current pass does not short-circuit later source tracks.',
 'Default CD9 only authors target0 and contextSlot2; a root-owned pending gate waits for actual first-positive delivery. Stop before that Tick removes only its own pending slot2 gate, without starting CD or refunding cost.',
 'No stop-only track or11018 refund is authored in this root. Own Game movement/pose cleanup cannot clear newer controls or another cast.'],
 limits=['Root acceptance-to-Action scheduling and unit rate remain existing Game policies. The skill-row bAgeImmeExcute flag is retained as source data, not treated as proof of its root startup consumer; Spawn7 immediate startup is independently established.',
 'Root0 stopMoveTick at2, native input caches/useCache11, direction/rotation controllers, full skin/animation speed/controller behavior and native current/slot publication remain outside the selected parent consumers.',
 'The existing Game input admission, source direction/target snapshots and downstream conditional pool/hurt phase policies remain explicit. Global cross-family ordering, reentrancy, externalAD/sharedslotmutation and complete Android runtime parity are unjoined.',
 'The selected existing missile adapter requires initial childdelta<=858. Fixed66ms Game scenarios stay within it; arbitrary root deltas do not certify all skipped child windows. No new native process/device or phone performance observation.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=folder/'angela-s2-root.json';changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
dest=ROOT/'src/native-angela-s2-root-profile.ts'
source='export const NATIVE_ANGELA_S2_ROOT_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-s2-root.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\nexport const NATIVE_ANGELA_S2_ROOT_PROFILE='+json.dumps(profile,separators=(',',':'))+' as const;\n'
profileChanged=not dest.exists() or dest.read_text()!=source
if profileChanged:dest.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),written=int(changed)+int(profileChanged))))
