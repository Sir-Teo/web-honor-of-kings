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
const path='public/reference/native-entities/hero-xp-integration.json',raw=await readFile(path),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const DIGEST='4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc',load=async path=>JSON.parse(await readFile(path));
const goldStages=[{proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'},{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'},{proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE];

test('XP addendum binds all four immutable predecessor seals and final installed progression proof/profile',async()=>{
 assert.equal(sha(raw),DIGEST);assert.equal(p.dependencies.length,5);
 const expected={historicalAlternate:'0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826',historicalMonster:'831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7',historicalCamps:'ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237',historicalRewards:'3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f',progression:'79fc22e127dcde31d142d9c7950134768f7eab6bc3a76aa52b32c2c1fcb38d2b'};
 assert.deepEqual(Object.fromEntries(p.dependencies.map(d=>[d.name,d.sha256])),expected);
 for(const d of p.dependencies){assert.equal(sha(await readFile(d.path)),d.sha256,d.name);if(d.name.startsWith('historical')){const old=await load(d.path);assert.equal(sha(await readFile(old.generator.path)),old.generator.sha256);}}
 assert.equal(p.profileBindings.length,1);const binding=p.profileBindings[0];assert.equal(binding.path,'src/native-hero-xp-profile.ts');assert.equal(binding.constant,'NATIVE_HERO_XP_SOURCE');
 assert.equal(sha(await readFile(binding.path)),binding.sha256);assert.equal(binding.sha256,'70ce5d56ad0e06fcb8cffd8ce9ba24fb3c90f7fa2a5a1ab758c9a56dc7a9f199');
 const declared=JSON.parse((await readFile(binding.path,'utf8')).match(/export const NATIVE_HERO_XP_SOURCE = (.*?) as const;/s)[1]);assert.deepEqual(declared,binding.source);assert.equal(declared.sha256,expected.progression);assert.equal('public'+declared.url,p.dependencies.find(d=>d.name==='progression').path);
});

test('Game alone moves from reward9beac to XP2b00 through the exact authenticated predecessor row',async()=>{
 assert.equal(p.supersessions.length,1);const chain=p.supersessions[0];assert.equal(chain.path,'src/game.ts');
 assert.deepEqual(chain.historical,[{proofPath:'public/reference/native-entities/creep-reward-integration.json',proofSha256:'3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f',collection:'implementation',role:'game',sha256:'9beac37e0825050bbc7da73c57e7d5255e7cbced9aa17f4fa86f0e8b1627458d'}]);
 const h=chain.historical[0],old=await load(h.proofPath),row=old[h.collection].find(r=>r.path===chain.path);assert.deepEqual(chain.current,p.implementation.find(r=>r.role==='game'));
 assert.equal(chain.current.sha256,'2b00fd1ec39b05f08934b40fd84efd4f1992cb3488e6f86b42b32162af11d047');
 await assertImplementationSupersessions({proofPath:h.proofPath,proofSha256:h.proofSha256,collection:h.collection,row,stages:[{proofPath:path,proofSha256:DIGEST},...goldStages]});
 assert.equal(p.implementation.length,3);for(const r of p.implementation){if(r.path==='src/game.ts')await assertImplementationSupersessions({proofPath:path,proofSha256:DIGEST,collection:'implementation',row:r,stages:goldStages});else assert.equal(sha(await readFile(r.path)),r.sha256,r.role);}
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);assert.deepEqual(p.testChainVerifier,old.testChainVerifier);assert.equal(sha(await readFile(p.testChainVerifier.path)),p.testChainVerifier.sha256);
});

test('five reward helpers, camp/render bindings and main remain unchanged while four fixture migrations are separately bound',async()=>{
 const old=await load(p.dependencies.find(d=>d.name==='historicalRewards').path);
 assert.deepEqual(p.rewardImplementationsUnchanged,old.implementation.filter(r=>r.path!=='src/game.ts'));assert.equal(p.rewardImplementationsUnchanged.length,5);
 for(const r of p.rewardImplementationsUnchanged)assert.equal(sha(await readFile(r.path)),r.sha256,r.role);
 assert.deepEqual(p.previousCampImplementationsUnchanged,old.previousCampImplementationsUnchanged);for(const r of p.previousCampImplementationsUnchanged){if(r.path==='src/main.ts')await assertRecallMainSuccessor(r);else assert.equal(sha(await readFile(r.path)),r.sha256,r.role);}
 assert.equal(p.previousCampImplementationsUnchanged.find(r=>r.role==='main').sha256,'59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197');
 assert.deepEqual(p.preservedHistoricalBindings,old.preservedHistoricalBindings);assert.equal(p.preservedHistoricalBindings.length,29);
 for(const b of p.preservedHistoricalBindings){assert.equal(sha(await readFile(b.proofPath)),b.proofSha256);assert.deepEqual((await load(b.proofPath))[b.collection].filter(r=>r.path===b.historical.path),[b.historical]);if(b.terminal.path==='src/native-jungle.ts')await assertImplementationSupersessions({proofPath:b.proofPath,proofSha256:b.proofSha256,collection:b.collection,row:b.historical,stages:attackStages});else assert.equal(sha(await readFile(b.terminal.path)),b.terminal.sha256);}
 assert.ok(p.preservedHistoricalBindings.some(b=>b.terminal.path==='src/native-battlefield.ts'&&b.terminal.sha256==='4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'));
 assert.deepEqual(p.sourceCampBindingsUnchanged,old.sourceCampBindingsUnchanged);for(const rows of Object.values(p.sourceCampBindingsUnchanged))for(const r of rows)assert.equal(sha(await readFile(r.path)),r.sha256);
 for(const d of p.historicalDependenciesUnchanged)assert.equal(sha(await readFile(d.path)),d.sha256,d.name);
 assert.equal(p.fixtureHelpers.length,4);assert.deepEqual(p.fixtureHelpers.map(r=>r.path),['tools/interaction/arthur-ultimate-scene.ts','tools/interaction/hou-yi-ultimate-scene.ts','tools/interaction/jungle-camps-scene.ts','tools/interaction/jungle-combat-scene.ts']);
 for(const r of p.fixtureHelpers){assert.equal(sha(await readFile(r.path)),r.sha256);assert.match(r.scope,/Test setup only/);}
});

test('2228/2262 checkpoints stay historical and source curve arithmetic does not certify every native level-up effect',async()=>{
 assert.equal(p.historicalCheckpointsUnchanged.length,2);assert.deepEqual(p.historicalCheckpointsUnchanged.map(h=>h.counts),[{tests:2228,pass:2228},{tests:2262,pass:2262}]);
 assert.deepEqual(p.historicalCheckpointsUnchanged.map(h=>h.sha256),['9aa43b3e59056619442eb8370bdf769974fe0a6f4dfe2b59cb8d44c1a83a7fda','39a4ee30ba60be9e80f4d20d2c24d33048cc95377568f7df321ce9d898136804']);
 for(const h of p.historicalCheckpointsUnchanged){assert.equal(sha(await readFile(h.path)),h.sha256);const old=await load(h.path);assert.equal(old.tests.counts.pass,h.counts.pass);assert.match(h.scope,/not this XP/);}
 assert.equal(p.admission.historicalProofsRewritten,false);assert.equal(p.admission.gameOnlySupersession,true);assert.equal(p.admission.explicitSourceCurveAdapter,true);
 for(const k of ['nativeLevelUpSideEffectsComplete','actualNativePayoutDeliveryObserved','nativeCampLifecycleCompletion','nativeRenderingParity'])assert.equal(p.admission[k],false);
 assert.match(p.integration.browserPolicies.join(' '),/mode\/context\/override qualifications/);assert.match(p.integration.browserPolicies.join(' '),/not establish every native level-up/);
});
