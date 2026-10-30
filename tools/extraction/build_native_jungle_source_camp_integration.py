#!/usr/bin/env python3
"""Additive Game-only historical supersession, gated on an explicit parent source freeze."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
PINS={
 'historicalAlternate':('public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'),
 'historicalMonster':('public/reference/native-hud-overhead/monster-overhead-integration.json','831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7')}
METRICS_PATH='public/reference/native-jungle-combat/basic-metrics.json'
METRICS_SHA='1dac2c07334d69514f6025f68e2da54b49e51e2eb28a84b2cb649d98b8cf0e88'
BORN_PATH='public/reference/native-entities/jungle-born-duration.json'
BORN_SHA='2d6ec43ac7303836eebe92c722d5cc2da3bc49eb532082f464aa9565079a03a4'
GAME_BASELINE='2a5606188f981fe3e9fced47167ee9f62f730b4412e807103b37c0b1e062c8c2'

def main():
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('--source-frozen',action='store_true')
 for name in ['camp-profile','camp-profile-sha256','camp-proof','camp-proof-sha256','game-sha256','main-sha256']:ap.add_argument('--'+name,required=True)
 ap.add_argument('--helper',action='append',default=[],help='Additional frozen runtime helper as role=repository/path')
 args=ap.parse_args();assert args.source_frozen,'Explicit parent source freeze is required; do not seal during integration edits'
 dependencies=[];old={}
 for name,(path,digest)in PINS.items():
  b=(ROOT/path).read_bytes();assert sha(b)==digest,(name,'Historical seal changed');old[name]=json.loads(b);dependencies.append(dict(name=name,path=path,sha256=digest))
  g=old[name]['generator'];assert sha((ROOT/g['path']).read_bytes())==g['sha256'],('Historical generator changed',g['path'])
 for name,path,digest in [('campSource',args.camp_proof,args.camp_proof_sha256),('campProfile',args.camp_profile,args.camp_profile_sha256)]:
  assert sha((ROOT/path).read_bytes())==digest,('Frozen input changed',name);dependencies.append(dict(name=name,path=path,sha256=digest))
 metricsBytes=(ROOT/METRICS_PATH).read_bytes();assert sha(metricsBytes)==METRICS_SHA,'Frozen basic metrics proof changed'
 metrics=json.loads(metricsBytes);dependencies.append(dict(name='basicMetrics',path=METRICS_PATH,sha256=METRICS_SHA))
 assert sha((ROOT/BORN_PATH).read_bytes())==BORN_SHA;dependencies.append(dict(name='nominalBornDuration',path=BORN_PATH,sha256=BORN_SHA))
 metricsDependencies=[]
 for row in metrics['dependencies']:
  declared=Path(row['path']);path=str(declared.relative_to(ROOT))if declared.is_absolute()else str(declared)
  assert sha((ROOT/path).read_bytes())==row['sha256'];metricsDependencies.append(dict(path=path,sha256=row['sha256'],sourceDeclaredPath=row['path']))
 assert metrics['admission']['nativeRepeatCadence'] is False and metrics['admission']['fullAiParity'] is False
 metricsProfile='src/native-jungle-basic-metrics-profile.ts';metricsHelper='src/native-jungle-basic-metrics.ts'
 import re
 metricsBinding=json.loads(re.search(r'export const NATIVE_JUNGLE_BASIC_METRICS_SOURCE = (.*?) as const;', (ROOT/metricsProfile).read_text()).group(1))
 assert metricsBinding=={'url':'/reference/native-jungle-combat/basic-metrics.json','sha256':METRICS_SHA}
 camp=json.loads((ROOT/args.camp_proof).read_bytes())
 campImplementation=camp['implementation'];campDependencies=camp['dependencies']
 for row in campImplementation+campDependencies:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Camp source terminal changed',row['path'])
 campProfile=next(row for row in campImplementation if row['path']==args.camp_profile);assert campProfile['sha256']==args.camp_profile_sha256,'Camp proof/profile binding differs'
 assert camp['admission']['nativeInitialCampSetEstablished'] is False and camp['admission']['nativeBirthSchedulingEstablished'] is False
 assert sha((ROOT/'src/game.ts').read_bytes())==args.game_sha256,'Frozen Game changed'
 assert sha((ROOT/'src/main.ts').read_bytes())==args.main_sha256,'Frozen main changed'
 alternate=old['historicalAlternate'];monster=old['historicalMonster'];historicalDependencies=[]
 for name,proof in old.items():
  for d in proof['dependencies']:
   path=d.get('path')or'public'+d['url'];assert sha((ROOT/path).read_bytes())==d['sha256'],('Historical dependency changed',path)
   historicalDependencies.append(dict(proofPath=PINS[name][0],name=d['name'],path=path,sha256=d['sha256']))
 monsterChain=monster['supersessions'];assert len(monsterChain)==1 and monsterChain[0]['path']=='src/native-battlefield.ts'
 historical=[]
 for name,collection in [('historicalAlternate','implementation'),('historicalMonster','historicalConsumersUnchanged')]:
  row=next(r for r in old[name][collection]if r['path']=='src/game.ts');assert row['role']=='game'and row['sha256']==GAME_BASELINE
  historical.append(dict(proofPath=PINS[name][0],proofSha256=PINS[name][1],collection=collection,role='game',sha256=GAME_BASELINE))
 preserved=[]
 for name,collection in [('historicalAlternate','implementation'),('historicalMonster','historicalConsumersUnchanged'),('historicalMonster','implementation')]:
  for row in old[name][collection]:
   if row['path']=='src/game.ts':continue
   current=row
   if name=='historicalAlternate'and row['path']=='src/native-battlefield.ts':
    c=monsterChain[0];assert c['historical']['sha256']==row['sha256']and c['historical']['proofSha256']==PINS['historicalAlternate'][1];current=c['current'];assert current==next(r for r in monster['implementation']if r['path']==row['path'])
   assert sha((ROOT/row['path']).read_bytes())==current['sha256'],('Unadmitted historical source change',row['path'])
   preserved.append(dict(proofPath=PINS[name][0],proofSha256=PINS[name][1],collection=collection,historical=row,terminal=current))
 roles={'game':'src/game.ts','main':'src/main.ts','campProfile':args.camp_profile,'basicMetricsHelper':metricsHelper,'basicMetricsProfile':metricsProfile}
 for item in args.helper:
  role,path=item.split('=',1);assert role not in roles and path not in roles.values(),'Duplicate implementation role/path';roles[role]=path
 assert 'src/browser-jungle-camps.ts' in roles.values(),'Freeze must include the production browser camp adapter as --helper role=src/browser-jungle-camps.ts'
 implementation=[dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))for role,path in roles.items()]
 current=next(r for r in implementation if r['role']=='game');assert current['sha256']!=GAME_BASELINE,'No Game transition to supersede'
 proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Additive partial source-camp browser production snapshot; explicit Game supersession in two immutable historical collections, with previous battlefield chain preserved.',dependencies=dependencies,historicalDependenciesUnchanged=historicalDependencies,campSourceImplementationUnchanged=campImplementation,campSourceDependenciesUnchanged=campDependencies,basicMetricsDependenciesUnchanged=metricsDependencies,basicMetricsProfileBinding=metricsBinding,preservedHistoricalBindings=preserved,implementation=implementation,supersessions=[dict(path='src/game.ts',historical=historical,current=current,reason='Parent-reviewed source-camp partial browser implementation replaces the prior Game snapshot. Native AI, actual HP0 delivery and complete camp respawn remain separate evidence stages.')],newImplementationMembers=['src/main.ts'],integration=dict(scope='Partial source-camp browser implementation at an explicit source freeze. Implementation hashes are provenance, not an observed native lifecycle.',sourceProfile=dict(path=args.camp_profile,sha256=args.camp_profile_sha256),sourceProof=dict(path=args.camp_proof,sha256=args.camp_proof_sha256),historicalBattlefield='Existing alternate→monster overhead transition remains authenticated; this addendum makes no new battlefield transition.',browserPolicies=['Chosen16 ordinary groups/20 authored members and browser initialization order; no native initial membership or visitation parity.','Chosen configured difficulty1; serialized difficulty0 preserved as source data, no universal native0→1 remap.','Availability is max(displayDelay,ForbidSelectTime,passive50028 nominal2000). Actor is installed only after this interval; native born Action/Forbid controllers are not claimed installed.','Positive Game hurt drives retaliation/group help as a browser bridge. Source idle BT supports retaliation, but the complete producer/cache/target path remains unjoined.','Game death→last member completion and interval scheduling are browser bridges; native event14/F8/100 modifiers and callback ordering are not fully reproduced.','Configured Slot0 ranges/authored duration supply browser metrics; authored duration is not native repeat cadence.']),admission=dict(historicalProofsRewritten=False,gameSupersessionExplicit=True,productionImplementationSnapshot=True,sourceCampPartialImplementation=True,nativeAiCompletion=False,nativeRespawnCompletion=False,actualHpZeroDelivery=False,completeNativeCampLifecycle=False,nativeRenderingParity=False,nativeInitialVisitationParity=False,nativeBornControllerCompletion=False,nativeRepeatCadence=False,retaliationAndGroupHelpProducerClosure=False),generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),limits=['Game is the only changed member admitted from the historical alternate seal and historical monster unchanged-consumer collection.','Main has no old implementation row in these seals; it is a new bound member, not an invented historical transition.','All original seals, generators, input dependencies and unmodified terminal implementations remain authenticated.','The profile/source proof and explicit browser implementation are pinned separately; browser behavior does not promote incomplete native AI, HP0 or respawn source joins.','A future implementation change requires a separately named addendum; differing existing seals are never replaced.'])
 content=(json.dumps(proof,indent=2)+'\n').encode();out=ROOT/'public/reference/native-entities/jungle-source-camp-integration.json'
 for row in implementation+dependencies+historicalDependencies+campImplementation+campDependencies+metricsDependencies:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Input changed during seal',row['path'])
 for row in preserved:assert sha((ROOT/row['terminal']['path']).read_bytes())==row['terminal']['sha256']
 if out.exists():assert out.read_bytes()==content,'Existing source-camp integration seal differs; use a new addendum'
 else:out.write_bytes(content)
 print(json.dumps(dict(path=str(out),sha256=sha(content),implementation=len(implementation),preservedHistoricalBindings=len(preserved))))
if __name__=='__main__':main()
