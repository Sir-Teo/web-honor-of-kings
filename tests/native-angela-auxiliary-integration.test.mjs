import {assertSourceBinding} from './helpers/source-history.mjs';
import {historicalSource} from './helpers/source-history.mjs';
import {withHistoricalGame} from './helpers/historical-source-tree.mjs';
import {join} from 'node:path';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-history.mjs';import {ANGELA_AUXILIARY_STAGE as stage} from './helpers/angela-auxiliary-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('cross-skill auxiliary successor binds exact movement predecessor, source pair and selection inputs',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);for(const r of [...p.dependencies,...p.implementation,...p.previousMovementImplementationUnchanged,p.generator,p.historicalSourceSnapshot,p.unchangedHud])await assertSourceBinding(r);
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),c.current);assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('auxiliary integration reproduces and retains RNG, vector, source gate and scheduler limits',async()=>{
 await withHistoricalGame(await historicalSource('src/game.ts'),async root=>{
 const run=spawnSync('python3',[join(root,p.generator.path)],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).sha256,stage.proofSha256);
 });
 assert.match(p.policies.children,/before all S1\/S2\/R producers/);assert.match(p.policies.categories,/fixes prior R/);assert.match(p.policies.s2,/No HP-derived acceptance or refill/);
 assert.match(p.limits.join(' '),/Browser random samples are not native RNG observations/);assert.match(p.limits.join(' '),/no arbitrary native actor-field read/);
});
