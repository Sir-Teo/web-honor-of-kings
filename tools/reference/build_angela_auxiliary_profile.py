"""Bind S1 secondary requests, S2 pair and prepared mode0 selection inputs."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
paths=['public/reference/native-combat/angela-mode0-selection.json','public/reference/native-combat/angela-auxiliary-mark.json','public/reference/native-combat/angela-s2-collision-policy.json','public/reference/native-combat/angela-s2-pool-role-gates.json','public/reference/native-combat/angela-auxiliary-startup.json']
digests=['12d93f4be8af99db37fde7f4ae62addf695d5fc2d87fc5232b7c6f89c0dc8678','41b66ff5f2d088988da8db43980072fcc72fecc46ec1d416cd2dfb893067e48f','fac7538a8936fe82c29da64be4647606c9dd052eba4ece121742522d761d6b77','c2be5015abf49541a0d279ffc900d0671e221807ce26a492ce51ab31753fe46c','b7cef5baa14b24ef1f0340f7af51644d08702538cf367989f8cbd3667919d2cb']
for path,digest in zip(paths,digests):assert sha((ROOT/path).read_bytes())==digest
selection,aux,collision,roles,startup=[json.loads((ROOT/p).read_bytes())for p in paths]
s1=[r for r in aux['producerAssociations']if '/s1b'in r['logicalPath'].lower()];assert len(s1)==5
for r in aux['producerAssociations']:
 props={x['name']:x['value']for x in r['track']['events'][0]['properties']}
 assert props['bFileterMonter']is True and props['bFileterOrgan']is True and not props.get('bFilterHero',False)
 assert not any(name in props for name in ['filterSoldierType','filterMonsterConfigId'])
tracks=[t for t in collision['source']['tracks']if t['index']in[17,18]]
for t in tracks:
 p={x['name']:x['value']for x in t['events'][0]['properties']};assert p['triggerInterval']==500 and p['TriggerActorCount']==32
 assert t['events'][0]['startMs']==0 and t['events'][0]['durationMs']==3000
assert all(f['budget']in[1,32]for f in selection['fixtures'])
source=dict(dependencies=[bind(p)for p in paths],generator=bind('tools/reference/build_angela_auxiliary_profile.py'))
profile=dict(auxiliaryCombineId=142101,markId=14201,s1HeroTracks=[dict(programKey=r['programKey'],trackIndex=r['track']['index'],combines=[142100,142101])for r in s1],
 pool=dict(tracks=[17,18],durationMs=3000,intervalMs=500,perTargetIntervalMs=30,candidateBudget=32,perTargetLimit=-1,totalLimit=-1,sourceGateBuffId=225416,sourceGateStopsTrack=18),
 policy='Prepared unchanged ordinary source tracks; mode0 cyclic selection over caller vector and supplied range sample, no claim about native RNG/enumeration. Independent17/18 clocks/raw-ID histories; absent source225416 in Game. D73false children enter a later Action snapshot, not the creating S1/S2/R pass.')
out=ROOT/'src/browser-angela-auxiliary-profile.ts';out.write_text('// Generated prepared cross-skill auxiliary inputs.\nexport const BROWSER_ANGELA_AUXILIARY_SOURCE = '+json.dumps(source,indent=2)+' as const;\nexport const BROWSER_ANGELA_AUXILIARY_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()))))
