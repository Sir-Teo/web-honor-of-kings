"""Associate Hou Yi ordinary-strengthened and16903 parents with existing stop evidence."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['native-combat/basic-attack-cycle','native-combat/hou-yi-strengthened-selection','native-combat/hou-yi-s1','native-combat/hou-yi-s1-lifetime','native-combat/hero-basic-interruption','native-jungle-combat/ai-action-end','native-minion-behavior/reaction-stop','native-combat/arthur-knockup-delayed-stop']
paths=[ROOT/'public/reference'/(n+'.json') for n in names];proofs=[json.loads(p.read_bytes()) for p in paths]
cycle,selection,s1=proofs[:3];program=next(p for p in s1['programs'] if p['key']=='9e47788b8cff92f7')
assert program['declaredDurationMs']==1300
track=next(t for t in program['tracks'] if t['eventClass']=='AGE::ForbidAbilityDuration');assert track['index']==3
forbid=track['events'][0];properties={p['name']:p['value'] for p in forbid['properties']}
assert forbid['startMs']==0 and forbid['durationMs']==350 and properties['forbidMove'] and properties['forbidSkillAbort'] and 'delaySkillAbort' not in properties
raw=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();assert sha(raw)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
rows=[]
for i in range(3422):
 off=152+i*1088;row=raw[off:off+1088];sid=struct.unpack_from('<i',row)[0]
 if sid not in [16900,16901,16903]:continue
 assert row[0x60]==0
 if sid==16903:key=program['key'];f=dict(startMs=forbid['startMs'],durationMs=forbid['durationMs'],properties=properties)
 else:
  step=next(s for s in cycle['steps'] if s['skillId']==sid);assert step['rootDeclaredMs']==1300;key=step['programKey'];f=step['forbidEvent'];assert f['startMs']==0 and f['durationMs']==350 and 'delaySkillAbort' not in f['properties']
 rows.append(dict(skillId=sid,rowIndex=i,byteOffset=off,sha256=sha(row),bytesHex=row.hex(),kind60=0,programKey=key,rootDeclaredMs=1300,forbidEvent=f))
assert len(rows)==3
out=ROOT/'public/reference/native-combat/hou-yi-basic-interruption.json'
doc=dict(schemaVersion=1,authority='Static source association of exact ordinary16900/16901 and16903 rows, selected strengthening consumer and authored parent windows. Existing execution proofs retained; no new native current-slot capture.',
 dependencies=[dict(url='/reference/'+n+'.json',sha256=sha(p.read_bytes())) for n,p in zip(names,paths)],
 table=dict(key='d98d347e2b0c0ac5',sha256=sha(raw),recordStart=152,recordSize=1088),rows=rows,s1ForbidTrack=track,ordinaryStrengthenedSelection=selection['selection'],
 contract=['All three exact kind60zero rows select the retained ordinary Skill factory. Game supplies current ordinary slot0 and no external AD writer; their authored Forbid records omit delaySkillAbort.',
 'Strengthened ordinary shots retain16900/16901 roots, including1300 Action-ms parent lifetime and0..350 movement locks. Function113 selects normal/strengthened child at release, independently of entry animation condition. No16902 substitution is used.',
 '16903 retains its own1300 Action-ms root,0..350 lock and separate Spell1/rate source. Main release at strict>200 and extra-query200..400 keep their existing startup and child policies.',
 'A delivered immediate or admitted delayed mask0 stop ends only the prepared current parent. Accepted fanouts/main/extra children, cooldown, passive113 map and independent S1replacement buff remain alive.',
 'Game latest-owner completion is identity-safe; released parent no longer depends on victim lifetime. Existing browser target-loss policy ends future extra queries; that does not end the parent or retarget accepted children.'],
 limits=['No native current producer/publication, external AD contributors, callback mutation/reentrancy, generic ability cancellation or complete global cross-family scheduling.',
 'Existing source snapshot, startup/query/target-loss/pose policies remain explicit Game inputs. No active native cast capture or physical-phone benchmark.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(rows=len(rows),bytes=len(encoded),sha256=sha(encoded),written=int(changed))))
