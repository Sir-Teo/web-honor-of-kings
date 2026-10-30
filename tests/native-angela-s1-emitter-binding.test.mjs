import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-projectiles/angela-s1-emitter-binding.json','utf8'));
test('emitter producer preserves source ordering and exact native accessor names',()=>{
 assert.equal(p.producerChain[0].at,'0x159f4ec');assert.ok(p.producerChain.some(x=>x.at==='0x159f5a0..5b4'));assert.ok(p.producerChain.some(x=>x.at==='0x159f6a0..6ac'));
 assert.deepEqual(p.icalls.map(x=>x.name),['UnityEngine.Component::get_transform','UnityEngine.Component::get_gameObject','UnityEngine.Transform::get_position_Injected','UnityEngine.Transform::get_localPosition_Injected']);
 for(const x of [...p.code,...p.icalls.map(x=>x.code)])assert.equal(createHash('sha256').update(Buffer.from(x.bytesHex,'hex')).digest('hex'),x.sha256);
 assert.ok(p.code.find(x=>x.name==='ordinary-update-owner-component-selection').assembly.includes('159f4ec: ldr x8, [x0, #0x30]'));
 assert.equal(p.admitted.sourceCurrentHierarchyHandleProducer,true);assert.equal(p.admitted.sourceClassRangeName,false);assert.equal(p.admitted.exactCurrentInstance,false);assert.equal(p.admitted.ageRootTransformWriteProducer,false);
});
test('short fly duration does not promote retirement, pool reuse or browser time to native authority',()=>{
 assert.equal(p.retirementReview.rawLifetimeSeconds,2);assert.equal(p.retirementReview.admittedFlyDurationSeconds,.7);assert.equal(p.retirementReview.retirementAdmitted,false);
 let age=0,seconds=0;for(let i=0;i<42;i++){const dt=Math.fround(.7/42);seconds+=dt;age=Math.fround(age+Math.fround(dt*100)*.5);}assert.ok(seconds<.701);assert.ok(age>34&&age<36);
 assert.equal(p.nearestOpenProducer.notClosed.length,3);
});
