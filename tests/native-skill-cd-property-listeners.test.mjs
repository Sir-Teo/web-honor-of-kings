import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/skill-cd-property-listeners.json'));
const indices=records=>records.map(r=>r.slotIndex);
test('property listener registration, member dispatch and equipment caller receipts remain exact',()=>{
 for(const r of[p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x49eefa0'],'0x2fa8458');assert.equal(p.pointerFixups['0x4ae9ae8'],'0x2fa842c');assert.equal(p.pointerFixups['0x4ac62a0'],'0x2c48988');assert.equal(p.emulation.registrationResultStubs,0);assert.equal(p.emulation.listenerIdentityOrInvokeStubs,0);assert.equal(p.emulation.propertyCallbackBodyStubs,0);assert.equal(p.emulation.cacheRefreshEntryRecorder,true);
 const equip=p.code.find(c=>c.name==='Equipment property19 application').instructions.join('\n');assert.match(equip,/mov w1, #0x13/);assert.match(equip,/mov w3, #1/);assert.match(equip,/blr x8/);
 assert.equal(0x108+19*0x30,0x498);assert.equal(0x108+18*0x30,0x468);
});
test('normal Init registers each concrete slot in both property lists and deduplicates owner/member identity',()=>{
 assert.deepEqual(p.registrations.map(r=>r.slotIndex),[0,1,2,3,6]);
 for(let j=0;j<p.registrations.length;j++)for(const key of['18','19']){
  const records=p.registrations[j].after[key];assert.deepEqual(indices(records),[0,1,2,3,6].slice(0,j+1));
  for(const r of records){assert.equal(r.memberRva,'0x2fa8458');assert.equal(r.memberAdjustment,0);assert.equal(r.ownerGeneration,7);assert.equal(r.constructed,true);assert.equal(r.invokeRva,'0x3addd5c');}
 }
 assert.deepEqual(p.duplicateRegistration.after,p.registrations.at(-1).after);
});
test('equipment property19 stores before synchronous callbacks to every registered hero cache entry',()=>{
 for(const f of p.changes.filter(f=>f.propertyId===19&&f.notify&&!f.disabled)){
  assert.equal(f.returned,true);assert.equal(f.events[0].kind,'property-stored');assert.equal(f.afterExtra54,(f.beforeExtra54+f.deltaRaw)|0);
  const callbacks=f.events.filter(e=>e.kind==='original-property-callback'),refresh=f.events.filter(e=>e.kind==='cache-refresh-entry');assert.deepEqual(indices(callbacks),[0,1,2,3,6]);assert.deepEqual(indices(refresh),[0,1,2,3,6]);
  for(const e of refresh){assert.equal(e.notify,1);assert.equal(e.override,0);assert.equal(e.property19Extra54,f.afterExtra54);assert.equal(e.stage,'equipment-property-add');}
  for(let j=1;j<f.events.length;j+=2){assert.equal(f.events[j].kind,'original-property-callback');assert.equal(f.events[j+1].kind,'cache-refresh-entry');assert.equal(f.events[j].slotIndex,f.events[j+1].slotIndex);}
 }
});
test('property18 callback filtering, notify/disabled guards and Reset removal retain native boundaries',()=>{
 const f=p.changes.find(f=>f.propertyId===18);assert.deepEqual(indices(f.events.filter(e=>e.kind==='original-property-callback')),[0,1,2,3,6]);assert.deepEqual(indices(f.events.filter(e=>e.kind==='cache-refresh-entry')),[0]);
 const silent=p.changes.find(f=>!f.notify);assert.equal(silent.afterExtra54,silent.beforeExtra54+silent.deltaRaw);assert.deepEqual(silent.events.map(e=>e.kind),['property-stored']);
 const disabled=p.changes.find(f=>f.disabled);assert.equal(disabled.afterExtra54,disabled.beforeExtra54);assert.deepEqual(disabled.events,[]);
 for(const key of['18','19'])assert.deepEqual(indices(p.unregistration.after[key]),[0,1,2,3]);assert.deepEqual(p.duplicateRemoval.after,p.unregistration.after);assert.deepEqual(indices(p.changeAfterRemoval.events.filter(e=>e.kind==='cache-refresh-entry')),[0,1,2,3]);
});
