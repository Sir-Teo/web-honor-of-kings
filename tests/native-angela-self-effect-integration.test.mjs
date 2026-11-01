import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';import {ANGELA_SELF_EFFECT_STAGE as stage} from './helpers/angela-self-effect-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Game self-effect successor authenticates its exact R predecessor and all prepared source/helper bindings',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);for(const r of [...p.dependencies,...p.implementation,...p.previousRImplementationUnchanged,p.historicalSourceSnapshot,p.unchangedHud,p.generator])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);assert.equal(p.supersessions.length,1);
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),c.current);assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('self-effect integration regenerates while preserving numeric-HP, neutral-modifier and mutable-observer limits',()=>{
 const run=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).sha256,stage.proofSha256);
 assert.match(p.policies.birth,/No acceptance-time/);assert.match(p.policies.depletion,/No root stop or cooldown/);assert.match(p.policies.control,/Existing accepted controls/);
 assert.match(p.limits.join(' '),/fractional fallback damage/);assert.match(p.policies.input,/positive mutable observer/);assert.match(p.limits.join(' '),/not establish native current/i);
});
