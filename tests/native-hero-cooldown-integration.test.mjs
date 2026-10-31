import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {assertImplementationSupersessions} from './helpers/integration-chain.mjs';
import {HERO_COOLDOWN_STAGE as stage} from './helpers/hero-cooldown-stage.mjs';
const bytes=await readFile(stage.proofPath),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
test('Game hero cooldown seal authenticates source composition and exact CDR predecessor',async()=>{
 assert.equal(sha(bytes),stage.proofSha256);
 for(const r of [...p.dependencies,...p.implementation,...p.previousCdrImplementationUnchanged,p.generator,p.historicalSourceSnapshot,p.unchangedHud])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 const c=p.supersessions[0],h=c.historical[0],old=JSON.parse(await readFile(h.proofPath)),row=old[h.collection].find(r=>r.path===c.path);
 assert.equal(p.supersessions.length,1);assert.equal(c.path,'src/game.ts');assert.deepEqual(await assertImplementationSupersessions({...h,row,stages:[stage]}),c.current);
 assert.equal(sha(gunzipSync(await readFile(p.historicalSourceSnapshot.path))),row.sha256);
 assert.equal(sha(await readFile('tests/helpers/integration-chain.mjs')),'561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1');
});
test('hero cooldown integration regenerates with explicit neutral clocks and unresolved AngelaR lifecycle',()=>{
 const replay=spawnSync('python3',[p.generator.path],{encoding:'utf8'});assert.equal(replay.status,0,replay.stderr);assert.equal(JSON.parse(replay.stdout).sha256,stage.proofSha256);
 assert.deepEqual(p.policies.ordinaryRoots,[14210,14220,16610,16620,16910,16920]);assert.match(p.policies.actor,/flags10\/11=0/);
 assert.match(p.policies.cache,/without changing remaining,total or readiness/);assert.match(p.policies.legacyBridge,/retaining total\/cache and pending/);
 assert.match(p.policies.angelaR,/Existing immediate browser start retained/);assert.match(p.limits.join(' '),/queued root-stop\/CD timing remain unfinished/);
});
