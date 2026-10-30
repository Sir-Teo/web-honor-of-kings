#!/usr/bin/env python3
"""Immutable Game-only XP integration, after explicit freeze and final XP source proofs."""
import argparse,hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
PINS={
 'historicalAlternate':('public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'),
 'historicalMonster':('public/reference/native-hud-overhead/monster-overhead-integration.json','831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7'),
 'historicalCamps':('public/reference/native-entities/jungle-source-camp-integration.json','ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237'),
 'historicalRewards':('public/reference/native-entities/creep-reward-integration.json','3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f')}
BASELINE='9beac37e0825050bbc7da73c57e7d5255e7cbced9aa17f4fa86f0e8b1627458d'
CHECKPOINTS=[('docs/native-browser-jungle-camps-validation.json','9aa43b3e59056619442eb8370bdf769974fe0a6f4dfe2b59cb8d44c1a83a7fda',2228),
 ('docs/native-browser-creep-income-validation.json','39a4ee30ba60be9e80f4d20d2c24d33048cc95377568f7df321ce9d898136804',2262)]
ap=argparse.ArgumentParser();ap.add_argument('--source-frozen',action='store_true');ap.add_argument('--game-sha256',required=True)
ap.add_argument('--xp-proof',action='append',required=True,help='Final name=repository/path=sha256')
ap.add_argument('--helper',action='append',required=True,help='role=repository/path')
ap.add_argument('--helper-sha256',action='append',required=True,help='role=explicitFrozenDigest')
ap.add_argument('--profile-binding',action='append',default=[],help='role=SOURCE_CONSTANT containing JSON URL/SHA')
ap.add_argument('--fixture-helper',action='append',default=[],help='Optional test setup helper name=repository/path=explicitFrozenDigest')
a=ap.parse_args();assert a.source_frozen,'Explicit root source freeze is required'
old={};dependencies=[]
for name,(path,digest)in PINS.items():
 b=(ROOT/path).read_bytes();assert sha(b)==digest,('Historical seal changed',name);old[name]=json.loads(b)
 dependencies.append(dict(name=name,path=path,sha256=digest));g=old[name]['generator'];assert sha((ROOT/g['path']).read_bytes())==g['sha256']
for item in a.xp_proof:
 name,path,digest=item.split('=',2);assert name not in {d['name']for d in dependencies};assert sha((ROOT/path).read_bytes())==digest,('Final XP source changed',name)
 dependencies.append(dict(name=name,path=path,sha256=digest))
reward=old['historicalRewards'];baseline=next(r for r in reward['implementation']if r['path']=='src/game.ts');assert baseline==dict(role='game',path='src/game.ts',sha256=BASELINE)
historicalDeps=[]
for name,p in old.items():
 for d in p['dependencies']:
  path=d.get('path')or'public'+d['url'];assert sha((ROOT/path).read_bytes())==d['sha256'],('Historical dependency changed',path)
  historicalDeps.append(dict(proofPath=PINS[name][0],name=d['name'],path=path,sha256=d['sha256']))
rewardHelpers=[r for r in reward['implementation']if r['path']!='src/game.ts'];assert len(rewardHelpers)==5
for r in rewardHelpers:assert sha((ROOT/r['path']).read_bytes())==r['sha256'],('Reward helper changed',r['path'])
campMembers=reward['previousCampImplementationsUnchanged'];assert len(campMembers)==5
for r in campMembers:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert next(r for r in campMembers if r['role']=='main')['sha256']=='59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197'
preserved=reward['preservedHistoricalBindings'];assert len(preserved)==29
for b in preserved:
 assert sha((ROOT/b['proofPath']).read_bytes())==b['proofSha256'];p=json.loads((ROOT/b['proofPath']).read_bytes())
 assert [r for r in p[b['collection']]if r['path']==b['historical']['path']]==[b['historical']]
 assert sha((ROOT/b['terminal']['path']).read_bytes())==b['terminal']['sha256']
assert any(b['terminal']['path']=='src/native-battlefield.ts' and b['terminal']['sha256']=='4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'for b in preserved)
campBindings=reward['sourceCampBindingsUnchanged']
for rows in campBindings.values():
 for r in rows:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
history=[]
for path,digest,count in CHECKPOINTS:
 b=(ROOT/path).read_bytes();assert sha(b)==digest;checkpoint=json.loads(b);assert checkpoint['tests']['counts']['tests']==checkpoint['tests']['counts']['pass']==count
 history.append(dict(path=path,sha256=digest,counts={'tests':count,'pass':count},scope='Historical checkpoint only; not this XP implementation validation.'))
roles={'game':'src/game.ts'}
for item in a.helper:
 role,path=item.split('=',1);assert role not in roles and path not in roles.values();roles[role]=path
implementation=[dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))for role,path in roles.items()]
assert {'src/native-hero-xp.ts','src/native-hero-xp-profile.ts'}<=set(roles.values()),'Freeze must bind the actual XP helper and generated profile'
expected=dict(item.split('=',1)for item in a.helper_sha256);assert set(expected)==set(roles)-{'game'}
for r in implementation:
 if r['role']!='game':assert r['sha256']==expected[r['role']],('Frozen XP helper changed',r['path'])
current=implementation[0];assert current['sha256']==a.game_sha256 and current['sha256']!=BASELINE,'Frozen Game transition differs'
profileBindings=[]
for item in a.profile_binding:
 role,constant=item.split('=',1);path=roles[role];binding=json.loads(re.search(r'export const '+re.escape(constant)+r' = (.*?) as const;',(ROOT/path).read_text(),re.S).group(1))
 assert any(d['path']=='public'+binding['url'] and d['sha256']==binding['sha256']for d in dependencies),'XP profile must bind a final source dependency'
 profileBindings.append(dict(path=path,sha256=sha((ROOT/path).read_bytes()),constant=constant,source=binding))
assert any(b['path']=='src/native-hero-xp-profile.ts' and b['constant']=='NATIVE_HERO_XP_SOURCE'for b in profileBindings),'The generated XP profile/source edge must be authenticated'
fixtures=[]
for item in a.fixture_helper:
 name,path,digest=item.split('=',2);assert sha((ROOT/path).read_bytes())==digest;fixtures.append(dict(name=name,path=path,sha256=digest,scope='Test setup only, not production progression.'))
verifier=reward['testChainVerifier'];assert sha((ROOT/verifier['path']).read_bytes())==verifier['sha256'],'Authenticated verifier must remain unchanged'
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Additive prepared hero XP production snapshot. Game alone supersedes the immutable reward Game row; all historical camp/reward/render sources remain unchanged.',
 dependencies=dependencies,historicalDependenciesUnchanged=historicalDeps,rewardImplementationsUnchanged=rewardHelpers,
 previousCampImplementationsUnchanged=campMembers,preservedHistoricalBindings=preserved,sourceCampBindingsUnchanged=campBindings,
 historicalCheckpointsUnchanged=history,implementation=implementation,profileBindings=profileBindings,fixtureHelpers=fixtures,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=PINS['historicalRewards'][0],proofSha256=PINS['historicalRewards'][1],collection='implementation',role='game',sha256=BASELINE)],current=current,
  reason='Parent-reviewed hero XP threshold/carry/cap adapter replaces the earlier generic browser progression, preserving reward amount/share/recipient helpers.')],
 testChainVerifier=verifier,integration=dict(scope='Prepared installed-source XP curve/progression adapter only; reward calculation and distribution remain separately sealed.',
  browserPolicies=['Browser award delivery and initial hero state are explicit adapters, not observations of native callback delivery.',
   'Current installed table/curve/cap evidence retains its own mode/context/override qualifications.',
   'Threshold/carry/cap arithmetic does not establish every native level-up stat, skill, UI or lifecycle side effect.']),
 admission=dict(historicalProofsRewritten=False,gameOnlySupersession=True,productionImplementationSnapshot=True,xpSourceDependenciesPinned=True,
  explicitSourceCurveAdapter=True,nativeLevelUpSideEffectsComplete=False,actualNativePayoutDeliveryObserved=False,nativeCampLifecycleCompletion=False,nativeRenderingParity=False),
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
 limits=['Only Game changes from the prior reward implementation; its five reward helpers and all camp/render historical bindings remain hash-checked.',
  'The previous 2228/2262-pass checkpoints are preserved as historical results and are not relabeled as XP validation.',
  'All test-chain successor stages are explicitly pinned; no current-file hash is skipped and no future successor is auto-discovered.',
  'Future implementation changes require another immutable addendum.'])
content=(json.dumps(proof,indent=2)+'\n').encode()
for r in implementation+dependencies+historicalDeps+rewardHelpers+campMembers+fixtures:assert sha((ROOT/r['path']).read_bytes())==r['sha256'],('Source changed during seal',r['path'])
for r in history:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/verifier['path']).read_bytes())==verifier['sha256']
out=ROOT/'public/reference/native-entities/hero-xp-integration.json'
if out.exists():assert out.read_bytes()==content,'Immutable XP integration differs; use a new addendum'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out),sha256=sha(content),implementations=len(implementation),unchangedRewardHelpers=len(rewardHelpers))))
