import {historicalSource} from './helpers/source-history.mjs';
import {assertSourceBinding} from './helpers/source-history.mjs';
import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {ANGELA_BEAM_STAGE} from './helpers/angela-beam-stage.mjs';
import {ANGELA_SELF_EFFECT_STAGE} from './helpers/angela-self-effect-stage.mjs';
import {ANGELA_R_STAGE} from './helpers/angela-r-stage.mjs';
import {HERO_COOLDOWN_STAGE} from './helpers/hero-cooldown-stage.mjs';
import {SKILL_CDR_STAGE} from './helpers/skill-cdr-stage.mjs';
import {FLASH_STAGE} from './helpers/flash-stage.mjs';
import {RECALL_STAGE} from './helpers/recall-stage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,readdir,symlink,writeFile,cp,rm,realpath} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';
import {RECOVERY_STAGE} from './helpers/recovery-stage.mjs';
const path='public/reference/native-jungle-combat/jungle-attack-integration.json';
const raw=await readFile(path),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const DIGEST='cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d';
const stage={proofPath:path,proofSha256:DIGEST},load=async path=>JSON.parse(await readFile(path));
const manaStage={proofPath:'public/reference/native-combat/mana-regeneration-integration.json',proofSha256:'220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'};
const mana=await load(manaStage.proofPath);
const recall=JSON.parse(await readFile(RECALL_STAGE.proofPath));
const flash=JSON.parse(await readFile(FLASH_STAGE.proofPath));
const cdr=JSON.parse(await readFile(SKILL_CDR_STAGE.proofPath));
const cooldown=JSON.parse(await readFile(HERO_COOLDOWN_STAGE.proofPath));
const angelaSelfEffectIntegration=JSON.parse(await readFile(ANGELA_SELF_EFFECT_STAGE.proofPath));
const recovery=await load(RECOVERY_STAGE.proofPath);
const mainPath='public/reference/native-entities/jungle-source-camp-integration.json',mainDigest='ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237';
const mainRow=(await load(mainPath)).implementation.find(r=>r.role==='main');
const checkMain=async row=>{assert.equal(row.sha256,mainRow.sha256);return assertImplementationSupersessions({proofPath:mainPath,proofSha256:mainDigest,collection:'implementation',row:mainRow,stages:[RECALL_STAGE]});};
const check=async row=>row.path==='src/game.ts'?
 assertImplementationSupersessions({proofPath:path,proofSha256:DIGEST,collection:'implementation',row,stages:[manaStage,RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]}):
 row.path==='src/main.ts'?checkMain(row):await assertSourceBinding(row);

test('attack seal authenticates twelve source proofs, twenty helper/profile roles and nine profile edges',async()=>{
 assert.equal(sha(raw),DIGEST);assert.equal(p.dependencies.length,13);assert.equal(p.implementation.length,22);assert.equal(p.profileBindings.length,9);
 for(const row of [...p.dependencies,...p.implementation,...p.sourceArtifactsUnchanged,...p.sourceDependenciesUnchanged])await check(row);
 assert.deepEqual(p.implementation.filter(r=>['game','loader','gameplay','slow','slowProfile'].includes(r.role)).map(r=>[r.role,r.sha256]),[
  ['game','5f2c74d58f9a984b4254a7716624a88a6c3998eb403205b8f35425ac70b16f03'],
  ['loader','0fa9887bffff87a466de3a48ebd2d528072a3ed0febda89f74bec6eadc8cc766'],
  ['gameplay','4164af6b34cb650ef7da1ef7d990b973a51927d0f0a68d33e7e34617c365c1af'],
  ['slow','b08fb5e3a1d90a590eed0cc3469ac87ca99ad276f1b1d50eb5bfc1f0278c2b13'],
  ['slowProfile','cfeef079179750914e1dbcb47ba3b55885da73b2b63922aac3e2bdb70dea5672']]);
 for(const row of p.profileBindings){
  await check(row);const match=(await readFile(row.path,'utf8')).match(new RegExp('export const '+row.constant+'\\s*=\\s*(.*?) as const;','s'));
  assert.ok(match);assert.deepEqual(JSON.parse(match[1]),row.source);
  let target=row.source.url??row.source.path;if(target.startsWith('/'))target='public'+target;
  assert.ok([...p.dependencies,...p.sourceDependenciesUnchanged].some(r=>r.path===target&&r.sha256===row.source.sha256));
 }
 assert.equal(p.dependencies.find(r=>r.name==='projectile-slow').sha256,'67f7baeb9a8ddd830be425572a15a190dc59408fa9d564b52ccdc1e24e052b24');
 assert.equal(p.dependencies.find(r=>r.name==='projectile-slow-auxiliary').sha256,'bd14ae70d66b55f89e1220d30da3478508fb7bd57f4381b45d8fd3a8366b105a');
});

test('Game and loader have exact explicit predecessors while all historical aliases remain authenticated',async()=>{
 assert.equal(p.supersessions.length,2);
 const game=p.supersessions.find(r=>r.path==='src/game.ts');assert.deepEqual(game.historical,[{proofPath:'public/reference/native-entities/passive-battle-gold-integration.json',proofSha256:'176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b',collection:'implementation',role:'game',sha256:'f6ca91ea66c91165804784d59fd5ea674634adefd485b65b3335e1ce49a974db'}]);
 const loader=p.supersessions.find(r=>r.path==='src/native-jungle.ts');assert.deepEqual(loader.historical.map(r=>[r.proofPath,r.collection,r.role,r.sha256]),[
  ['public/reference/native-entities/jungle-alternate-integration.json','implementation','loader','b1edc88e2248bfa8f16471798163e21a64f669418411fcbf1b2cd67e324aa0d5'],
  ['public/reference/native-hud-overhead/monster-overhead-integration.json','historicalConsumersUnchanged','loader','b1edc88e2248bfa8f16471798163e21a64f669418411fcbf1b2cd67e324aa0d5']]);
 for(const chain of p.supersessions)for(const h of chain.historical){const old=await load(h.proofPath),row=old[h.collection].find(r=>r.path===chain.path),isGame=chain.path==='src/game.ts';assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:isGame?[stage,manaStage,RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]:[stage]}),isGame?JSON.parse(await readFile(ANGELA_AUXILIARY_STAGE.proofPath)).implementation.find(r=>r.role==='game'):chain.current);}
 const gold=await load(p.dependencies[0].path);assert.deepEqual(p.preservedHistoricalBindings,gold.preservedHistoricalBindings);assert.equal(p.preservedHistoricalBindings.length,29);
 for(const b of p.preservedHistoricalBindings){await check({path:b.proofPath,sha256:b.proofSha256});assert.deepEqual((await load(b.proofPath))[b.collection].filter(r=>r.path===b.historical.path),[b.historical]);
  if(b.terminal.path==='src/native-jungle.ts')assert.deepEqual(await assertImplementationSupersessions({proofPath:b.proofPath,proofSha256:b.proofSha256,collection:b.collection,row:b.historical,stages:[stage]}),loader.current);else await check(b.terminal);
 }
 for(const key of ['xpImplementationsUnchanged','rewardImplementationsUnchanged','previousCampImplementationsUnchanged','xpFixtureHelpersUnchanged','historicalCheckpointsUnchanged']){assert.deepEqual(p[key],gold[key]);for(const row of p[key])await check(row);}
 assert.deepEqual(p.goldImplementationsUnchanged,gold.implementation.filter(r=>r.path!=='src/game.ts'));for(const row of p.goldImplementationsUnchanged)await check(row);
 assert.deepEqual(p.sourceCampBindingsUnchanged,gold.sourceCampBindingsUnchanged);for(const rows of Object.values(p.sourceCampBindingsUnchanged))for(const row of rows)await check(row);
 await checkMain({sha256:'59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197'});await assertSourceBinding({path:'src/native-battlefield.ts',sha256:'4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'});
});

test('GOLD2319 and earlier checkpoints remain historical without claiming complete native scheduling or delivery',async()=>{
 const h=p.historicalGoldValidation;assert.equal(h.sha256,'fe16192b3c04a85be37371e7283d70cd7dc3635da1e17c1fd71e61763b6bd2b9');await check(h);const gold=await load(h.path);
 const recorded=['proofs','implementation','verificationImplementation','fixtureSourceBindings','browserArtifacts'].flatMap(collection=>gold[collection].map(r=>({collection,...r})));recorded.push({collection:'fixtureBundle',...gold.fixtureBundle});
 assert.deepEqual(h.recordedBindings,recorded);assert.equal(recorded.length,30);assert.deepEqual(h.counts,{tests:2319,pass:2319});assert.equal(gold.tests.counts.tests,gold.tests.counts.pass);
 assert.equal(recorded.find(r=>r.path==='src/game.ts').sha256,'f6ca91ea66c91165804784d59fd5ea674634adefd485b65b3335e1ce49a974db');assert.match(h.scope,/recorded versions/);
 assert.deepEqual(h.browserArtifactsUnchanged,gold.browserArtifacts);for(const row of h.browserArtifactsUnchanged)await check(row);
 await check(p.historicalXpValidation);for(const row of p.historicalXpValidation.browserArtifactsUnchanged)await check(row);
 for(const row of [...p.goldDependenciesUnchanged,...p.historicalDependenciesUnchanged])await check(row);
 assert.equal(p.admission.selectedOrdinaryRoots,14);assert.equal(p.admission.configuredOrdinaryCampMembers,20);assert.equal(p.admission.historicalProofsRewritten,false);
 for(const key of ['fullNativeAiSchedulerInstalled','observedNativeAcceptedRootRateInstalled','fullNativeHurtPipelineInstalled','nativeProjectileRenderingParity'])assert.equal(p.admission[key],false);
});

test('frozen generator regenerates the same seal and refuses an absent production freeze',async()=>{
 await check(p.generator);await check(p.testChainVerifier);assert.equal(p.testChainVerifier.sha256,'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
 const args=[p.generator.path,'--source-frozen','--game-sha256',p.implementation.find(r=>r.role==='game').sha256,'--loader-sha256',p.implementation.find(r=>r.role==='loader').sha256];
 for(const row of p.dependencies.filter(r=>r.name!=='historicalGold'))args.push('--attack-proof',`${row.name}=${row.path}=${row.sha256}`);
 for(const row of p.implementation.filter(r=>!['game','loader'].includes(r.role)))args.push('--helper',`${row.role}=${row.path}`,'--helper-sha256',`${row.role}=${row.sha256}`);
 for(const row of p.profileBindings)args.push('--profile-binding',`${p.implementation.find(r=>r.path===row.path).role}=${row.constant}`);
 const rejected=spawnSync('python3',args.filter(r=>r!=='--source-frozen'),{encoding:'utf8'});assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/Explicit parent production source freeze is required/);
 // Replay the immutable old generator against its actual historical Game
 // bytes and helper revisions in an isolated tree. All inputs remain checked by
 // that generator. This works in shallow CI clones without Git history.
 const snapshot=await realpath(await mkdtemp(join(tmpdir(),'hok-jungle-attack-history-')));
 try{
  const historical=gunzipSync(await readFile(mana.historicalSourceSnapshot.path));
  assert.equal(sha(historical),p.implementation.find(r=>r.role==='game').sha256);
  for(const name of ['public','docs','tests','test-fixtures'])await symlink(join(process.cwd(),name),join(snapshot,name));
  await cp('tools',join(snapshot,'tools'),{recursive:true});await mkdir(join(snapshot,'src'));
  for(const name of await readdir('src'))if(!['game.ts','main.ts','native-battlefield.ts','native-monster-overhead.ts','browser-jungle-gameplay.ts'].includes(name))await symlink(join(process.cwd(),'src',name),join(snapshot,'src',name));
  await writeFile(join(snapshot,'src/browser-jungle-gameplay.ts'),await historicalSource('src/browser-jungle-gameplay.ts'));
  await writeFile(join(snapshot,'src/native-battlefield.ts'),await historicalSource('src/native-battlefield.ts'));
  await writeFile(join(snapshot,'src/native-monster-overhead.ts'),await historicalSource('src/native-monster-overhead.ts'));
  await writeFile(join(snapshot,'src/game.ts'),historical);
  const mainSnapshot=recall.historicalSourceSnapshots.find(r=>r.role==='main'),historicalMain=gunzipSync(await readFile(mainSnapshot.path));assert.equal(sha(historicalMain),mainRow.sha256);await writeFile(join(snapshot,'src/main.ts'),historicalMain);
  // Some frozen proof rows retain the original Mac's absolute repository
  // path. Relocate only that prefix; every file digest and frozen assertion
  // still runs in the unmodified historical generator.
  const runner="import runpy,sys; from pathlib import Path; n=runpy.run_path(sys.argv[1]); sys.argv=sys.argv[1:]; g=n['main'].__globals__; original=g['relative']; g['relative']=lambda p: str(p)[len('/Users/teodev/Developer/web-honor-of-kings/'):] if str(p).startswith('/Users/teodev/Developer/web-honor-of-kings/') else original(p); n['main']()";
  const replay=spawnSync('python3',['-c',runner,join(snapshot,args[0]),...args.slice(1)],{encoding:'utf8'});
  assert.equal(replay.status,0,replay.stderr);assert.equal(JSON.parse(replay.stdout).sha256,DIGEST);assert.equal(sha(await readFile(path)),DIGEST);
 }finally{await rm(snapshot,{recursive:true,force:true});}
});
