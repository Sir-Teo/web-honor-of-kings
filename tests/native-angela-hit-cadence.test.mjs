import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/angela-s1-hit-cadence.json'));
test('all ten original tracks retain omitted66 interval and exact per-track windows',()=>{
 assert.equal(p.source.tracks.length,10);assert.deepEqual(p.defaults.capturedWords,[66,0,30,0]);
 for(const r of p.source.tracks)assert.ok(r.track.events[0].properties.every(q=>![4,5,6,7,8,157,159].includes(q.propertyIndex)));
 const early=p.source.tracks.filter(r=>r.track.events[0].startMs===196).map(r=>[r.childKey,r.track.index]);
 assert.deepEqual(early,[['a5b800ab978faeec',11],['a7c05e1a15f0a5a0',14]]);
 assert.equal(p.conclusion.omittedInterval,66);assert.equal(p.defaults.bRandomTriggerInterval.value,false);assert.equal(p.defaults.bTriggerWhenLeave.value,false);
});
test('first eligible call is immediate and its activation overshoot is excluded from accumulation',()=>{
 const f=p.schedulingFixtures.find(f=>f.actionTimes[0]===250).events;
 assert.deepEqual(f.map(e=>[e.actionTime,e.workerInvocations,e.accumulatorAfter]),[[250,1,0],[300,0,50],[316,1,0]]);
 const skipped=p.schedulingFixtures.find(f=>f.ineligibleActionTimes.length).events;
 assert.deepEqual(skipped,[{kind:'eligibleUpdate',actionTime:230,relative:30,workerInvocations:1,accumulatorAfter:0,previousAfter:30},{kind:'ineligible',actionTime:250},{kind:'eligibleUpdate',actionTime:296,relative:96,workerInvocations:1,accumulatorAfter:0,previousAfter:96}]);
});
test('large backlog invokes at most one worker per update and carries residual',()=>{
 const f=p.schedulingFixtures.find(f=>f.actionTimes.includes(400)).events;
 assert.deepEqual(f.map(e=>[e.actionTime,e.workerInvocations,e.accumulatorAfter]),[[200,1,0],[400,1,134],[401,1,69],[402,1,4]]);
 assert.equal(p.conclusion.everyEligibleUpdateChecksUnconditionally,false);
 assert.equal(p.conclusion.maxOrdinaryWorkerInvocationsPerEligibleUpdate,1);
});
test('exact end still uses normal cadence and crossing has no forced worker',()=>{
 const f=p.schedulingFixtures.find(f=>f.actionTimes[0]===900).events;
 assert.deepEqual(f,[{kind:'eligibleUpdate',actionTime:900,relative:700,workerInvocations:1,accumulatorAfter:0,previousAfter:700},{kind:'leave',actionTime:901}]);
 const whole=p.schedulingFixtures.find(f=>f.actionTimes.length===1).events;assert.deepEqual(whole,[{kind:'leave',actionTime:901}]);
 assert.equal(p.conclusion.endInclusive,true);assert.equal(p.conclusion.workerOnEndCrossing,false);
});
test('native first/accumulator branches and actual worker remain bound',()=>{
 assert.equal(p.slots['0x4ae51b8'],'0x2f4f4f4');assert.equal(p.slots['0x4ae52d8'],'0x2f548a8');
 const asm=[...p.code,...p.runtimeCode].flatMap(c=>c.assembly).join('\n');
 assert.match(asm,/2f475cc: strh w22, \[x9\]/);assert.match(asm,/2f48ec0: b #0x2f48fbc/);
 assert.match(asm,/2f48f28: b.lt #0x2f48fbc/);assert.match(asm,/2f48f54: sub w8, w9, w8/);
 assert.match(asm,/2f548e4: cbnz w21, #0x2f5490c/);assert.match(asm,/2f54bbc: str w8, \[x19, #0x324\]/);
});
test('native and immutable source dependencies retain exact hashes',()=>{
 assert.equal(p.source.trajectorySha256,hash(read('../public/reference/native-combat/angela-s1-trajectory.json')));
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const r of p.priorProofs)assert.equal(hash(read('../'+r.path)),r.sha256);
});
