import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
import {RECOVERY_STAGE as stage} from './helpers/recovery-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Recovery seal authenticates exact mana predecessor, every production role and frozen historical Game',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,p.generator,p.historicalSourceSnapshot])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 const chain=p.supersessions[0],h=chain.historical[0],old=JSON.parse(await readFile(h.proofPath));const row=old.implementation.find(r=>r.role==='game');
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),chain.current);assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('Recovery seal regenerates byte-identically with explicit PVP16, timing and damage-clear policies',()=>{
 const r=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).sha256,stage.proofSha256);
 assert.deepEqual(p.policies.nativeActorTypes,{hero:0,minion:1,monster:1,tower:2,base:2});assert.equal(p.policies.periodicEndMs,4983);assert.equal(p.policies.configuredCooldownMs,60000);
 assert.match(p.limits.join(' '),/active native slot/);
});
