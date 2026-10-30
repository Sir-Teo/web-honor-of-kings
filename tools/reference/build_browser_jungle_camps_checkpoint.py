#!/usr/bin/env python3
"""Validate saved browser observations and bind the source-camp gameplay checkpoint."""
import hashlib,json,re
from collections import Counter
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/'docs/verification/jungle-camps-1029'
def read(path):return json.loads(Path(path).read_text())
def record(path):
 p=Path(path);p=p if p.is_absolute() else ROOT/p;b=p.read_bytes()
 return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
def capture(name):
 d=read(ART/(name+'.json'));return d.get('controls',d)
def state(name):return json.loads(capture(name)['camps'])
def monsters(name):return json.loads(capture(name)['monsters'])
source_path=ROOT/'public/reference/native-jungle-config/browser-fixed-camps.json'
source=read(source_path);ordinary=[c for c in source['groups'] if c['classification']=='ordinary-camp']
expected=Counter(m['configuredKey'] for c in ordinary for m in c['members'])
assert len(ordinary)==16 and sum(expected.values())==20
assert state('initial')['clockMs']==0 and monsters('initial')==[]
first=monsters('spawned');assert Counter(u['key'] for u in first)==expected and len({u['id'] for u in first})==20
assert sum(c['living'] for c in state('spawned')['camps'])==20
selected=capture('spawned')['selectedCamp'];first_members=[u for u in first if u['campId']==selected]
assert len(first_members)==2 and {u['key'] for u in first_members}=={'266008:1','2660081:1'}
assert all(u['hp']==u['maxHp'] for u in first_members)
combat=capture('combat');hurt=[u for u in monsters('combat') if u['campId']==selected]
assert len(hurt)==2 and combat['running']=='false'
damage={u['key']:next(old['hp'] for old in first_members if old['id']==u['id'])-u['hp'] for u in hurt}
assert set(damage.values())=={1404} and len({u['aggressorId'] for u in hurt})==1
assert 0<float(combat['playerHp'])<float(capture('spawned')['playerHp'])
hud=next(d for d in read(ART/'combat.json')['hud'] if 'nativeMonsterOverhead' in d)
assert json.loads(hud['nativeMonsterOverheadFallbacks'])==[]
draws=json.loads(hud['nativeMonsterOverhead']);assert {d['id'] for d in draws}=={u['id'] for u in hurt}
assert all(d['profile']=='7' and d['draws']==2 for d in draws)
cleared=state('cleared');clear_camp=next(c for c in cleared['camps'] if c['id']==selected)
group=next(g for g in ordinary if g['id']==selected)
assert clear_camp['living']==0 and clear_camp['birthDueMs']==cleared['clockMs']+group['spawnIntervalMs']
assert sum(c['living'] for c in cleared['camps'])==18
fresh=monsters('respawned');fresh_members=[u for u in fresh if u['campId']==selected]
assert Counter(u['key'] for u in fresh)==expected and len(fresh_members)==2
assert all(u['hp']==u['maxHp'] for u in fresh_members)
assert not {u['id'] for u in fresh_members}&{u['id'] for u in first_members}
assert not {u['spawnId'] for u in fresh_members}&{u['spawnId'] for u in first_members}
assert all(u['maxHp']>next(old['maxHp'] for old in first_members if old['key']==u['key']) for u in fresh_members)
assert next(c for c in state('respawned')['camps'] if c['id']==selected)['cycle']==2
normal=read(ART/'normal-match.json');normal_state=json.loads(normal['jungleCamps']);normal_units=json.loads(normal['jungleActors'])
assert normal_state['clockMs']>31020 and Counter(u['key'] for u in normal_units)==expected
assert len(normal_units)==20 and sum(c['living'] for c in normal_state['camps'])==20
for name,units in [('normal-match-renderer',normal_units),('respawned-renderer',fresh)]:
 d=next(d for d in read(ART/(name+'.json')) if 'nativeJungleVisuals' in d)
 visuals=json.loads(d['nativeJungleVisuals']);assert len(visuals)==20
 assert {u['id'] for u in visuals}=={u['id'] for u in units}
 assert len({u['modelId'] for u in visuals})==10
for name in ['fixture-log','normal-match-log']:assert read(ART/(name+'.json'))==[]
seal_path=ROOT/'public/reference/native-entities/jungle-source-camp-integration.json';seal=read(seal_path)
assert record(seal_path)['sha256']=='ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237'
for row in seal['implementation']:assert record(row['path'])['sha256']==row['sha256']
test_log=Path('/tmp/hok-source-camps-tests.log');text=test_log.read_text()
counts={key:int(re.search(r'ℹ '+key+r' (\d+)',text).group(1)) for key in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>=2228 and sum(counts[k] for k in ['fail','cancelled','skipped','todo'])==0
build_log=Path('/tmp/hok-source-camps-build.log');assert '✓ built in ' in build_log.read_text()
entry=re.search(r'src="(/assets/index-[^"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
proofs=['public/reference/native-jungle-config/browser-fixed-camps.json','public/reference/native-jungle-combat/basic-metrics.json',
 'public/reference/native-entities/jungle-source-camp-integration.json','public/reference/native-entities/jungle-born-live-window.json']
artifacts=[record(p) for p in sorted(ART.iterdir()) if p.suffix in ['.json','.jpg']]
report=dict(checkpoint='Normal ordinary jungle camp gameplay',createdAt=datetime.now(timezone.utc).isoformat(),
 status='Progress toward active full core-gameplay goal; completion remains unfulfilled',previousGoalTurnClassification='progress',
 productionChange='Replace six invented monsters with20 exact configured members of16 selected-scene ordinary camps, authored timers and linked-group rearm.',
 observations=dict(initialLogicalMs=0,firstCampCheckpointMs=state('spawned')['clockMs'],ordinaryGroups=16,configuredMembers=20,uniqueConfiguredKeys=len(expected),
  actualSourceModelInstances=20,uniqueModels=10,whirlingStrikeDamageByMember=damage,retaliationObserved=True,selectedCamp=selected,
  fullClearClockMs=cleared['clockMs'],nextBirthMs=clear_camp['birthDueMs'],authoredRespawnIntervalMs=group['spawnIntervalMs'],
  secondCycleClockMs=state('respawned')['clockMs'],freshActorIds=[u['id'] for u in fresh_members],freshMaximumHp={u['key']:u['maxHp'] for u in fresh_members},
  normalMatchClockMs=normal_state['clockMs'],normalMatchConfiguredMembers=20,finalBrowserWarningsOrErrors=0),
 tests=dict(command='npm test',counts=counts,log=record(test_log)),build=dict(command='npm run build',log=record(build_log),entry=record(ROOT/'dist'/entry.lstrip('/')),chunkSizeWarning=True),
 proofs=[record(p) for p in proofs],implementation=[record(r['path']) for r in seal['implementation']],
 verificationImplementation=[record(p) for p in ['tests/browser-jungle-camps.test.mjs','tools/interaction/jungle-camps-scene.ts','tools/interaction/jungle-camps-scene.html','tools/interaction/build-jungle-camps-scene.mjs','tools/reference/build_browser_jungle_camps_checkpoint.py']],
 fixtureBundle=record('dist/dev-fixtures/jungle-camps/scene.js'),browserArtifacts=artifacts,
 verificationRepairs=['Verification fixture initially omitted the required load progress callback; repaired before the final observations. Its earlier console receipt is retained.',
  'Verification Run/Pause labeling and automatic combat pause were repaired before final captures. Earlier exploratory combat receipt remains separate.'],
 qualifications=['The16 ordinary groups are an explicit selected-scene implementation stage. Five staged objectives, two auxiliary spawns and12 authored-only definitions remain retained, with completion open.',
  'The source initial visitation order and the omission of ten startup1642 groups remain unresolved;20 configured actors are not a native initial-set certification.',
  'Availability uses max(display delay, authored ForbidSelectTime, nominal50028 duration2000) at selected unit rate. Early born actors, display, native Forbid controllers and force-valid-position cleanup remain unimplemented.',
  'Positive Game damage supplies retaliation and group help; Game deaths supply member completion. Complete native attacker/help/event/HP-zero admission and respawn callback modifiers remain unresolved.',
  'Source-configured range with zero extra range and source raw movement speed are connected. Attack cadence, release/projectile behavior, leash/regen, rewards and complete combat AI retain provisional behavior.',
  'This is browser runtime and rendered-asset evidence; no comprehensive paired native timing, damage, animation or pixel parity is claimed.'])
out=ROOT/'docs/native-browser-jungle-camps-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),tests=counts['tests'],normalMatchActors=20,respawnCycle=2,browserErrors=0)))
