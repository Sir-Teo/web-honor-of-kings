import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-entities/jungle-fresh-clock.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');

test('whole original fresh reset reaches Map request with logical0 and keeps resume separate',()=>{
 assert.equal(p.fixtures.length,5);
 for(const f of p.fixtures){assert.equal(f.afterLogicalMs,0);assert.equal(f.afterCompletedFrames,0);assert.equal(f.afterAdjacent84,0);assert.equal(f.afterRunning,true);assert.equal(f.afterOriginMs,123456);
  assert.equal(f.mapRequests.length,f.mapGenerationValid&&!f.battleAlreadyStarted?1:0);
  for(const q of f.mapRequests){assert.equal(q.logical80,0);assert.equal(q.completed5c,0);assert.equal(q.running48,true);}
  assert.ok(f.calls.indexOf('timestamp')<f.calls.indexOf('actual-BattleLogic-prefix'));
 }
 assert.equal(p.fixtureContract.actualWholeClockReset,true);assert.equal(p.fixtureContract.mapBodyExecuted,false);assert.equal(p.normalCampSpawnAdmitted,false);
});

test('fresh reset source/cells/paired guards and exact source ranges stay authenticated',async()=>{
 for(const r of Object.values(p.captureArtifacts)){const b=await readFile('public'+r.url);assert.equal(b.length,r.length);assert.equal(sha(b),r.sha256);}
 const s=JSON.parse(await readFile('public'+p.captureSummary.url));assert.equal(s.stableUsedBytes,true);assert.equal(s.usedMappingsEqual,true);assert.equal(s.frameRunning48,false);assert.deepEqual(s.changedRanges,[]);
 for(const r of s.receipts)if(!r.name.endsWith('-end'))assert.equal(p.captureArtifacts[r.name+'.bin'].sha256,p.captureArtifacts[r.name+'-end.bin'].sha256);
 for(const c of p.bindings){const r=s.receipts.find(r=>BigInt(r.address)===BigInt(s.bias)+BigInt(c.cellRva)&&r.length===8&&!r.name.endsWith('-end'));const b=await readFile('public'+p.captureArtifacts[r.name+'.bin'].url);assert.equal(b.readBigUInt64LE()&0x00ffffffffffffffn,BigInt(s.bias)+BigInt(c.actualTargetRva));}
 for(const r of p.source)assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);
 assert.equal(sha(await readFile('public'+p.dependency.url)),p.dependency.sha256);assert.equal(p.fixtureContract.targetCalls,0);
});
