"""Join selected jungle row kinds to retained ordinary factory/stop evidence."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['native-jungle-combat/ordinary-actions','native-jungle-combat/ai-action-end',
       'native-combat/arthur-knockup','native-combat/arthur-knockup-delayed-stop',
       'native-minion-behavior/reaction-stop']
paths=[ROOT/'public/reference'/(n+'.json')for n in names]
proofs=[json.loads(p.read_bytes())for p in paths]
inventory,end,knockup,delayed,reaction=proofs
table=inventory['tables']['skill'];raw=(REF/'volume-0'/(table['key']+'.bin')).read_bytes()
assert sha(raw)==table['sha256']
ids={r['skillId']for r in inventory['roots']};rows=[]
for i in range(3422):
 offset=152+i*1088;row=raw[offset:offset+1088];sid=struct.unpack_from('<i',row)[0]
 if sid in ids:
  assert row[0x60]==0
  rows.append(dict(skillId=sid,byteOffset=offset,kind60=row[0x60],bytesHex=row.hex(),sha256=sha(row)))
assert len(rows)==len(ids)==14
forbids=[]
programs={p['key']:p for p in inventory['programs']}
for root in inventory['roots']:
 program=programs[root['programKey']]
 for track in program['tracks']:
  if track['eventClass']!='AGE::ForbidAbilityDuration':continue
  for event in track['events']:
   fields={p['name']:p['value']for p in event['properties']}
   assert track['enabled']and not track['conditions']and fields['forbidSkillAbort']and not fields.get('delaySkillAbort',False)
   forbids.append(dict(skillId=root['skillId'],programKey=program['key'],programSha256=program['sourceSha256'],track=track['index'],fields=fields))
assert len(forbids)==14
assert delayed['constructorFixture']['delayedMask']==0
stop=next(t for t in knockup['program']['tracks']if t['eventClass']=='AGE::SetBehaviourModeTick')
assert stop['events'][0]['startMs']==6
assert end['slots']['0x4a01e60']=='0x2d2cc0c'
doc=dict(schemaVersion=1,authority='Source association of14 exact row kinds and their authored locks with retained original ordinary factory/constructor and full delayed-stop/teardown executions. No new native execution or current object capture.',
 dependencies=[dict(url='/reference/'+n+'.json',sha256=sha(p.read_bytes()))for n,p in zip(names,paths)],
 table=table,recordStart=152,recordSize=1088,recordCount=3422,rows=rows,rootForbids=forbids,
 factory=dict(entry='0x37286c4',kindField=0x60,alternateKind=1,selectedClass='SGSkill::Skill',constructor='0x2d2cc0c',vtable='0x473c798',ordinaryStopVirtual78='0x2d29268'),
 stopTrack=stop,
 contract=['All14 selected rows have kind60zero, selecting the retained ordinary Skill factory branch rather than kind1. The ordinary source vtable/stop binding matches the independently executed reason13→ActionStop→queue/drain route.',
 'All14 root locks author forbidSkillAbort but omit delaySkillAbort. Game admits ordinary slot0/current handles and no external AD contribution; this is an explicit baseline, not a current native slot observation.',
 'At actual166390 Tick6 delivery, valid current slot ADfalse requests reason13; ADtrue instead sets AC pending. Control Duration entry is not stop Tick delivery.',
 'The Game adapter stops only the currently accepted configured attack root, preserves selected slot/change timer and released children, and releases only its owned animation/geometry. Death cleanup is a separate operation.'],
 limits=['Actual accepted-use/current slot/context publication, dynamic AD contributors, native callback mutation/reentrancy and complete global manager scheduling remain unobserved.',
 'No all-monster/objective/derived-skill, beam cancellation, universal no-cooldown or native jungle AI cadence claim. Unknown roots keep their existing admission.',
 'This file joins existing executed evidence with source rows; it does not replay allocation or a whole native battle.'])
out=ROOT/'public/reference/native-jungle-combat/interruption.json';encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
print(json.dumps(dict(rows=len(rows),rootForbids=len(forbids),bytes=len(encoded),sha256=sha(encoded),written=int(changed))))
