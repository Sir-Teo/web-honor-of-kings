#!/usr/bin/env python3
"""Passive battle GOLD-only Game supersession; explicit freeze and source digests required."""
import argparse,hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
PINS={
 'historicalAlternate':('public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'),
 'historicalMonster':('public/reference/native-hud-overhead/monster-overhead-integration.json','831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7'),
 'historicalCamps':('public/reference/native-entities/jungle-source-camp-integration.json','ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237'),
 'historicalRewards':('public/reference/native-entities/creep-reward-integration.json','3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f'),
 'historicalXp':('public/reference/native-entities/hero-xp-integration.json','4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc')}
BASELINE='2b00fd1ec39b05f08934b40fd84efd4f1992cb3488e6f86b42b32162af11d047'
XP_CHECKPOINT='docs/native-browser-hero-xp-validation.json'
XP_CHECKPOINT_SHA='ed1d29138d2aa4b426802107ac1e75348128dd2143468a72124e4d5d600c684a'
ap=argparse.ArgumentParser();ap.add_argument('--source-frozen',action='store_true');ap.add_argument('--game-sha256',required=True)
ap.add_argument('--gold-proof',action='append',required=True,help='Final name=repository/path=sha256')
ap.add_argument('--helper',action='append',required=True,help='role=repository/path')
ap.add_argument('--helper-sha256',action='append',required=True,help='role=explicitFrozenDigest')
ap.add_argument('--profile-binding',action='append',default=[],help='role=SOURCE_CONSTANT with JSON URL/SHA')
ap.add_argument('--verification',action='append',default=[],help='Optional gold-only name=path=explicitFrozenDigest')
a=ap.parse_args();assert a.source_frozen,'Explicit root source freeze is required'
old={};dependencies=[]
for name,(path,digest)in PINS.items():
 b=(ROOT/path).read_bytes();assert sha(b)==digest,('Historical seal changed',name);old[name]=json.loads(b)
 dependencies.append(dict(name=name,path=path,sha256=digest));g=old[name]['generator'];assert sha((ROOT/g['path']).read_bytes())==g['sha256']
for item in a.gold_proof:
 name,path,digest=item.split('=',2);assert name not in {d['name']for d in dependencies};assert sha((ROOT/path).read_bytes())==digest,('Final gold proof changed',name)
 dependencies.append(dict(name=name,path=path,sha256=digest))
xp=old['historicalXp'];baseline=next(r for r in xp['implementation']if r['path']=='src/game.ts');assert baseline==dict(role='game',path='src/game.ts',sha256=BASELINE)
historicalDeps=[]
for name,p in old.items():
 for d in p['dependencies']:
  path=d.get('path')or'public'+d['url'];assert sha((ROOT/path).read_bytes())==d['sha256'],('Historical dependency changed',path)
  historicalDeps.append(dict(proofPath=PINS[name][0],name=d['name'],path=path,sha256=d['sha256']))
unchangedXp=[r for r in xp['implementation']if r['path']!='src/game.ts'];assert len(unchangedXp)==2
for r in unchangedXp:assert sha((ROOT/r['path']).read_bytes())==r['sha256'],('XP helper/profile changed',r['path'])
unchangedReward=xp['rewardImplementationsUnchanged'];assert len(unchangedReward)==5
unchangedCamp=xp['previousCampImplementationsUnchanged'];assert len(unchangedCamp)==5
for r in unchangedReward+unchangedCamp:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert next(r for r in unchangedCamp if r['role']=='main')['sha256']=='59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197'
preserved=xp['preservedHistoricalBindings'];assert len(preserved)==29
for b in preserved:
 assert sha((ROOT/b['proofPath']).read_bytes())==b['proofSha256'];p=json.loads((ROOT/b['proofPath']).read_bytes())
 assert [r for r in p[b['collection']]if r['path']==b['historical']['path']]==[b['historical']]
 assert sha((ROOT/b['terminal']['path']).read_bytes())==b['terminal']['sha256']
assert any(b['terminal']['path']=='src/native-battlefield.ts' and b['terminal']['sha256']=='4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'for b in preserved)
campBindings=xp['sourceCampBindingsUnchanged']
for rows in campBindings.values():
 for r in rows:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
fixtures=xp['fixtureHelpers']
for r in fixtures:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
historicalCheckpoints=xp['historicalCheckpointsUnchanged']
for r in historicalCheckpoints:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
checkpointBytes=(ROOT/XP_CHECKPOINT).read_bytes();assert sha(checkpointBytes)==XP_CHECKPOINT_SHA;checkpoint=json.loads(checkpointBytes)
assert checkpoint['tests']['counts']['tests']==checkpoint['tests']['counts']['pass']==2289
assert next(r for r in checkpoint['implementation']if r['path']=='src/game.ts')['sha256']==BASELINE
recorded=[]
for collection in ['proofs','implementation','verificationImplementation','fixtureBundles','browserArtifacts']:
 for r in checkpoint[collection]:recorded.append(dict(collection=collection,**r))
assert len(recorded)==29 and len({r['path']for r in recorded})==29
for r in checkpoint['browserArtifacts']:assert sha((ROOT/r['path']).read_bytes())==r['sha256'],'Historical XP browser artifact changed'
roles={'game':'src/game.ts'}
for item in a.helper:
 role,path=item.split('=',1);assert role not in roles and path not in roles.values();roles[role]=path
implementation=[dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))for role,path in roles.items()]
assert {'src/native-passive-gold.ts','src/native-passive-gold-profile.ts'}<=set(roles.values()),'Freeze must bind actual GOLD helper/profile'
expected=dict(item.split('=',1)for item in a.helper_sha256);assert set(expected)==set(roles)-{'game'}
for r in implementation:
 if r['role']!='game':assert r['sha256']==expected[r['role']],('Frozen gold helper changed',r['path'])
current=implementation[0];assert current['sha256']==a.game_sha256 and current['sha256']!=BASELINE,'Frozen Game transition differs'
bindings=[]
for item in a.profile_binding:
 role,constant=item.split('=',1);path=roles[role];binding=json.loads(re.search(r'export const '+re.escape(constant)+r' = (.*?) as const;',(ROOT/path).read_text(),re.S).group(1))
 assert any(d['path']=='public'+binding['url'] and d['sha256']==binding['sha256']for d in dependencies),'Gold profile must bind its final source proof'
 bindings.append(dict(path=path,sha256=sha((ROOT/path).read_bytes()),constant=constant,source=binding))
assert any(b['path']=='src/native-passive-gold-profile.ts' and b['constant']=='NATIVE_PASSIVE_GOLD_SOURCE'for b in bindings),'GOLD profile/source edge must be authenticated'
verification=[]
for item in a.verification:
 name,path,digest=item.split('=',2);assert 'jungle-attacks'not in path,'Independent next-turn preparation is outside GOLD integration'
 assert sha((ROOT/path).read_bytes())==digest;verification.append(dict(name=name,path=path,sha256=digest,scope='Frozen gold verification source only.'))
verifier=xp['testChainVerifier'];assert sha((ROOT/verifier['path']).read_bytes())==verifier['sha256'],'Frozen chain utility must remain unchanged'
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Additive passive battle GOLD-only production snapshot. Game alone supersedes the XP Game row; all prior proofs and source/reward/XP/render bindings remain unchanged.',
 dependencies=dependencies,historicalDependenciesUnchanged=historicalDeps,xpImplementationsUnchanged=unchangedXp,
 rewardImplementationsUnchanged=unchangedReward,previousCampImplementationsUnchanged=unchangedCamp,
 preservedHistoricalBindings=preserved,sourceCampBindingsUnchanged=campBindings,xpFixtureHelpersUnchanged=fixtures,
 historicalCheckpointsUnchanged=historicalCheckpoints,
 historicalXpValidation=dict(path=XP_CHECKPOINT,sha256=XP_CHECKPOINT_SHA,counts={'tests':2289,'pass':2289},filesIncludingLedger=30,
  recordedBindings=recorded,browserArtifactsUnchanged=checkpoint['browserArtifacts'],
  scope='Historical 30-file XP validation ledger. Old Game/compiled bundles are recorded historical versions, not current GOLD implementations.'),
 implementation=implementation,profileBindings=bindings,verificationImplementation=verification,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=PINS['historicalXp'][0],proofSha256=PINS['historicalXp'][1],collection='implementation',role='game',sha256=BASELINE)],current=current,
  reason='Parent-reviewed global integer passive GOLD pulse adapter replaces generic browser +3*dt. XP and creep rewards remain separately sealed.')],
 testChainVerifier=verifier,integration=dict(scope='Passive battle GOLD only; automatic XP metadata is separate and is not committed by this change.',
  browserPolicies=['Prepared Map20011/dynamicID1 and ordinary browser clock/hero eligibility are explicit admissions, not observed current native manager state.',
   'Original integer pulse clock helper is source-bound; per-actor gold modifiers, setting suppliers and complete native delivery remain separately qualified.',
   'No automatic XP behavior or changes to creep amount/sharing or source XP progression are admitted by this GOLD-only snapshot.']),
 admission=dict(historicalProofsRewritten=False,gameOnlySupersession=True,productionImplementationSnapshot=True,goldSourceDependenciesPinned=True,
  automaticXpInstalled=False,currentNativeGoldManagerObserved=False,nativePerHeroIncomeEligibilityComplete=False,nativeGoldModifiersComplete=False,
  actualNativeGoldDeliveryObserved=False,nativeRenderingParity=False),
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
 limits=['Only Game changes from the prior XP implementation. Two XP helpers, five reward helpers, main, battlefield and all camp/render historical bindings remain hash-checked.',
  'The 30-file XP ledger and prior2228/2262 checkpoints remain historical; new GOLD validation uses a separate checkpoint.',
  'Explicit pinned test-chain stages authenticate every predecessor. Frozen integration-chain.mjs and prior generators are not rewritten.',
  'Independent jungle-attack fixture preparation is outside this integration.',
  'Future implementation changes require another immutable addendum.'])
content=(json.dumps(proof,indent=2)+'\n').encode()
for r in implementation+dependencies+historicalDeps+unchangedXp+unchangedReward+unchangedCamp+fixtures+verification:assert sha((ROOT/r['path']).read_bytes())==r['sha256'],('Source changed during seal',r['path'])
assert sha((ROOT/XP_CHECKPOINT).read_bytes())==XP_CHECKPOINT_SHA
assert sha((ROOT/verifier['path']).read_bytes())==verifier['sha256']
out=ROOT/'public/reference/native-entities/passive-battle-gold-integration.json'
if out.exists():assert out.read_bytes()==content,'Immutable passive GOLD integration differs; use a new addendum'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out),sha256=sha(content),implementations=len(implementation),xpHistoricalFilesIncludingLedger=30)))
