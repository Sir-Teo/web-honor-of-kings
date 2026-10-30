import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const bytes=await readFile('public/reference/native-projectiles/angela-s1-age-placement.json'),p=JSON.parse(bytes);
test('AGE actor2 placement proof binds exact source field and managed slots with intact code hashes',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'10f6c52a2f3ffe65f5ddfe83730a044334d8280e10ad622131ed9f8c3a81cfaa');
 assert.equal(p.nativeSchema.fields.find(x=>x.name==='targetId').nativeFieldOffset,0x124);
 for(const c of p.code)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.sha256);
 const slot=n=>p.managedPointerSlots.find(x=>x.slotRva===n);
 assert.equal(slot('0xe9db098').registeredMethods[0].name,'GetGameObject');assert.deepEqual(slot('0xea1b228').registeredMethods[0].parameterNames,['particle','parent','model']);
 assert.deepEqual(slot('0xec34820').registeredMethods[0].parameterNames,['parent','worldPositionStays']);
 const ctor=p.constructorDefaults;assert.deepEqual(ctor.bindPosOffset,[0,0,0]);for(const value of Object.values(ctor.booleanValues))assert.equal(value,false);
});
test('successful callback source local/world writes and parenting remain distinct from pool and frame assumptions',()=>{
 const ops=p.conditionalPlacement.poseAndParentOperations;assert.deepEqual(ops.map(x=>x.order),[1,2,3,4,5]);
 assert.match(ops[1].operation,/localPosition/);assert.match(ops[1].operation,/localRotation/);assert.match(ops[2].operation,/world position/);assert.match(ops[3].operation,/SetParent\(parent,true\)/);
 assert.equal(p.admitted.conditionalTarget2IdentityToParent,true);assert.equal(p.admitted.selectedLiveInstance,false);assert.equal(p.admitted.initialPoolParentIdentity,false);assert.equal(p.admitted.sourceBindQuaternionValue,false);assert.equal(p.admitted.wholeFrameSchedulerOrder,false);
 assert.ok(p.code.find(x=>x.name==='one-argument SetParent preserves world pose').assembly.includes('bedc444: mov w2, #1'));
});
