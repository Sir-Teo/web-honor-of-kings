import {assertSourceBinding} from './helpers/source-history.mjs';
import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {ANGELA_BEAM_STAGE} from './helpers/angela-beam-stage.mjs';
import {ANGELA_SELF_EFFECT_STAGE} from './helpers/angela-self-effect-stage.mjs';
import {ANGELA_R_STAGE} from './helpers/angela-r-stage.mjs';
import {HERO_COOLDOWN_STAGE} from './helpers/hero-cooldown-stage.mjs';
import {SKILL_CDR_STAGE} from './helpers/skill-cdr-stage.mjs';
import {FLASH_STAGE} from './helpers/flash-stage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';
import {RECOVERY_STAGE as stage} from './helpers/recovery-stage.mjs';
import {RECALL_STAGE} from './helpers/recall-stage.mjs';
import {withHistoricalGame} from './helpers/historical-source-tree.mjs';
import {join} from 'node:path';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
const recall=JSON.parse(await readFile(RECALL_STAGE.proofPath));
const flash=JSON.parse(await readFile(FLASH_STAGE.proofPath));
const cdr=JSON.parse(await readFile(SKILL_CDR_STAGE.proofPath));
const cooldown=JSON.parse(await readFile(HERO_COOLDOWN_STAGE.proofPath));
const angelaSelfEffectIntegration=JSON.parse(await readFile(ANGELA_SELF_EFFECT_STAGE.proofPath));
test('Recovery seal authenticates exact mana predecessor, every production role and frozen historical Game',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,p.generator,p.historicalSourceSnapshot]){
  if(r.path==='src/game.ts')await assertImplementationSupersessions({proofPath:stage.proofPath,proofSha256:stage.proofSha256,collection:'implementation',row:r,stages:[RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]});
  else await assertSourceBinding(r);
 }
 const chain=p.supersessions[0],h=chain.historical[0],old=JSON.parse(await readFile(h.proofPath));const row=old.implementation.find(r=>r.role==='game');
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]}),JSON.parse(await readFile(ANGELA_AUXILIARY_STAGE.proofPath)).implementation.find(r=>r.role==='game'));assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('Recovery seal regenerates byte-identically with explicit PVP16, timing and damage-clear policies',async()=>{
 const snapshot=recall.historicalSourceSnapshots.find(r=>r.role==='game'),frozen=gunzipSync(await readFile(snapshot.path));assert.equal(sha(frozen),snapshot.decompressedSha256);
 await withHistoricalGame(frozen,async root=>{const r=spawnSync('python3',[join(root,p.generator.path)],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).sha256,stage.proofSha256);});
 assert.deepEqual(p.policies.nativeActorTypes,{hero:0,minion:1,monster:1,tower:2,base:2});assert.equal(p.policies.periodicEndMs,4983);assert.equal(p.policies.configuredCooldownMs,60000);
 assert.match(p.limits.join(' '),/active native slot/);
});
