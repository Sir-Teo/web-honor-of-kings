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
const path='public/reference/native-entities/jungle-alternate-integration.json',raw=await readFile(path),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const gameStages=[{proofPath:'public/reference/native-entities/jungle-source-camp-integration.json',proofSha256:'ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237'},
 {proofPath:'public/reference/native-entities/creep-reward-integration.json',proofSha256:'3f666b6b7f9ac6aea5dcf3af6be309f0b394c096f75dc65467bc2c3f2104a35f'},
 {proofPath:'public/reference/native-entities/hero-xp-integration.json',proofSha256:'4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc'},
 {proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'},{proofPath:'public/reference/native-jungle-combat/jungle-attack-integration.json',proofSha256:'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'},{proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE];
test('alternate integration seal pins seven source dependencies and twelve consumers through explicit battlefield and Game supersessions',async()=>{
 assert.equal(sha(raw),'0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826');assert.equal(p.dependencies.length,7);assert.equal(p.implementation.length,12);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.name);
 for(const f of p.implementation){
  if(f.path==='src/game.ts'){
   await assertImplementationSupersessions({proofPath:path,proofSha256:sha(raw),collection:'implementation',row:f,stages:gameStages});continue;
  }
  if(f.path==='src/native-jungle.ts'){await assertImplementationSupersessions({proofPath:path,proofSha256:sha(raw),collection:'implementation',row:f,stages:attackStages});continue;}
  if(f.path!=='src/native-battlefield.ts'){assert.equal(sha(await readFile(f.path)),f.sha256,f.role);continue;}
  const addendumRaw=await readFile('public/reference/native-hud-overhead/monster-overhead-integration.json'),addendum=JSON.parse(addendumRaw);
  assert.equal(sha(addendumRaw),'831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7');
  assert.equal(addendum.supersessions.length,1);const chain=addendum.supersessions[0];
  assert.equal(chain.path,f.path);assert.equal(chain.historical.proofPath,path);assert.equal(chain.historical.proofSha256,sha(raw));
  assert.equal(chain.historical.collection,'implementation');assert.equal(chain.historical.role,f.role);assert.equal(chain.historical.sha256,f.sha256);
  const terminal=addendum.implementation.filter(row=>row.path===f.path);assert.equal(terminal.length,1);assert.equal(terminal[0].sha256,chain.current.sha256);
  assert.notEqual(chain.current.sha256,f.sha256);assert.equal(sha(await readFile(f.path)),chain.current.sha256,f.role);
 }
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);
 const rolePaths=Object.fromEntries(p.implementation.map(x=>[x.role,x.path]));assert.equal(rolePaths.registry,'src/native-jungle-configured-registry.ts');assert.equal(rolePaths.configured,'src/native-jungle-configured.ts');assert.equal(rolePaths.loader,'src/native-jungle.ts');assert.equal(rolePaths.game,'src/game.ts');assert.equal(rolePaths.battlefield,'src/native-battlefield.ts');assert.equal(rolePaths.eligibility,'src/native-jungle-hou-yi-16930-eligibility.ts');
});
test('every historical version is authenticated by its immutable proof before the current terminal hash',async()=>{
 for(const chain of p.supersessions){
  assert.equal(chain.historical.length,2);
  for(const stage of chain.historical){const b=await readFile('public'+stage.proofUrl);assert.equal(sha(b),stage.proofSha256);const old=JSON.parse(b)[stage.collection].filter(x=>x.path===chain.path);assert.equal(old.length,1);assert.equal(old[0].sha256,stage.sha256);}
  const now=p.implementation.find(x=>x.path===chain.path);assert.ok(now);assert.equal(chain.current.sha256,now.sha256);if(chain.path==='src/native-jungle.ts')await assertImplementationSupersessions({proofPath:path,proofSha256:sha(raw),collection:'implementation',row:now,stages:attackStages});else assert.equal(sha(await readFile(chain.path)),now.sha256);
 }
 const loader=p.supersessions.find(x=>x.path==='src/native-jungle.ts');assert.equal(loader.baseline,'1f5417ff46bffafd3ad2f17471d5641ad94fe885bcad814fae76ff39a0533657');assert.equal(loader.historical[0].sha256,'12698968f1177167b519c208dcb5a2975bd395e2472a2bc9da73674fe0cb3f24');assert.notEqual(loader.current.sha256,loader.baseline);
 const effect=p.supersessions.find(x=>x.path==='src/native-jungle-effects.ts');assert.equal(effect.current.sha256,effect.historical[1].sha256);assert.notEqual(effect.current.sha256,effect.baseline);
});
test('alternate map and asset evidence stay distinct from native spawn, AI and particle completion',async()=>{
 const source=Object.fromEntries(await Promise.all(p.dependencies.map(async x=>[x.name,JSON.parse(await readFile('public'+x.url))])));
 assert.equal(source.currentMapSelection.selectedJungleDesignKey,p.sceneKey);assert.equal(source.alternateAssets.assetManifest.sha256,p.dependencies.find(x=>x.name==='alternateManifest').sha256);
 assert.equal(source.alternateManifest.cfgDifficulty['16410:1'].resolved,false);assert.equal(source.alternateManifest.cfgDifficulty['164101:1'].resolved,true);assert.equal(source.alternateManifest.cfgDifficulty['16411:0'],undefined);
 assert.equal(p.admission.historicalProofsRewritten,false);assert.equal(p.admission.nativeSpawnAndAiCompletion,false);assert.equal(p.admission.particleRuntime,false);assert.equal(p.admission.completePrefabRendering,false);
});
