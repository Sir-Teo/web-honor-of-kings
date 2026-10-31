import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {optionalReferenceInputAvailable as available} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-leave.json'));
test('Flash Leave proof authenticates complete worker bytes, generator and input dependencies',()=>{
 for(const r of [p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 if(available(p.nativeSource.path))assert.equal(sha(readFileSync(p.nativeSource.path)),p.nativeSource.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4b4af28'],'0x381221c');assert.equal(p.pointerFixups['0x4bddf18'],'0x41017d0');
 assert.equal(p.pointerFixups['0x4a54cd8'],'0x2389050');assert.equal(p.pointerFixups['0x4a54ce8'],'0x23893f0');
});
test('24 original Leave gate fixtures retain C5, controller and extra-final-check distinctions',()=>{
 assert.equal(p.gateFixtures.length,24);const seen=new Set();
 for(const f of p.gateFixtures){const i=f.input,admitted=i.c5&&!i.flag1a7&&i.controller274<=0;seen.add(JSON.stringify(i));assert.deepEqual(f.requests,admitted&&!i.flag1a6?['381221c']:[]);assert.equal(f.stoppedAt,admitted&&i.flag1a6?'0x380f2ec':'0x380f090');}
 assert.equal(seen.size,24);assert.match(p.limits.join(' '),/C5false gate skip does not prove/);
});
test('completed literal Flash validates and postprocesses CURRENT point rather than restoring initial94',()=>{
 const f=p.workerFixtures.find(f=>f.input.completed&&f.input.pointAccepted);
 assert.deepEqual(f.calls,[{kind:'point-validation',point:f.current},{kind:'postprocess',point:f.current},{kind:'frame-request',frame:0},{kind:'physical-request',point:f.current,argument2:0}]);
 assert.notDeepEqual(f.current,f.initialPoint);assert.match(p.contract.completed,/initial94 is not blindly restored/);
});
test('incomplete literal Flash validates initial94, requests ground and final point before completion',()=>{
 const f=p.workerFixtures.find(f=>!f.input.completed&&f.input.pointAccepted);
 assert.deepEqual(f.calls,[{kind:'point-validation',point:f.initialPoint},{kind:'height',point:f.initialPoint},{kind:'postprocess',point:[5000,300,1000]},{kind:'frame-request',frame:0},{kind:'physical-request',point:[5000,300,1000],argument2:0}]);
 assert.match(p.contract.timing,/Late first132 Enter\+Leave/);
});
test('four original rejected-point branches retain explicit recovery and different fallback points',()=>{
 const fixtures=p.workerFixtures.filter(f=>!f.input.pointAccepted);assert.equal(fixtures.length,4);
 for(const f of fixtures){assert.equal(f.calls.find(c=>c.kind==='recovery').provider,f.input.completed?'current-forward':'initial-forward');}
 assert.deepEqual(fixtures.map(f=>f.calls.find(c=>c.kind==='physical-request').point),[[4700,300,1100],[1000,300,1000],[4700,300,1100],[5000,70,1000]]);
 assert.equal(p.providers.postprocessor,'identity provider; output flag0');assert.match(p.limits.join(' '),/not reconstructed geometry/);
});
