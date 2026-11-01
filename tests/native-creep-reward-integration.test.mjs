import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {ANGELA_BEAM_STAGE} from './helpers/angela-beam-stage.mjs';
import {ANGELA_SELF_EFFECT_STAGE} from './helpers/angela-self-effect-stage.mjs';
import {ANGELA_R_STAGE} from './helpers/angela-r-stage.mjs';
import {HERO_COOLDOWN_STAGE} from './helpers/hero-cooldown-stage.mjs';
import {SKILL_CDR_STAGE} from './helpers/skill-cdr-stage.mjs';
import {FLASH_STAGE} from './helpers/flash-stage.mjs';
import {assertRecallMainSuccessor} from './helpers/recall-main-history.mjs';
import {RECALL_STAGE} from './helpers/recall-stage.mjs';
import {RECOVERY_STAGE} from './helpers/recovery-stage.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
const attackStages=[{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'}];
const path='public/reference/native-entities/creep-reward-integration.json',raw=await readFile(path),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const DIGEST='3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f',load=async path=>JSON.parse(await readFile(path));
const xpStages=[{proofPath:'public/reference/native-entities/hero-xp-integration.json',proofSha256:'4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc'},
 {proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'},{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'},{proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE];

test('reward integration pins all three historical seals and all four final reward source proofs',async()=>{
 assert.equal(sha(raw),DIGEST);assert.equal(p.dependencies.length,7);
 const expected={historicalAlternate:'0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826',historicalMonster:'831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7',historicalCamps:'ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237',getter:'da2b5de60ad03b505742f49d67c6f17e08ce6affc0d34a8793f8c4537ebcaf17',share:'d2aaa5757737ae63ee649cc3dab6f81b66ce7d98dd63fb75e70304626b6e8ff6',recipients:'c0235fd2c4e2bddbc837477dcbc36c9a02c039f5d2cf18af05fe30c984d007d3',currentAllocation:'78201e5c44654ad6e7b1ef72ac01dd9190a8304153b63427f6b72f26bd14efa7'};
 assert.deepEqual(Object.fromEntries(p.dependencies.map(d=>[d.name,d.sha256])),expected);
 for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 const binding=p.getterProfileBinding;assert.equal(sha(await readFile(binding.path)),binding.sha256);
 const text=await readFile(binding.path,'utf8'),declared=JSON.parse(text.match(/export const NATIVE_CREEP_REWARD_SOURCE = (.*?) as const;/s)[1]);assert.deepEqual(declared,binding.source);
 assert.equal(binding.source.sha256,expected.getter);assert.equal('public'+binding.source.url,p.dependencies.find(d=>d.name==='getter').path);
});

test('the sole new transition authenticates source-camp Game176e to frozen reward Game9beac',async()=>{
 assert.equal(p.supersessions.length,1);const chain=p.supersessions[0];assert.equal(chain.path,'src/game.ts');
 assert.deepEqual(chain.historical,[{proofPath:'public/reference/native-entities/jungle-source-camp-integration.json',proofSha256:'ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237',collection:'implementation',role:'game',sha256:'176e8a8a649c295db1ae0fbc613520ae2df147a755bfc042e5c3df5997c6d708'}]);
 const stage=chain.historical[0],old=await load(stage.proofPath),row=old[stage.collection].find(r=>r.path===chain.path);
 assert.deepEqual(chain.current,p.implementation.find(r=>r.path===chain.path));assert.equal(chain.current.sha256,'9beac37e0825050bbc7da73c57e7d5255e7cbced9aa17f4fa86f0e8b1627458d');
 await assertImplementationSupersessions({proofPath:stage.proofPath,proofSha256:stage.proofSha256,collection:stage.collection,row,stages:[{proofPath:path,proofSha256:DIGEST},...xpStages]});
 assert.equal(p.implementation.length,6);for(const r of p.implementation){if(r.path==='src/game.ts')await assertImplementationSupersessions({proofPath:path,proofSha256:DIGEST,collection:'implementation',row:r,stages:xpStages});else assert.equal(sha(await readFile(r.path)),r.sha256,r.role);}
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);assert.equal(sha(await readFile(p.testChainVerifier.path)),p.testChainVerifier.sha256);
});

test('main, battlefield, other five camp members and all29 historical terminal bindings remain byte-authenticated',async()=>{
 const camp=await load(p.dependencies.find(d=>d.name==='historicalCamps').path);
 assert.deepEqual(p.previousCampImplementationsUnchanged,camp.implementation.filter(r=>r.path!=='src/game.ts'));assert.equal(p.previousCampImplementationsUnchanged.length,5);
 for(const r of p.previousCampImplementationsUnchanged){if(r.path==='src/main.ts')await assertRecallMainSuccessor(r);else assert.equal(sha(await readFile(r.path)),r.sha256,r.role);}
 assert.equal(p.previousCampImplementationsUnchanged.find(r=>r.role==='main').sha256,'59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197');
 assert.deepEqual(p.preservedHistoricalBindings,camp.preservedHistoricalBindings);assert.equal(p.preservedHistoricalBindings.length,29);
 for(const b of p.preservedHistoricalBindings){assert.equal(sha(await readFile(b.proofPath)),b.proofSha256);assert.deepEqual((await load(b.proofPath))[b.collection].filter(r=>r.path===b.historical.path),[b.historical]);if(b.terminal.path==='src/native-jungle.ts')await assertImplementationSupersessions({proofPath:b.proofPath,proofSha256:b.proofSha256,collection:b.collection,row:b.historical,stages:attackStages});else assert.equal(sha(await readFile(b.terminal.path)),b.terminal.sha256);}
 assert.ok(p.preservedHistoricalBindings.some(b=>b.terminal.path==='src/native-battlefield.ts'&&b.terminal.sha256==='4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'));
 for(const [name,rows] of Object.entries(p.sourceCampBindingsUnchanged)){assert.deepEqual(rows,camp[name]);for(const r of rows)assert.equal(sha(await readFile(r.path)),r.sha256);}
 for(const d of p.historicalDependenciesUnchanged)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 for(const name of ['historicalAlternate','historicalMonster','historicalCamps']){const old=await load(p.dependencies.find(d=>d.name===name).path);assert.equal(sha(await readFile(old.generator.path)),old.generator.sha256);}
});

test('2228-pass camp checkpoint remains historical and does not certify new reward/native completion',async()=>{
 const h=p.historicalCampValidation;assert.equal(sha(await readFile(h.path)),h.sha256);assert.equal(h.sha256,'9aa43b3e59056619442eb8370bdf769974fe0a6f4dfe2b59cb8d44c1a83a7fda');
 const old=await load(h.path);assert.equal(old.tests.counts.pass,2228);assert.deepEqual(h.counts,{tests:2228,pass:2228});assert.equal(h.gameSha256,'176e8a8a649c295db1ae0fbc613520ae2df147a755bfc042e5c3df5997c6d708');assert.match(h.scope,/not a new reward/);
 assert.equal(p.admission.historicalProofsRewritten,false);assert.equal(p.admission.gameOnlySupersession,true);assert.equal(p.admission.browserRule4AndRecipientPolicyExplicit,true);
 for(const k of ['actualNativeKillPayoutObserved','completeNativeRewardLifecycle','nativeCampLifecycleCompletion','nativeRenderingParity'])assert.equal(p.admission[k],false);
 assert.match(p.integration.browserPolicies.join(' '),/Chosen rule4/);assert.match(p.integration.browserPolicies.join(' '),/not observations of native event delivery/);
});
