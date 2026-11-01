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
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';
import {RECOVERY_STAGE} from './helpers/recovery-stage.mjs';
import {withHistoricalGame} from './helpers/historical-source-tree.mjs';
import {join} from 'node:path';
const path='public/reference/native-combat/mana-regeneration-integration.json';
const digest='220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=await readFile(path),p=JSON.parse(raw);
const recall=JSON.parse(await readFile(RECALL_STAGE.proofPath));
const flash=JSON.parse(await readFile(FLASH_STAGE.proofPath));
const cdr=JSON.parse(await readFile(SKILL_CDR_STAGE.proofPath));
const cooldown=JSON.parse(await readFile(HERO_COOLDOWN_STAGE.proofPath));
const angelaSelfEffectIntegration=JSON.parse(await readFile(ANGELA_SELF_EFFECT_STAGE.proofPath));
const recovery=JSON.parse(await readFile(RECOVERY_STAGE.proofPath));
test('mana successor preserves the exact jungle attack predecessor and authenticates current Game and source proof',async()=>{
 assert.equal(sha(raw),digest);assert.equal(p.supersessions.length,1);
 for(const row of [...p.dependencies,...p.implementation,p.generator,p.historicalSourceSnapshot]){
  if(row.path==='src/game.ts')await assertImplementationSupersessions({proofPath:path,proofSha256:digest,collection:'implementation',row,stages:[RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]});
  else await assertSourceBinding(row);
 }
 const chain=p.supersessions[0],h=chain.historical[0],old=JSON.parse(await readFile(h.proofPath));
 const row=old.implementation.find(r=>r.path==='src/game.ts');
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[{proofPath:path,proofSha256:digest},RECOVERY_STAGE,RECALL_STAGE,FLASH_STAGE,SKILL_CDR_STAGE,HERO_COOLDOWN_STAGE,ANGELA_R_STAGE,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]}),JSON.parse(await readFile(ANGELA_AUXILIARY_STAGE.proofPath)).implementation.find(r=>r.role==='game'));
 assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('mana successor regenerates byte-for-byte with explicit incomplete scope',async()=>{
 const frozen=gunzipSync(await readFile(recovery.historicalSourceSnapshot.path));assert.equal(sha(frozen),p.implementation.find(r=>r.role==='game').sha256);
 await withHistoricalGame(frozen,async root=>{const r=spawnSync('python3',[join(root,p.generator.path)],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).sha256,digest);});
 assert.equal(p.policies.intervalMs,1000);assert.equal(p.policies.forbidRecoveryCount,0);assert.match(p.limits.join(' '),/not a live native mana capture/);
});
