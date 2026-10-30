#!/usr/bin/env python3
"""Verify saved XP/Game observations and the frozen source progression binding."""
import hashlib,json,re
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];ART=ROOT/'docs/verification/hero-xp-1029'
def read(path):return json.loads(Path(path).read_text())
def record(path):
 p=Path(path);p=p if p.is_absolute() else ROOT/p;b=p.read_bytes()
 return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
def captured(name):return read(ART/(name+'.json'))
def receipt(name):return json.loads(captured(name)['receipt'])
initial=json.loads(captured('initial')['player']);assert (initial['level'],initial['xp'],initial['xpNext'],initial['skillPoints'])==(1,0,160,0)
expected={'carry180':(180,2,20,298,1,[2]),'exact160':(160,2,0,298,1,[2]),'level4':(904,4,0,524,3,[2,3,4]),
 'cap-overflow':(1000000000,15,2202,2202,14,list(range(2,16))+[15]),'cap-refresh':(1,15,2202,2202,14,[15])}
observations=[]
for name,(amount,level,xp,next_xp,points,requests) in expected.items():
 r=receipt(name);after=r['after'];diag=r['diagnostics'];assert r['scalarDelta']==amount
 assert (after['level'],after['xp'],after['xpNext'],after['skillPoints'])==(level,xp,next_xp,points)
 assert diag['latest']['levelSetterRequests']==requests and diag['latest']['cap']==15
 assert diag['outerModifiersInstalled'] is False and diag['nativeLevelObserversComplete'] is False
 assert 0<after['hp']<after['maxHp'] and 0<after['mana']<after['maxMana']
 observations.append(dict(scenario=name,scalarDelta=amount,after=after,levelSetterRequests=requests))
assert tuple(receipt('carry180')['after'][k] for k in ['hp','maxHp','mana','maxMana'])==(1409,3523,240,685)
assert receipt('cap-refresh')['before']==receipt('cap-refresh')['after']==receipt('cap-overflow')['after']
for name in ['browser-log','combat-regression-log']:assert read(ART/(name+'.json'))==[]
combat=captured('combat-regression');assert combat['jungleKey']=='266023:1'
assert int(combat['monsterMaxHp'])-int(combat['monsterHp'])==592
assert json.loads(combat['ultimate'])['appliedHurts']==2
source_path='public/reference/native-entities/hero-xp-progression.json';source=read(ROOT/source_path)
assert record(source_path)['sha256']=='79fc22e127dcde31d142d9c7950134768f7eab6bc3a76aa52b32c2c1fcb38d2b'
assert source['profile']['groupId']==1 and source['profile']['contextSelectorRaw']==0 and source['profile']['cap']==15
assert len(source['current']['selectedRows'])==25 and source['current']['remapFlag30']==0
assert source['table']['fullCurrentSourceEquality'] is True
seal_path='public/reference/native-entities/hero-xp-integration.json';seal=read(ROOT/seal_path)
assert record(seal_path)['sha256']=='4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc'
for row in seal['implementation']:assert record(row['path'])['sha256']==row['sha256']
test_log=Path('/tmp/hok-hero-xp-tests.log');text=test_log.read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',text).group(1)) for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>=2289 and sum(counts[k] for k in ['fail','cancelled','skipped','todo'])==0
build_log=Path('/tmp/hok-hero-xp-build.log');assert '✓ built in ' in build_log.read_text()
entry=re.search(r'src="(/assets/index-[^"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
fixtures=['hero-xp','arthur-ultimate','hou-yi-ultimate','jungle-camps','jungle-combat']
report=dict(checkpoint='Recovered hero XP progression in Game',createdAt=datetime.now(timezone.utc).isoformat(),
 status='Progress toward active full core-gameplay goal; completion remains unfulfilled',previousGoalTurnClassification='progress',
 productionChange='Replace180×1.25 estimated XP costs with the current selected source curve, exact signed32 carry and full-bar cap refresh.',
 observations=observations,combatRegression=dict(key='266023:1',damage=592,appliedHurts=2,preparedLevelSource='nativeHeroXpRequiredForLevel169_4=904'),
 nativeProfile=dict(namedTable=158,recordCount=465,recordSize=48,currentSelectedGroup=1,currentRows=25,cap=15,rawSelector=0,actorRemapFlag=0,
  current169Header=source['current']['scalarHeader'],currentGrowthPermission=1,frame=428,logicalMs=28248),
 tests=dict(command='npm test',counts=counts,log=record(test_log)),build=dict(command='npm run build',log=record(build_log),entry=record(ROOT/'dist'/entry.lstrip('/')),chunkSizeWarning=True),
 proofs=[record(source_path),record(seal_path)],implementation=[record(r['path']) for r in seal['implementation']],
 verificationImplementation=[record(p) for p in ['tests/browser-hero-xp.test.mjs','tests/browser-creep-income.test.mjs','tools/interaction/hero-xp-scene.ts',
 'tools/interaction/hero-xp-scene.html','tools/interaction/build-hero-xp-scene.mjs','tools/reference/build_browser_hero_xp_checkpoint.py']],
 fixtureBundles=[record('dist/dev-fixtures/'+name+'/scene.js') for name in fixtures],browserArtifacts=[record(p) for p in sorted(ART.iterdir())],
 qualifications=['The scalar helper consumes an already prepared XP delta; upstream XP shifts/reductions, outer reward modifiers and full observer delivery remain unfinished.',
  'The current captured hero is169. Shared selected curve/remap-off and unchanged142/166/169 config/default-cap inputs define the browser profile for all three heroes.',
  'The captured selector0, selected curve group1 and allocation Soul4 are distinct values. Historical initializer execution and all normal-match mode configurations are not certified.',
  'Game applies its existing stat delta/proportional HP/MP and skill-point policy on actual level changes; complete native level-wrapper callbacks are not claimed.',
  'Five browser scenarios use explicit damaged pools and diagnostic scalar XP. Source native XP grants were not invoked.',
  'The previous2262-test reward checkpoint remains historical; its180-XP outcome has been superseded from2/0 to2/20 by this progression change.',
  'Prepared ordinary monster box/direct/projectile APIs are separate source progress; their accepted rates, scheduler/AI integration and full combat fidelity remain unfinished.'])
out=ROOT/'docs/native-browser-hero-xp-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),tests=counts['tests'],browserScenarios=5,combatRegressionDamage=592)))
