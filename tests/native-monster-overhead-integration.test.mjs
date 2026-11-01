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
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
const attackStages=[{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'}];
const raw=await readFile('public/reference/native-hud-overhead/monster-overhead-integration.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const load=async path=>JSON.parse(await readFile(path));
test('monster overhead integration pins all five immutable input and current observation dependencies',async()=>{
 assert.equal(sha(raw),'831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7');
 assert.equal(p.dependencies.length,5);for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 const expected={historicalJungleIntegration:'0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826',monsterInputs:'539ae851e6dbcec66afc756e0e4fa45a6518e6b14a381934dc1111cce4eb03b2',monsterGeometry:'13f21c3538b81eaa7d2e7d1770cc8ff65e45136832830b5d3a993998a34456cd',currentTriangleTemplate:'b6cc0c1f61bb4a86de5c268576c04d781581240b957aca7f5fd4eebca5b4443e',currentMode:'5a6b3dffd6cd028f7e547bf466a67a253d8e0084f861a9919092ae343517b5ce'};
 assert.deepEqual(Object.fromEntries(p.dependencies.map(d=>[d.name,d.sha256])),expected);
});
test('historical battlefield transition and eleven consumers remain authenticated through the later Game addendum',async()=>{
 const dep=p.dependencies.find(d=>d.name==='historicalJungleIntegration'),old=await load(dep.path);
 assert.equal(p.supersessions.length,1);const chain=p.supersessions[0];assert.equal(chain.path,'src/native-battlefield.ts');
 assert.equal(chain.historical.proofPath,dep.path);assert.equal(chain.historical.proofSha256,dep.sha256);assert.equal(chain.historical.collection,'implementation');
 const baseline=old.implementation.find(row=>row.path===chain.path);assert.equal(baseline.role,'battlefield');assert.equal(chain.historical.sha256,baseline.sha256);
 assert.equal(baseline.sha256,'2ac4881264f01e6acc542ba6d5f02b54a7949cfc67f7f938e7736eddaf3753b1');
 assert.deepEqual(chain.current,p.implementation.find(row=>row.path===chain.path));assert.notEqual(chain.current.sha256,baseline.sha256);
 assert.equal(sha(await readFile(chain.path)),chain.current.sha256);
 assert.equal(p.historicalConsumersUnchanged.length,11);assert.deepEqual(p.historicalConsumersUnchanged,old.implementation.filter(row=>row.path!==chain.path));
 for(const row of p.historicalConsumersUnchanged){
  if(row.path==='src/game.ts'){
   await assertImplementationSupersessions({proofPath:'public/reference/native-hud-overhead/monster-overhead-integration.json',proofSha256:sha(raw),collection:'historicalConsumersUnchanged',row,
    stages:[{proofPath:'public/reference/native-entities/jungle-source-camp-integration.json',proofSha256:'ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237'},
     {proofPath:'public/reference/native-entities/creep-reward-integration.json',proofSha256:'3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f'},
     {proofPath:'public/reference/native-entities/hero-xp-integration.json',proofSha256:'4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc'},
     {proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'},{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'},{proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]});
  }else if(row.path==='src/native-jungle.ts')await assertImplementationSupersessions({proofPath:'public/reference/native-hud-overhead/monster-overhead-integration.json',proofSha256:sha(raw),collection:'historicalConsumersUnchanged',row,stages:attackStages});else assert.equal(sha(await readFile(row.path)),row.sha256,row.role);
 }
 assert.equal(p.historicalJungleDependenciesUnchanged.length,7);
 assert.deepEqual(p.historicalJungleDependenciesUnchanged,old.dependencies.map(d=>({name:d.name,path:'public'+d.url,sha256:d.sha256})));
 for(const d of p.historicalJungleDependenciesUnchanged)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 assert.equal(sha(await readFile(old.generator.path)),old.generator.sha256);
});
test('terminal renderer, planner and profiles match their source proofs and current-mode profile binding',async()=>{
 assert.equal(p.implementation.length,8);for(const f of p.implementation)assert.equal(sha(await readFile(f.path)),f.sha256,f.role);
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);
 const byRole=Object.fromEntries(p.implementation.map(row=>[row.role,row]));
 assert.equal(byRole.renderer.path,'src/native-monster-overhead.ts');assert.equal(byRole.planner.path,'src/native-monster-overhead-planner.ts');
 const geometry=await load(p.dependencies.find(d=>d.name==='monsterGeometry').path);
 for(const role of ['planner','mesh','meshProfile'])assert.equal(byRole[role].sha256,geometry.implementations.find(row=>row.path===byRole[role].path).sha256);
 const inputs=await load(p.dependencies.find(d=>d.name==='monsterInputs').path);assert.equal(byRole.selector.sha256,inputs.helper.sha256);
 const mode=await load(p.dependencies.find(d=>d.name==='currentMode').path);assert.equal(mode.profile.path,byRole.currentModeProfile.path);assert.equal(mode.profile.sha256,byRole.currentModeProfile.sha256);
 assert.equal(byRole.currentModeProfile.sha256,'f04306890abb5d58104b1c85fe2a8a837c21d1369ea0a4909664e27ff2621b2f');
});
test('production provenance keeps prepared browser policies separate from native rendering and lifecycle completion',()=>{
 assert.equal(p.admission.historicalProofsRewritten,false);assert.equal(p.admission.battlefieldSupersessionExplicit,true);assert.equal(p.admission.productionImplementationSnapshot,true);
 assert.equal(p.admission.nativeHudRenderParity,false);assert.equal(p.admission.completePrefabOrMaterialRendering,false);assert.equal(p.admission.nativeSpawnAndAiCompletion,false);
 assert.match(p.integration.hpFillAdapter,/Raw browser current HP \/ maximum HP/);assert.match(p.integration.hpFillAdapter,/quantization is not claimed/);
 assert.match(p.integration.visibilityAdapter,/visibility lifecycle is not claimed/);assert.match(p.integration.currentModeInterpretation,/source-getter inputs only/);
});
