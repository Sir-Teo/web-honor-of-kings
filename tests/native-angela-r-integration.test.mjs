import {assertSourceBinding} from './helpers/source-history.mjs';
import {ANGELA_AUXILIARY_STAGE} from './helpers/angela-auxiliary-stage.mjs';
import {ANGELA_MOVEMENT_STAGE} from './helpers/angela-movement-stage.mjs';
import {ANGELA_BEAM_STAGE} from './helpers/angela-beam-stage.mjs';
import {ANGELA_SELF_EFFECT_STAGE} from './helpers/angela-self-effect-stage.mjs';
import {withHistoricalGame} from './helpers/historical-source-tree.mjs';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';
import {ANGELA_R_STAGE as stage} from './helpers/angela-r-stage.mjs';
const successor=JSON.parse(await readFile(ANGELA_SELF_EFFECT_STAGE.proofPath));
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Game Angela R seal binds source composition, proxy policy and exact hero-CD predecessor',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,...p.previousHeroCooldownImplementationUnchanged,p.generator,p.historicalSourceSnapshot,p.unchangedHud]){
  if(r.path==='src/game.ts')await assertImplementationSupersessions({proofPath:stage.proofPath,proofSha256:stage.proofSha256,collection:'implementation',row:r,stages:[ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]});
  else await assertSourceBinding(r);
 }
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
 assert.equal(p.supersessions.length,1);assert.equal(c.path,'src/game.ts');assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage,ANGELA_SELF_EFFECT_STAGE,ANGELA_BEAM_STAGE,ANGELA_MOVEMENT_STAGE,ANGELA_AUXILIARY_STAGE]}),JSON.parse(await readFile(ANGELA_AUXILIARY_STAGE.proofPath)).implementation.find(r=>r.role==='game'));
 assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('historical Angela R integration regenerates with its original input and proxy boundary',async()=>{
 const frozen=gunzipSync(await readFile(successor.historicalSourceSnapshot.path));assert.equal(sha(frozen),p.implementation.find(r=>r.role==='game').sha256);
 await withHistoricalGame(frozen,async root=>{const replay=spawnSync('python3',[join(root,p.generator.path)],{encoding:'utf8'});assert.equal(replay.status,0,replay.stderr);assert.equal(JSON.parse(replay.stdout).sha256,stage.proofSha256);});
 assert.deepEqual([p.policies.rootMs,p.policies.replacementMs,p.policies.selfEffectActionMs,p.policies.abortBoundaryMs],[3750,3300,3300,500]);
 assert.match(p.policies.cancel,/without U11\/new energy cost/);assert.match(p.policies.actor,/without a second tick/);
 assert.match(p.policies.input,/does not claim every native ordinary second press/);assert.match(p.limits.join(' '),/magnitude\/control proxy and acceptance-time birth are provisional/);
});
