import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';import {ANGELA_MOVEMENT_STAGE as stage} from './helpers/angela-movement-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Game movement successor binds exact beam predecessor, own lifecycle and additive property inputs',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,...p.previousBeamImplementationUnchanged,p.generator,p.historicalSourceSnapshot,p.unchangedHud])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),c.current);assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('movement integration reproduces and retains source dispatch, property and death-order limits',()=>{
 const run=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).sha256,stage.proofSha256);
 assert.match(p.policies.producer,/independent of all target marks/);assert.match(p.policies.clock,/one full current frame/);assert.match(p.policies.contribution,/saved114 once/);
 assert.match(p.limits.join(' '),/No new live native142901/);assert.match(p.limits.join(' '),/unmodeled overrides, caps/);assert.match(p.policies.damage,/not established/);
});
