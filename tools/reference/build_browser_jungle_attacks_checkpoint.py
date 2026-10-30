#!/usr/bin/env python3
"""Verify timed ordinary attack Game observations and immutable implementation edges."""
import hashlib,json,re
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];ART=ROOT/'docs/verification/jungle-attacks-1029'
def read(p):return json.loads(Path(p).read_text())
def record(p):
 p=Path(p);p=p if p.is_absolute() else ROOT/p;b=p.read_bytes()
 return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
def receipt(name):return read(ART/(name+'.json'))
def state(name):return receipt(name)['attackState']
observations=[]
names=['initial','accepted','query','hurt','root-end','followup-clocks','paused','box-miss','projectile-release','projectile-flight',
 'projectile-arrival','projectile-hurt-slow','projectile-cleanup','golem-first','golem-second','golem-third-enter','golem-third-hurt']
for name in names:
 r=receipt(name);a=r['attackState'];assert r['frame']['logicFrames']==r['frame']['actorFrames']==r['frames']
 assert r['logicalMs']==r['frames']*66 and r['frame']['pendingActorMs'] is None
 assert a['policy']['nativeRatesCertified'] is False and a['nativeAiAndCadenceComplete'] is False and a['nativeHpPipelineComplete'] is False
 observations.append(dict(scenario=name,logicalMs=r['logicalMs'],heroHp=r['heroHp'],monsterAttack=r['monsterAttack'],roots=a['roots'],damageClocks=a['damageClocks'],projectiles=a['projectilePositions'],slows=a['slows']))
assert receipt('accepted')['heroHp']==100000 and state('accepted')['roots'][0]['localMs']==0
q=state('query');assert receipt('query')['logicalMs']==264 and receipt('query')['heroHp']==100000
assert q['boxWorkers']==1 and q['damageRequests']==0 and q['damageClocks'][0]['localMs']==0
h=receipt('hurt');assert h['logicalMs']==330 and h['heroHp']==100000-135
assert h['attackState']['damageClocks'][0]['localMs']==66 and h['attackState']['latestDamage']['rawBeforeModifiers']==135
end=state('root-end');assert end['roots']==[] and end['slots'][0]['selectedSkill']==20631 and receipt('root-end')['animation']==''
paired=state('followup-clocks');assert paired['roots'][0]['skillId']==20631 and paired['roots'][0]['localMs']==1254
assert paired['damageClocks'][0]['combineId']==20630 and paired['damageClocks'][0]['localMs']==792
assert receipt('followup-clocks')['heroHp']==99730 and receipt('followup-clocks')==receipt('paused')
assert receipt('box-miss')['heroHp']==100000 and state('box-miss')['boxWorkers']==1 and state('box-miss')['boxAcceptedTargets']==state('box-miss')['damageRequests']==0
release=receipt('projectile-release');flight=receipt('projectile-flight');arrival=receipt('projectile-arrival');impact=receipt('projectile-hurt-slow');cleanup=receipt('projectile-cleanup')
assert [r['logicalMs'] for r in [release,flight,arrival,impact,cleanup]]==[462,528,726,792,2772]
assert release['attackState']['projectilePositions'][0]['childLocalMs']==0
assert flight['attackState']['projectilePositions'][0]['childLocalMs']==66
assert release['attackState']['projectilePositions'][0]['positionRaw']!=flight['attackState']['projectilePositions'][0]['positionRaw']
assert release['heroHp']==flight['heroHp']==arrival['heroHp']==100000
assert arrival['attackState']['projectilePositions']==[] and arrival['attackState']['damageClocks'][0]['localMs']==0
assert arrival['attackState']['slows'][0]['localMs']==0 and arrival['auxiliaryActions']==0
assert impact['heroHp']==99900 and impact['attackState']['slows'][0]['appliedPercentRaw']==500 and impact['auxiliaryActions']==1
for key in ['roots','damageClocks','projectilePositions','slows']:assert cleanup['attackState'][key]==[]
assert cleanup['heroHp']==99900 and cleanup['auxiliaryActions']==0
assert [state(n)['roots'][0]['skillId'] for n in ['golem-first','golem-second','golem-third-enter']]==[20660,20661,20664]
assert state('golem-third-enter')['slots'][0]['selectedSkill']==20660
third=state('golem-third-hurt');assert third['latestDamage']['combineId']==20730 and third['latestDamage']['rawBeforeModifiers']==380
assert receipt('golem-third-hurt')['heroHp']==99240 and third['roots'][0]['skillId']==20664
before=receipt('normal-camps-before');after=receipt('normal-camps-after')
assert before['running']==after['running']=='false' and len(json.loads(before['monsters']))==len(json.loads(after['monsters']))==20
assert 0<float(after['playerHp'])<float(before['playerHp'])
selected=[m for m in json.loads(after['monsters']) if m['campId']==after['selectedCamp']]
assert len(selected)==2 and all(0<m['hp']<m['maxHp'] and m['aggressorId'] is not None for m in selected)
for p in ART.glob('*log.json'):assert read(p)==[],p.name
seal_path='public/reference/native-jungle-combat/jungle-attack-integration.json';seal=read(ROOT/seal_path)
assert record(seal_path)['sha256']=='cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'
for row in seal['implementation']:assert record(row['path'])['sha256']==row['sha256'],row['path']
bundle='dist/dev-fixtures/jungle-attacks/scene.js';source_map=read(ROOT/(bundle+'.map'));compiled=[]
for path in ['src/game.ts','src/native-jungle.ts','src/browser-jungle-gameplay.ts','src/native-jungle-projectile-slow.ts']:
 matches=[s for name,s in zip(source_map['sources'],source_map['sourcesContent']) if name.endswith('/'+path)]
 assert len(matches)==1 and hashlib.sha256(matches[0].encode()).hexdigest()==record(path)['sha256'],path
 compiled.append(record(path))
test_log=Path('/tmp/hok-jungle-attacks-tests.log');text=test_log.read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',text).group(1)) for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']==2363 and sum(counts[k] for k in ['fail','cancelled','skipped','todo'])==0
build_log=Path('/tmp/hok-jungle-attacks-build.log');assert '✓ built in ' in build_log.read_text()
entry=re.search(r'src="(/assets/index-[^"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
native_root='/Users/teodev/Developer/hok-reference/recovered/arthur-solo/'
native_records=[]
for path,sha in [
 ('monster-attack-current-root-handoff-1029-iy.json','d771a0ab9df6a50e467ad711948338911f1dd3bfee8eae4529922a7ab32199d4'),
 ('monster-candidate67-resource-clock-1029-jd/candidate67-handoff.json','09bc62fbafdbf9cedbe16884c5ef0e4798ab8ece88fdc9a342637996e7c82ea4'),
 ('monster-candidate67-track-ids-1029-jf/track-ids-handoff.json','2ca4da0cfb8cb8c5abc276654fe209feb28fed16249b2927a266b8dcbde3429c'),
 ('monster-selected-track-templates-1029-jg/selected-template-handoff.json','22047db4c2696e324823307789253085c6339c15f46ce099860c68270a69df28'),
 ('monster-selected-track-flags-1029-jh/runtime-flags-handoff.json','266632bb2881bf611c7c2c452ed44b62cb406aff0986dd067930b73bd2df3819'),
 ('monster-stored-result-header-1029-ji/stored-result-header-handoff.json','da88f1e97cc8eb96a2be6bb42a3ed96ea964d41a106ea4ef8be561b2bc6b6dea'),
 ('monster-stored-result-key1-1029-jj/key1-handoff.json','7fccaeafdc15989c2479bb05ba0d65959c85bfd0a548cb2107a8561a7b791779')]:
 r=record(native_root+path);assert r['sha256']==sha;native_records.append(r)
proofs=['ordinary-actions','box-attacks','direct-attacks','projectile-attacks','browser-attack-runtime','function-selector','change-skill','projectile-slow','projectile-slow-auxiliary']
report=dict(checkpoint='Timed ordinary jungle attacks in Game',createdAt=datetime.now(timezone.utc).isoformat(),
 status='Progress toward active full core-gameplay goal; completion remains unfulfilled',previousGoalTurnClassification='progress',
 productionChange='Connect all20 ordinary camp members to14 source action roots with separate query/release/flight/hurt clocks, slot cycles, controls, slow and11002 cleanup; remove normal-camp instant hit/1300ms fallback.',
 observations=observations,normalCampCombat=dict(logicalBefore=json.loads(before['camps'])['clockMs'],logicalAfter=json.loads(after['camps'])['clockMs'],heroHpBefore=float(before['playerHp']),heroHpAfter=float(after['playerHp']),selectedMembers=selected),
 nativeClockCompatibility=dict(rootSkill=20631,rootRateRaw=[10000,10000],rootCurrentMs=1254,sourceCompatibleA1E1RateRaw=[1,1],candidateCurrentMs=792,
  storedTrack1Word='03000100',storedTrack1LowBit=0,track8ProcessedMarker=1,track9ProcessedMarker=0,
  currentConditionArraysRead=False,allRequiredStoredKeysRead=False,nativeBranchOrHpRequestProved=False,nativeParentageOrHpRequestProved=False,records=native_records),
 tests=dict(command='npm test',counts=counts,log=record(test_log)),build=dict(command='npm run build',log=record(build_log),entry=record(ROOT/'dist'/entry.lstrip('/')),chunkSizeWarning=True),
 proofs=[record(seal_path)]+[record('public/reference/native-jungle-combat/'+p+'.json') for p in proofs],
 implementation=[record(r['path']) for r in seal['implementation']],fixtureSourceBindings=compiled,fixtureBundle=record(bundle),
 verificationImplementation=[record(p) for p in ['tests/browser-jungle-game-integration.test.mjs','tests/browser-jungle-camps.test.mjs','tests/native-jungle.test.mjs',
  'tests/browser-jungle-gameplay.test.mjs','tools/interaction/jungle-attacks-scene.ts','tools/interaction/jungle-attacks-scene.html',
  'tools/interaction/build-jungle-attacks-scene.mjs','tools/reference/build_browser_jungle_attacks_checkpoint.py']],
 browserArtifacts=[record(p) for p in sorted(ART.iterdir())],
 qualifications=['Browserunitrate1/1 is explicit for all roots/children. Only the frozen native20631 root and source-name-compatible A1E1 candidate have these observed rates; other native attack rates/cadence are not certified.',
  'Native candidate67 matches Jaguar/hero roles and the original20630 A1E1 resource-name hash/length/track count. Historical parentage, current combine context, complete program bytes and HP-request delivery remain unproved.',
  'Current native Track1 stored result03000100 is reproduced by the original host-only getter after three signed-key comparisons. Track8 has its processed marker and Track9 does not. Other required keys/current condition arrays and event/SSF dispatch remain unobserved; this is not a complete conditional-branch or HP proof.',
  'Root1254/child792 browser clocks are compatible with the two frozen native clocks; matching clocks do not establish full timing or HP parity. Native update-depth144 is not an ancestry field.',
  'Game uses its existing retaliation/group-help and pursuit/leash rules with current-root wait. Full native readiness, eligible BT phases, hard-control interruption and AI remain unfinished.',
  'Accepted quantized ray, unit-scale birth, flat/cell0 initialized shapes, configured hero spheres, Game-order enumeration, absent hunter/mode buffs, root-time AD snapshots and direct requested physical commits are explicit browser inputs.',
  'Bluebird206001 uses source500 basis=5percent/layer, rule3 replacement1→2→3→1, saved restoration and nominal2000 strict-crossing cleanup. Game immune suppression, resistance0, synchronous completed old leave and deferred new entry are selected policies; full duration/stop modifiers remain open.',
  'Shared11002 helpers preserve separate target-list admission and deferred clocks. Its source particle/resource receiver, other projectile effects and full native rendering remain unfinished; flights use the existing browser marker.',
  'Lizard separate206001 query remains an explicit unsupported diagnostic. Nonhero query categories, native targeting/visibility, geometry/providers, final HP/shield/hooks and complete gameplay fidelity remain unfinished.',
  'Prepared isolated attack scenes disable AI/waves/regen/camp births. The normal-camp scene uses real Game scheduler/AI with one prepared level4Arthur, not a paired full5v5 native match.'])
out=ROOT/'docs/native-browser-jungle-attacks-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),tests=counts['tests'],browserScenarios=len(observations),ordinaryMembers=20,roots=14)))
