"""Bind the selected R pair to original scheduler/default/history fixtures."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
path='public/reference/native-combat/angela-r-hit-scheduler.json';raw=(ROOT/path).read_bytes()
assert sha(raw)=='3f629a26ef0990fe781e97c724c1514595b70dd4878187f24f57d0b862f51b34';p=json.loads(raw)
assert p['constructorDefaults']['0x148']==30
assert all(p['constructorDefaults'][o]==-1 for o in ['0x180','0x19c','0x1a0'])
assert [t['index']for t in p['source']['tracks']]==[28,29]
for t in p['source']['tracks']:
 e=t['events'][0];assert e['startMs']==300 and e['durationMs']==3000
 props={x['name']:x['value']for x in e['properties']};assert props['triggerInterval']==250
 assert props['TargetSkillCombine_1']==(142300 if t['index']==28 else 142101)
 assert not any(x in props for x in ['TriggerActorInterval','TriggerActorCount','CollideMaxCount','DurationCollideMaxTotalCount'])
deps=[bind(path),bind('docs/native-beam-clock.json'),bind('docs/native-beam-code.json'),bind('public/reference/native-combat/angela-auxiliary-mark.json')]
source=dict(dependencies=deps,generator=bind('tools/reference/build_angela_beam_query_profile.py'))
profile=dict(rootSkillId=14230,rootEndMs=3750,startMs=300,endMs=3300,intervalMs=250,perTargetIntervalMs=30,
 candidateBudget=-1,perTargetAcceptedLimit=-1,totalAcceptedLimit=-1,historyKey='raw unsigned ActorRoot+34 actor ID word; no generation appended',
 tracks=[dict(index=28,targetCombine=142300),dict(index=29,targetCombine=142101)],
 policy='Selected unchanged eligible component updates, no random interval or source overrides; no invented candidate32 limit. Source/target validity, category/collision, accepted dispatch and child scheduling remain separate.')
out=ROOT/'src/browser-angela-beam-query-profile.ts';out.write_text('// Generated prepared R hit-component inputs.\nexport const BROWSER_ANGELA_BEAM_QUERY_SOURCE = '+json.dumps(source,indent=2)+' as const;\nexport const BROWSER_ANGELA_BEAM_QUERY_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()))))
