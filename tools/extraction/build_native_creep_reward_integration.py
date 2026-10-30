#!/usr/bin/env python3
"""Game-only additive reward integration, gated by explicit source freeze and final source proof digests."""
import argparse,hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
PINS={
 'historicalAlternate':('public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'),
 'historicalMonster':('public/reference/native-hud-overhead/monster-overhead-integration.json','831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7'),
 'historicalCamps':('public/reference/native-entities/jungle-source-camp-integration.json','ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237')}
BASELINE='176e8a8a649c295db1ae0fbc613520ae2df147a755bfc042e5c3df5997c6d708'
CHECKPOINT_PATH='docs/native-browser-jungle-camps-validation.json'
CHECKPOINT_SHA='9aa43b3e59056619442eb8370bdf769974fe0a6f4dfe2b59cb8d44c1a83a7fda'
ap=argparse.ArgumentParser();ap.add_argument('--source-frozen',action='store_true');ap.add_argument('--game-sha256',required=True)
ap.add_argument('--reward-proof',action='append',required=True,help='Explicit final name=repository/path=sha256; repeat for getter/share source proofs')
ap.add_argument('--helper',action='append',required=True,help='Frozen new runtime implementation as role=repository/path')
ap.add_argument('--helper-sha256',action='append',required=True,help='Explicit source-freeze digest as role=sha256 for every helper')
a=ap.parse_args();assert a.source_frozen,'Explicit root source freeze is required'
proofs={};dependencies=[]
for name,(path,expected) in PINS.items():
 b=(ROOT/path).read_bytes();assert sha(b)==expected,('Historical seal changed',name);d=json.loads(b);proofs[name]=d
 dependencies.append(dict(name=name,path=path,sha256=expected));assert sha((ROOT/d['generator']['path']).read_bytes())==d['generator']['sha256']
for item in a.reward_proof:
 name,path,expected=item.split('=',2);assert name not in {d['name']for d in dependencies},'Duplicate dependency name'
 b=(ROOT/path).read_bytes();assert sha(b)==expected,('Final reward source proof changed',name)
 dependencies.append(dict(name=name,path=path,sha256=expected))
camp=proofs['historicalCamps'];baseline=next(r for r in camp['implementation']if r['path']=='src/game.ts');assert baseline==dict(role='game',path='src/game.ts',sha256=BASELINE)
oldDependencies=[]
for name,d in proofs.items():
 for row in d['dependencies']:
  path=row.get('path')or'public'+row['url'];assert sha((ROOT/path).read_bytes())==row['sha256'],('Historical dependency changed',path)
  oldDependencies.append(dict(proofPath=PINS[name][0],name=row['name'],path=path,sha256=row['sha256']))
unchanged=[]
for row in camp['implementation']:
 if row['path']=='src/game.ts':continue
 assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Only Game may change from the camp implementation',row['path']);unchanged.append(row)
assert len(unchanged)==5
assert next(r for r in unchanged if r['role']=='main')['sha256']=='59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197'
preserved=camp['preservedHistoricalBindings'];assert len(preserved)==29
for binding in preserved:
 b=(ROOT/binding['proofPath']).read_bytes();assert sha(b)==binding['proofSha256'];rows=json.loads(b)[binding['collection']]
 assert [r for r in rows if r['path']==binding['historical']['path']]==[binding['historical']]
 assert sha((ROOT/binding['terminal']['path']).read_bytes())==binding['terminal']['sha256']
assert any(r['terminal']['path']=='src/native-battlefield.ts' and r['terminal']['sha256']=='4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'for r in preserved)
campBindings={name:camp[name]for name in ['campSourceImplementationUnchanged','campSourceDependenciesUnchanged','basicMetricsDependenciesUnchanged']}
for rows in campBindings.values():
 for row in rows:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Source-camp binding changed',row['path'])
checkpointBytes=(ROOT/CHECKPOINT_PATH).read_bytes();assert sha(checkpointBytes)==CHECKPOINT_SHA;checkpoint=json.loads(checkpointBytes)
assert checkpoint['tests']['counts']['tests']==checkpoint['tests']['counts']['pass']==2228
assert next(r for r in checkpoint['implementation']if r['path']=='src/game.ts')['sha256']==BASELINE
assert next(r for r in checkpoint['proofs']if r['path']==PINS['historicalCamps'][0])['sha256']==PINS['historicalCamps'][1]
roles={'game':'src/game.ts'}
for item in a.helper:
 role,path=item.split('=',1);assert role not in roles and path not in roles.values(),'Duplicate implementation role/path';roles[role]=path
implementation=[dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))for role,path in roles.items()]
expectedHelpers=dict(item.split('=',1)for item in a.helper_sha256)
assert set(expectedHelpers)==set(roles)-{'game'},'Every frozen helper requires an explicit digest'
for row in implementation:
 if row['role']!='game':assert row['sha256']==expectedHelpers[row['role']],('Frozen helper changed',row['path'])
getterProfile='src/native-creep-reward-profile.ts'
assert getterProfile in roles.values(),'Freeze must include the actual generated getter profile'
binding=json.loads(re.search(r'export const NATIVE_CREEP_REWARD_SOURCE = (.*?) as const;', (ROOT/getterProfile).read_text(),re.S).group(1))
assert any(d['path']=='public'+binding['url'] and d['sha256']==binding['sha256']for d in dependencies),'Getter profile must bind an explicit final reward source proof'
getterBinding=dict(path=getterProfile,sha256=sha((ROOT/getterProfile).read_bytes()),constant='NATIVE_CREEP_REWARD_SOURCE',source=binding)
current=implementation[0];assert current['sha256']==a.game_sha256 and current['sha256']!=BASELINE,'Frozen Game digest/transition differs'
verifier='tests/helpers/integration-chain.mjs'
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Additive prepared creep reward integration snapshot; Game alone supersedes the immutable source-camp Game row. Historical source/render/camp seals remain unchanged.',
 dependencies=dependencies,historicalDependenciesUnchanged=oldDependencies,
 previousCampImplementationsUnchanged=unchanged,preservedHistoricalBindings=preserved,sourceCampBindingsUnchanged=campBindings,
 historicalCampValidation=dict(path=CHECKPOINT_PATH,sha256=CHECKPOINT_SHA,counts={'tests':2228,'pass':2228},gameSha256=BASELINE,
  scope='Historical source-camp snapshot only; this is not a new reward test/build result.'),
 implementation=implementation,getterProfileBinding=getterBinding,supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=PINS['historicalCamps'][0],proofSha256=PINS['historicalCamps'][1],collection='implementation',role='game',sha256=BASELINE)],current=current,
  reason='Replace generic browser creep payout constants with shared source amount getters and prepared ordinary RANGE/LAST_KILL allocation under explicit chosen rule4/browser recipient inputs.')],
 testChainVerifier=dict(path=verifier,sha256=sha((ROOT/verifier).read_bytes()),policy='Only explicitly supplied pinned stages; authenticate exact predecessor proof/collection/row and declared current implementation before current-file digest.'),
 integration=dict(scope='Lane/jungle creep amount and prepared ordinary reward distribution only.',
  browserPolicies=['Chosen rule4 and ordinary RANGE/LAST_KILL allocation inputs are explicit browser adapters.',
   'Browser eligible recipients/kill credit/world distance and Game death bridge are not observations of native event delivery.',
   'Outer recipient income modifiers, runtime remaps/settings and complete native kill payout lifecycle remain separately qualified.']),
 admission=dict(historicalProofsRewritten=False,gameOnlySupersession=True,productionImplementationSnapshot=True,
  rewardSourceDependenciesPinned=True,browserRule4AndRecipientPolicyExplicit=True,actualNativeKillPayoutObserved=False,
  completeNativeRewardLifecycle=False,nativeCampLifecycleCompletion=False,nativeRenderingParity=False),
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
 limits=['Only Game changes from the previous six-member source-camp implementation. Main, battlefield, source-camp inputs and all historical rows remain authenticated.',
  'The 2228-pass source-camp checkpoint is preserved as historical evidence; later reward validation must use a separate checkpoint.',
  'Explicit pinned proof stages replace repeated test exception trees; no successor is auto-discovered and no old hash is skipped.',
  'A future implementation change needs another named immutable addendum.'])
content=(json.dumps(proof,indent=2)+'\n').encode()
for row in implementation+dependencies+oldDependencies+unchanged:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Source changed during seal',row['path'])
assert sha((ROOT/verifier).read_bytes())==proof['testChainVerifier']['sha256']
assert sha((ROOT/CHECKPOINT_PATH).read_bytes())==CHECKPOINT_SHA
out=ROOT/'public/reference/native-entities/creep-reward-integration.json'
if out.exists():assert out.read_bytes()==content,'Immutable reward integration differs; use a new addendum'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out),sha256=sha(content),implementation=len(implementation),unchangedCampMembers=len(unchanged))))
