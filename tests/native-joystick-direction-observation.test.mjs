import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-navigation/joystick-direction-observation.json'));
test('authorized ordinary gesture preserves release and host identity',()=>{
 assert.equal(p.context.hero,169);assert.equal(p.context.generation,14);assert.equal(p.context.host,'0x6ee8d00438');
 assert.equal(p.gesture.durationMs,10000);assert.equal(p.gesture.commandSucceeded,true);assert.equal(p.gesture.releaseReturnCode,0);
 assert.equal(p.gesture.preconditionsPassed,true);assert.deepEqual(p.gesture.pids,['3236']);
 assert.deepEqual(p.samples[0].positionRawInt3,[-15462,0,-14420]);assert.deepEqual(p.samples.at(-1).positionRawInt3,[19190,0,-15253]);
});
test('motion samples corroborate direction bypass without query or wall-clearance admission',()=>{
 assert.equal(p.samples[0].path2c,1);assert.ok(p.samples.slice(2).every(s=>s.path2c===0));
 assert.ok(p.samples.some(s=>s.pmDirectionRawInt3[0]!==0));
 assert.equal(p.admission.conditionalCachedCommandToDirectionSetterSourceJoined,true);
 for(const k of ['currentOpcode51ExecutionObserved','currentCachedConsumerSchedulingObserved','sameReceiverDuringUniformQueryObserved','joystickPrimaryNavRadiusCollisionEstablished','nativeWalkabilityPortEstablished'])assert.equal(p.admission[k],false);
});
test('repaired idle context indices and source/gesture receipts are byte-bound',()=>{
 assert.deepEqual(p.currentContextIndexEndpoint.map(x=>x.storedIndex),[0,1]);
 for(const c of p.currentContextIndexEndpoint)assert.deepEqual(c.functions,{'0x78':'0x2a12b10','0x90':'0x2a12c8c'});
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const c of p.sourceCode)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(sha(readFileSync(p.gestureReceipt.path)),p.gestureReceipt.sha256);
});
