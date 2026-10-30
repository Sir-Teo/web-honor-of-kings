#!/usr/bin/env python3
"""Validate saved browser gold receipts against the frozen Game/source binding."""
import hashlib,json,re
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];ART=ROOT/'docs/verification/passive-gold-1029'
def read(path):return json.loads(Path(path).read_text())
def record(path):
 p=Path(path);p=p if p.is_absolute() else ROOT/p;b=p.read_bytes()
 return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
expected={'initial':(0,300,False),'before':(29040,300,False),'start':(30030,303,False),
 'dead':(30030,303,True),'second':(31020,306,True),'paused':(31020,306,True),'later':(40062,333,True)}
observations=[]
for name,(time,gold,dead) in expected.items():
 r=read(ART/(name+'.json'));d=r['battleGold']
 assert (r['logicalMs'],r['playerGold'],r['allyGold'],r['allyDead'])==(time,gold,gold,dead),name
 assert r['minionGold']==300 and r['playerXp']==r['allyXp']==0
 assert d['rawAutoXpApplied'] is False and d['currentNativeManagerObserved'] is False
 assert d['incomeModifiersInstalled'] is False and d['profile']=='prepared-normal-Map20011-default-rule1'
 assert r['frame']['logicFrames']==r['frame']['actorFrames']==r['frames'] and r['frame']['pendingActorMs'] is None
 observations.append(dict(scenario=name,logicalMs=time,goldPerHero=gold,allyDead=dead,diagnostics=d))
assert read(ART/'second.json')==read(ART/'paused.json')
assert read(ART/'later.json')['battleGold']['goldAwarded']==66
assert read(ART/'later.json')['battleGold']['heroAwards']==22
assert read(ART/'browser-log.json')==[]
proof='public/reference/native-entities/passive-battle-gold.json';seal_path='public/reference/native-entities/passive-battle-gold-integration.json';seal=read(ROOT/seal_path)
for row in seal['implementation']:assert record(row['path'])['sha256']==row['sha256'],row['path']
test_log=Path('/tmp/hok-passive-gold-tests.log');text=test_log.read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',text).group(1)) for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>2289 and sum(counts[k] for k in ['fail','cancelled','skipped','todo'])==0
build_log=Path('/tmp/hok-passive-gold-build.log');assert '✓ built in ' in build_log.read_text()
entry=re.search(r'src="(/assets/index-[^"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
bundle_map=read(ROOT/'dist/dev-fixtures/battle-gold/scene.js.map');fixture_bindings=[]
for path in ['src/game.ts','src/native-passive-gold.ts','src/native-passive-gold-profile.ts']:
 matches=[s for name,s in zip(bundle_map['sources'],bundle_map['sourcesContent']) if name.endswith('/'+path)]
 assert len(matches)==1 and hashlib.sha256(matches[0].encode()).hexdigest()==record(path)['sha256'],path
 fixture_bindings.append(record(path))
native=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/monster-attack-current-root-handoff-1029-iy.json')
assert record(native)['sha256']=='d771a0ab9df6a50e467ad711948338911f1dd3bfee8eae4529922a7ab32199d4'
n=read(native);assert n['frozen']['action']['rate110_118']==[10000,10000] and n['frozen']['currentSlotID']==20631
native_headers=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/monster-action-manager-header-1029-iz/header-handoff.json')
native_entries=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/monster-action-map-87-entries-1029-ja/entries-handoff.json')
assert record(native_headers)['sha256']=='f3ab541152bb730f28efe3f6cfb9df54f1db092651f9f5912e97aae774ebe620'
assert record(native_entries)['sha256']=='8403eebb587d39a742b7b4e6f2afb28db8be685e47f681700a6d22543c8fbf0c'
report=dict(checkpoint='Recovered passive battle gold in Game',createdAt=datetime.now(timezone.utc).isoformat(),
 status='Progress toward active full core-gameplay goal; completion remains unfulfilled',previousGoalTurnClassification='progress',
 productionChange='Replace continuous3gold/second frommatchstart with source global integer pulses; ordinary prepared rule1 starts nonzero gold at30seconds.',
 observations=observations,tests=dict(command='npm test',counts=counts,log=record(test_log)),
 build=dict(command='npm run build',log=record(build_log),entry=record(ROOT/'dist'/entry.lstrip('/')),chunkSizeWarning=True),
 proofs=[record(proof),record(seal_path),record('public/reference/native-jungle-combat/browser-attack-runtime.json'),
  record('public/reference/native-jungle-combat/function-selector.json'),record('public/reference/native-jungle-combat/change-skill.json')],
 implementation=[record(r['path']) for r in seal['implementation']],
 verificationImplementation=[record(p) for p in ['tests/browser-passive-gold.test.mjs','tests/game.test.mjs',
  'tools/interaction/battle-gold-scene.ts','tools/interaction/battle-gold-scene.html','tools/interaction/build-battle-gold-scene.mjs',
  'tools/reference/build_browser_passive_gold_checkpoint.py']],
 fixtureBundle=record('dist/dev-fixtures/battle-gold/scene.js'),fixtureSourceBindings=fixture_bindings,
 browserArtifacts=[record(p) for p in sorted(ART.iterdir())],
 nativeAttackProgress=dict(handoff=record(native),observedSkill=20631,observedRate=[10000,10000],pausedFrame=4156,logicalMs=274296,
  isolatedDamageOrCadence=False,ordinaryGameAttackRuntimeInstalled=False,
  managerHeader=record(native_headers),rawActionMapEntries=record(native_entries),activeEntries=87,entryBytes=2784,entryPointeesFollowed=False),
 preparedAttackProgress=dict(ordinaryMembers=20,roots=14,independentChildren=True,sourceDamageFiltersAndSkillChanges=True,
  gameRuntimeInstalled=False,sourceConditionalFiltersPreserveDisabledTracks=True,smallBoarFiltersDiffer=True),
 qualifications=['Default dynamic rule1, scale1000, ordinary hero property byteAD clear and absent gold modifiers are explicit browser inputs; the current installed native DynamicPropertyManager profile has not been captured.',
  'The source global interval clock retains backlog and emits atmostone worker perupdate. It is not a continuous perhero accumulator.',
  'Dead heroes remain eligible under this ordinary source property predicate. Full owner/property remapping, gold setter observers, compensation, doublegold and buff effects remain separate.',
  'Raw automatic XP metadata is deliberately not awarded; its compensation/delivery path remains unfinished.',
  'Browser observations use an isolated twohero/minion scene with AI, waves and camp births disabled; no native passive payout execution is claimed.',
  'Native Jaguar20631 rate1 is an observed frozen root.20630 rate, child damage requests, attackcadence and complete native AI remain unproved.',
  'The prepared all14root attack runtime and isolated instant-hit baseline are source/development progress. Normal Game jungle attacks still use their old instant fallback until the runtime is connected.'])
out=ROOT/'docs/native-browser-passive-gold-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),tests=counts['tests'],browserScenarios=len(observations),goldAt40062=333)))
