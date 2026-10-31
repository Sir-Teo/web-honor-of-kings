import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {RECALL_STAGE as stage} from './helpers/recall-stage.mjs';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Recall authenticates source proofs, exact Game/main predecessors and historical snapshots',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,p.generator,...p.historicalSourceSnapshots])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 assert.deepEqual(p.supersessions.map(c=>c.path),['src/game.ts','src/main.ts']);
 for(const c of p.supersessions){
  const h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
  assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),c.current);
  const snapshot=p.historicalSourceSnapshots.find(s=>s.role===row.role);assert.equal(sha(gunzipSync(await readFile(snapshot.path))),row.sha256);
 }
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('Recall source profile and integration regenerate byte-identically with explicit browser policies',async()=>{
 const before=await readFile('src/browser-recall-profile.ts');
 const profile=spawnSync('python3',['tools/reference/build_recall_gameplay_profile.py'],{encoding:'utf8'});assert.equal(profile.status,0,profile.stderr);assert.deepEqual(await readFile('src/browser-recall-profile.ts'),before);
 const r=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).sha256,stage.proofSha256);
 assert.equal(p.policies.channelMs,7000);assert.equal(p.policies.sourceSpeedModifierSelected,false);
 assert.match(p.policies.clock,/strictly after7000/);assert.match(p.limits.join(' '),/repeat-Recall\/death routes remain unobserved/);
});
