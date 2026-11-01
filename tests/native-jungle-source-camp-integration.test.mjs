import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {ANGELA_BEAM_STAGE} from './helpers/angela-beam-stage.mjs';
import {ANGELA_SELF_EFFECT_STAGE} from './helpers/angela-self-effect-stage.mjs';
import {ANGELA_R_STAGE} from './helpers/angela-r-stage.mjs';
import {HERO_COOLDOWN_STAGE} from './helpers/hero-cooldown-stage.mjs';
import {SKILL_CDR_STAGE} from './helpers/skill-cdr-stage.mjs';
import {FLASH_STAGE} from './helpers/flash-stage.mjs';
import {RECALL_STAGE} from './helpers/recall-stage.mjs';
import {RECOVERY_STAGE} from './helpers/recovery-stage.mjs';
import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
import{assertImplementationSupersessions}from'./helpers/integration-chain.mjs';
const attackStages=[{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'}];
const path='public/reference/native-entities/jungle-source-camp-integration.json',raw=await readFile(path),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const SEALED_SHA='ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237';
const rewardStages=[{proofPath:'public/reference/native-entities/creep-reward-integration.json',proofSha256:'3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f'},
 {proofPath:'public/reference/native-entities/hero-xp-integration.json',proofSha256:'4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc'},
 {proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'},{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'},{proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE];
test('source-camp integration authenticates frozen inputs, generator and all implementation terminals',async()=>{
 assert.equal(sha(raw),SEALED_SHA);assert.equal(p.dependencies.length,6);
 for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 for(const row of p.basicMetricsDependenciesUnchanged)assert.equal(sha(await readFile(row.path)),row.sha256);
 const metrics=JSON.parse(await readFile(p.dependencies.find(d=>d.name==='basicMetrics').path));assert.equal(metrics.admission.nativeRepeatCadence,false);assert.equal(metrics.admission.fullAiParity,false);assert.equal(p.basicMetricsProfileBinding.sha256,'1dac2c07334d69514f6025f68e2da54b49e51e2eb28a84b2cb649d98b8cf0e88');
 for(const row of p.implementation){if(row.path==='src/game.ts'||row.path==='src/main.ts')await assertImplementationSupersessions({proofPath:path,proofSha256:SEALED_SHA,collection:'implementation',row,stages:row.path==='src/game.ts'?rewardStages:[RECALL_STAGE]});else assert.equal(sha(await readFile(row.path)),row.sha256,row.role);}
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);
 const camp=JSON.parse(await readFile(p.integration.sourceProof.path));assert.deepEqual(p.campSourceImplementationUnchanged,camp.implementation);assert.deepEqual(p.campSourceDependenciesUnchanged,camp.dependencies);for(const row of [...p.campSourceImplementationUnchanged,...p.campSourceDependenciesUnchanged])assert.equal(sha(await readFile(row.path)),row.sha256);assert.equal(camp.admission.nativeInitialCampSetEstablished,false);assert.equal(camp.admission.nativeBirthSchedulingEstablished,false);
 const roles=Object.fromEntries(p.implementation.map(row=>[row.role,row]));assert.equal(roles.game.path,'src/game.ts');assert.equal(roles.main.path,'src/main.ts');
 assert.deepEqual(p.integration.sourceProfile,p.dependencies.filter(d=>d.name==='campProfile').map(({path,sha256})=>({path,sha256}))[0]);
 assert.deepEqual(p.integration.sourceProof,p.dependencies.filter(d=>d.name==='campSource').map(({path,sha256})=>({path,sha256}))[0]);
});
test('Game alone supersedes both exact historical collections and main is a newly bound implementation',async()=>{
 assert.equal(p.supersessions.length,1);const chain=p.supersessions[0];assert.equal(chain.path,'src/game.ts');assert.equal(chain.historical.length,2);
 assert.deepEqual(chain.historical.map(s=>[s.proofPath,s.proofSha256,s.collection,s.role,s.sha256]),[
 ['public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826','implementation','game','2a5606188f981fe3e9fced47167ee9f62f730b4412e807103b37c0b1e062c8c2'],
 ['public/reference/native-hud-overhead/monster-overhead-integration.json','831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7','historicalConsumersUnchanged','game','2a5606188f981fe3e9fced47167ee9f62f730b4412e807103b37c0b1e062c8c2']]);
 for(const s of chain.historical){const b=await readFile(s.proofPath);assert.equal(sha(b),s.proofSha256);const rows=JSON.parse(b)[s.collection].filter(row=>row.path===chain.path);assert.equal(rows.length,1);assert.equal(rows[0].role,s.role);assert.equal(rows[0].sha256,s.sha256);}
 assert.deepEqual(chain.current,p.implementation.find(row=>row.role==='game'));assert.notEqual(chain.current.sha256,chain.historical[0].sha256);await assertImplementationSupersessions({proofPath:path,proofSha256:SEALED_SHA,collection:'implementation',row:chain.current,stages:rewardStages});
 assert.deepEqual(p.newImplementationMembers,['src/main.ts']);assert.ok(!chain.historical.some(s=>s.role==='main'));
});
test('prior battlefield chain and every other historical consumer and dependency remain intact',async()=>{
 assert.equal(p.preservedHistoricalBindings.length,29);
 for(const b of p.preservedHistoricalBindings){const raw=await readFile(b.proofPath);assert.equal(sha(raw),b.proofSha256);const historical=JSON.parse(raw)[b.collection].filter(row=>row.path===b.historical.path);assert.equal(historical.length,1);assert.deepEqual(historical[0],b.historical);if(b.terminal.path==='src/native-jungle.ts')await assertImplementationSupersessions({proofPath:b.proofPath,proofSha256:b.proofSha256,collection:b.collection,row:b.historical,stages:attackStages});else assert.equal(sha(await readFile(b.terminal.path)),b.terminal.sha256);
  if(b.historical.path!=='src/native-battlefield.ts'||b.proofPath!=='public/reference/native-entities/jungle-alternate-integration.json')assert.deepEqual(b.terminal,b.historical);
  else{const monster=JSON.parse(await readFile('public/reference/native-hud-overhead/monster-overhead-integration.json'));assert.equal(monster.supersessions.length,1);assert.deepEqual(b.terminal,monster.supersessions[0].current);assert.equal(monster.supersessions[0].historical.sha256,b.historical.sha256);}
 }
 for(const d of p.historicalDependenciesUnchanged)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
});
test('partial browser camp implementation does not promote native lifecycle or rendering completion',()=>{
 assert.equal(p.admission.historicalProofsRewritten,false);assert.equal(p.admission.gameSupersessionExplicit,true);assert.equal(p.admission.sourceCampPartialImplementation,true);assert.equal(p.admission.productionImplementationSnapshot,true);
 for(const k of['nativeAiCompletion','nativeRespawnCompletion','actualHpZeroDelivery','completeNativeCampLifecycle','nativeRenderingParity','nativeInitialVisitationParity','nativeBornControllerCompletion','nativeRepeatCadence','retaliationAndGroupHelpProducerClosure'])assert.equal(p.admission[k],false,k);
});
