import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-move-stop.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('named StopMoveCmd producer and execute route retain exact original source and dependencies',async()=>{
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.name);}
 assert.equal(Buffer.from(proof.classBinding.nameBytesHex,'hex').toString(),'StopMoveCmd\0');assert.equal(proof.classBinding.commandType,3);assert.equal(proof.classBinding.executeVirtualOffset,'0x68');
 assert.equal(proof.pointerJoins['0x457d808'],'0x227d498');assert.equal(proof.pointerJoins['0x4a462c8'],'0x227d15c');assert.equal(proof.pointerJoins['0x4bbf2f8'],'0x3ea9fe8');
});
test('historical controller callback binds normal queue8d0 separately from event queue8f0',()=>{
 const cap=proof.capturedControllerCallback,slot=Buffer.from(cap.slotCapture.bytesHex,'hex'),code=Buffer.from(cap.codeCapture.bytesHex,'hex');assert.equal(sha(slot),cap.slotCapture.receipt.sha256);assert.equal(sha(code),cap.codeCapture.receipt.sha256);
 assert.equal((slot.readBigUInt64LE()&0x00ffffffffffffffn)-BigInt(cap.bias),0x35a78bcn);assert.equal(code.subarray(0,16).toString('hex'),proof.code.find(c=>c.rva==='0x35a78bc').bytesHex);assert.equal(cap.slot,'0x2c8');
});
for(const f of proof.fixtures)test('original StopMoveCmd immediate path: '+f.kind,()=>{
 const packet=f.packetCalls.find(c=>c.kind==='frame-synchronizer-enqueue-endpoint');assert.deepEqual(packet,{kind:'frame-synchronizer-enqueue-endpoint',type:3,...f.packetInput});
 const valid=!['actor-absent','actor-info-stale','actor-root-stale'].includes(f.kind),queued=valid&&f.kind!=='gate-declined';
 assert.equal(f.after.direction81,!valid);assert.equal(f.after.movement88,!valid);assert.deepEqual(f.after.normalKinds,queued?[3]:[]);
 const clears=f.executorCalls.filter(c=>c.kind==='original-driver-flag-clear');assert.deepEqual(clears,valid?[{kind:'original-driver-flag-clear',offset:'0x88'},{kind:'original-driver-flag-clear',offset:'0x81'}]:[]);
 const gate=f.executorCalls.findIndex(c=>c.kind==='prepared-controller-input-gate'),lastClear=f.executorCalls.findLastIndex(c=>c.kind==='original-driver-flag-clear');if(valid)assert.ok(gate>lastClear);
 assert.equal(f.executorCalls.filter(c=>c.kind==='normal-command-append').length,Number(queued));assert.equal(f.executorCalls.some(c=>c.kind==='unexpected-skill-abort'),false);
 for(const key of ['cachedMoveTag','currentMoveTag','counterA4','usedD5','usedD6','skillSlots'])assert.deepEqual(f.after[key],f.before[key],key+' must remain unchanged by the selected immediate path');
 assert.equal(f.after.cachedMoveTag,11);assert.equal(f.after.currentMoveTag,11);assert.deepEqual(f.after.skillSlots,[2]);
 if(f.repeated){assert.deepEqual(f.repeated.after.normalKinds,[3,3]);assert.equal(f.repeated.after.direction81,false);assert.equal(f.repeated.after.movement88,false);}
});
