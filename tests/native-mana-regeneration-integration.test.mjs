import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
const path='public/reference/native-combat/mana-regeneration-integration.json';
const digest='220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=await readFile(path),p=JSON.parse(raw);
test('mana successor preserves the exact jungle attack predecessor and authenticates current Game and source proof',async()=>{
 assert.equal(sha(raw),digest);assert.equal(p.supersessions.length,1);
 for(const row of [...p.dependencies,...p.implementation,p.generator,p.historicalSourceSnapshot])assert.equal(sha(await readFile(row.path)),row.sha256,row.path);
 const chain=p.supersessions[0],h=chain.historical[0],old=JSON.parse(await readFile(h.proofPath));
 const row=old.implementation.find(r=>r.path==='src/game.ts');
 assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[{proofPath:path,proofSha256:digest}]}),chain.current);
 assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('mana successor regenerates byte-for-byte with explicit incomplete scope',async()=>{
 const r=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).sha256,digest);
 assert.equal(p.policies.intervalMs,1000);assert.equal(p.policies.forbidRecoveryCount,0);assert.match(p.limits.join(' '),/not a live native mana capture/);
});
