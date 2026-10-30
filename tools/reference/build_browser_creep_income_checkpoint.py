#!/usr/bin/env python3
"""Bind observed browser awards to the frozen creep-income implementation."""
import hashlib,json,re
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];ART=ROOT/'docs/verification/creep-income-1029'
def record(path):
 p=Path(path);p=p if p.is_absolute() else ROOT/p;b=p.read_bytes()
 return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
def read(path):return json.loads(Path(path).read_text())
expected={'jungle-solo':[(106,180)],'jungle-pair':[(91,105),(56,75)],
 'jungle-five':[(61,60),(26,30),(26,30),(26,30),(26,30)],'jungle-far':[(106,180)],
 'lane-solo':[(76,99)],'lane-pair':[(65,57),(40,41)]}
observations=[]
for name,values in expected.items():
 d=read(ART/(name+'.json'));r=json.loads(d['receipt']);income=r['income'];latest=income['latest']
 awards=latest['awards'];assert [(a['gold'],a['experience']) for a in awards]==values
 assert r['dead'] and r['clockMs']==31020 and income['kills']==1 and income['unsupported']==0
 assert income['goldAwarded']==sum(a['gold'] for a in awards)
 assert income['experienceAwarded']==sum(a['experience'] for a in awards)
 for h,a in zip(r['heroes'],awards):
  assert h['id']==a['heroId'] and abs(h['goldDelta']-a['gold'])<1e-8
  assert h['award']==a and h['xp']==0 and h['level']==1
  if a['experience']==180:assert h['levelAfter']==2 and h['xpAfter']==0
  else:assert h['levelAfter']==1 and h['xpAfter']==a['experience']
 assert latest['allocationGroupPolicy']==4 and latest['ordinaryMemberTypes']==[2,3]
 assert not any(latest[k] for k in ['nativeRecipientCallbacksComplete','equipmentAndHunterPoliciesInstalled','outerIncomeModifiersInstalled','nativeFinalCommitComplete'])
 observations.append(dict(scenario=name,key=r['key'],clockMs=r['clockMs'],getterGold=latest['getters']['goldGetter'],
  getterExperience=latest['getters']['experienceGetter'],awards=awards,levelsAfter=[h['levelAfter'] for h in r['heroes']]))
assert read(ART/'browser-log.json')==[]
proof_paths=['public/reference/native-entities/creep-reward-getters.json','public/reference/native-entities/income-share-kernel.json',
 'public/reference/native-entities/creep-reward-recipients.json','public/reference/native-entities/income-current-allocation.json',
 'public/reference/native-entities/creep-reward-integration.json']
seal=read(ROOT/proof_paths[-1]);assert record(proof_paths[-1])['sha256']=='3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f'
for row in seal['implementation']:assert record(row['path'])['sha256']==row['sha256']
test_log=Path('/tmp/hok-creep-income-tests.log');text=test_log.read_text()
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',text).group(1)) for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>=2262 and sum(counts[k] for k in ['fail','cancelled','skipped','todo'])==0
build_log=Path('/tmp/hok-creep-income-build.log');assert '✓ built in ' in build_log.read_text()
entry=re.search(r'src="(/assets/index-[^"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
report=dict(checkpoint='Source creep reward amounts and ordinary allocation',createdAt=datetime.now(timezone.utc).isoformat(),
 status='Progress toward active full core-gameplay goal; fidelity remains unfulfilled',previousGoalTurnClassification='progress',
 productionChange='Configured lane and ordinary jungle kills use source time-dependent getter amounts, separate RANGE/LAST_KILL shares and exact integer stages instead of generic gold/XP.',
 observations=observations,browserErrors=0,sourceCoverage=dict(configuredKeys=47,laneKeys=31,ordinaryJungleKeys=16),
 nativeCurrentAllocation=dict(frame=428,logicalMs=28248,rules=[402,404,419,421],soulId=4,wholeSourceRowBytes=392,
  qualification='Four captured default-grid cells and complete matching rows; settings supplier, full mode identity and actual final payout remain separate.'),
 tests=dict(command='npm test',counts=counts,log=record(test_log)),build=dict(command='npm run build',log=record(build_log),entry=record(ROOT/'dist'/entry.lstrip('/')),chunkSizeWarning=True),
 proofs=[record(p) for p in proof_paths],implementation=[record(r['path']) for r in seal['implementation']],
 verificationImplementation=[record(p) for p in ['tests/browser-creep-income.test.mjs','tests/browser-creep-income-recipients.test.mjs',
 'tools/interaction/creep-income-scene.ts','tools/interaction/creep-income-scene.html','tools/interaction/build-creep-income-scene.mjs','tools/reference/build_browser_creep_income_checkpoint.py']],
 fixtureBundle=record('dist/dev-fixtures/creep-income/scene.js'),browserArtifacts=[record(p) for p in sorted(ART.iterdir())],
 qualifications=['Lethal hurt is a diagnostic input to the actual Game kill path. It does not certify native attack acceptance or final payout events.',
  'Direct unowned hero credit, Game-alive eligibility and common-coordinate inputs are explicit browser bridges. Native redirected credit and eligibility callbacks remain incomplete.',
  'The credited hero is pre-appended without a radius check; other eligible heroes use strict victim-centered10000 raw XZ distance.',
  'The ordinary first two rule members are integrated. Equipment/hunter members, remaining amount/share observers, outer modifiers and native final award setters remain unfinished.',
  'The browser selects allocation group4; the paused native default cells match that selection, without certifying all normal-match mode configurations.',
  'Game currency still includes its provisional continuous passive income, and XP uses the existing level progression. These are separate unfinished economy consumers.',
  'The previous2228-test camp checkpoint and historical integration proofs remain immutable. New Game bytes are authenticated by an additive reward supersession.'])
out=ROOT/'docs/native-browser-creep-income-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),tests=counts['tests'],browserScenarios=len(observations),browserErrors=0)))
