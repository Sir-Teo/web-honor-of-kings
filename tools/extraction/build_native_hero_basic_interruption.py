"""Associate seven ordinary hero basics with retained factory/stop evidence."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['native-combat/basic-attack-cycle','native-combat/basic-attack-action-speed',
       'native-combat/skill-damage-types','native-jungle-combat/ai-action-end',
       'native-minion-behavior/reaction-stop','native-combat/arthur-knockup-delayed-stop']
paths=[ROOT/'public/reference'/(n+'.json')for n in names];proofs=[json.loads(p.read_bytes())for p in paths]
cycle,rate,damage,end,reaction,delayed=proofs
ids=set(rate['selectedRoots']);assert ids=={14200,14201,14202,16600,16601,16900,16901}
raw=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
assert sha(raw)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
rows=[]
for i in range(3422):
 off=152+i*1088;row=raw[off:off+1088];sid=struct.unpack_from('<i',row)[0]
 if sid in ids:
  assert row[0x60]==0
  step=next(s for s in cycle['steps']if s['skillId']==sid);f=step['forbidEvent']
  assert f['startMs']==0 and f['properties']['forbidMove']and f['properties']['forbidSkillAbort']and not f['properties'].get('delaySkillAbort',False)
  rows.append(dict(skillId=sid,byteOffset=off,kind60=row[0x60],bytesHex=row.hex(),sha256=sha(row),programKey=step['programKey'],rootDeclaredMs=step['rootDeclaredMs'],forbidEvent=f))
assert len(rows)==7
doc=dict(schemaVersion=1,authority='Source association of seven exact kind0 rows, declared root lifetimes and authored Forbid windows with existing ordinary factory and executed stop evidence. No new native execution/current-slot capture.',
 dependencies=[dict(url='/reference/'+n+'.json',sha256=sha(p.read_bytes()))for n,p in zip(names,paths)],
 table=dict(key='d98d347e2b0c0ac5',sha256=sha(raw),recordStart=152,recordSize=1088),rows=rows,
 factory=dict(entry='0x37286c4',kindField=0x60,alternateKind=1,selectedClass='SGSkill::Skill',vtable='0x473c798',ordinaryStopVirtual78='0x2d29268'),
 contract=['All seven rows select the retained ordinary non-kind1 Skill factory. Their locks omit delaySkillAbort; Game admits current ordinary slot0 and no external AD contributor.',
 'Actual mask0 reaction delivery reaches the existing immediate/delayed reason13 stop. Delayed ADtrue instead requires pending AC and is outside this profile; forbidSkillAbort alone is not that flag.',
 'Game supplies its latest accepted ordinary basic as current until identity-safe completion or a later accepted skill. This is a prepared ownership producer, not an observed native publication chain.',
 'Parents retain source-scaled clocks through their declared end. Release/query can create independent children before that end; stopping a parent cannot undo them or reset accepted cooldown/replacement state.',
 'The authored movement lock uses parent Action time, positive entry and inclusive endpoint. Other root/control/motion contributors retain their own ownership.'],
 limits=['No current native SkillComponent publication, observer mutation/reentrancy, dynamic delay overrides, general ability/beam/charged/S1 interruption or complete hero controller claim.',
 'Existing accepted-use, chosen child startup/snapshot/query policies and native cross-family global scheduling remain qualified. Source declarations do not establish a universal attack cadence.'])
out=ROOT/'public/reference/native-combat/hero-basic-interruption.json';encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(rows=len(rows),bytes=len(encoded),sha256=sha(encoded),written=int(changed))))
