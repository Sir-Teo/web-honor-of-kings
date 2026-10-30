import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/projectile-event-boundary.json'));
test('first late eligible update includes activation overshoot from previous relative zero',()=>{
 const f=p.schedulingFixtures.find(f=>f.requestedActionTimes[0]===230);
 assert.deepEqual(f.events,[{kind:'enter',actionTime:230},{kind:'ordinaryUpdate',actionTime:230,relative:30,delta:30},{kind:'ordinaryUpdate',actionTime:266,relative:66,delta:36},{kind:'leave',actionTime:900}]);
 const asm=p.code.flatMap(c=>c.assembly).join('\n');assert.match(asm,/2eefbe4: str wzr, \[x20, #0x228\]/);
 assert.equal(p.conclusion.previousRelativeTimeResetOnEnter,0);
});
test('end858 is included while crossing leaves without a clamped final update',()=>{
 const full=p.schedulingFixtures[0].events;
 assert.ok(full.some(e=>e.kind==='ordinaryUpdate'&&e.actionTime===858&&e.relative===658));
 assert.ok(full.some(e=>e.kind==='leave'&&e.actionTime===859));
 const crossed=p.schedulingFixtures.find(f=>f.requestedActionTimes.length===1);
 assert.deepEqual(crossed.events,[{kind:'enter',actionTime:900},{kind:'leave',actionTime:900}]);
 const overshoot=p.schedulingFixtures.find(f=>f.requestedActionTimes[1]===1200);
 assert.deepEqual(overshoot.events,[{kind:'enter',actionTime:1000},{kind:'leave',actionTime:1000}]);
 assert.equal(p.conclusion.movementEndInclusive,true);assert.equal(p.conclusion.crossingEndClampsMovementTo858,false);
});
test('leave clears the component target and contains no length/previous-time catchup arithmetic',()=>{
 assert.equal(p.slots['0x4ae01c8'],'0x2ef1ac0');assert.equal(p.slots['0x4a58680'],'0x2399cf0');
 const leave=p.code.find(c=>c.name==='MoveBullet component leave complete');
 assert.ok(leave.assembly.length===0x820/4);assert.ok(leave.assembly.every(s=>!/#0x22[48]\]/.test(s)));
 const asm=p.code.flatMap(c=>c.assembly).join('\n');assert.match(asm,/2ef1e34: mov x1, xzr/);assert.match(asm,/2399d1c: str x1, \[x0\]/);
 assert.equal(p.conclusion.afterLeaveThisEventContinuesUpdating,false);
});
test('boundary evidence and immutable source dependencies retain their hashes',()=>{
 assert.equal(p.source.trajectorySha256,hash(read('../public/reference/native-combat/angela-s1-trajectory.json')));
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const r of p.priorProofs)assert.equal(hash(read('../'+r.path)),r.sha256);
});
