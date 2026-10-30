import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const raw=await readFile('public/reference/native-combat/global-event-storage.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
test('original global-event constructors establish616 inline records under the declared observer contract',()=>{
 assert.equal(p.fixtures.length,2);
 for(const f of p.fixtures){assert.equal(f.vtableRva,'0x48ff7f8');assert.equal(f.arrayOffset,72);assert.equal(f.count,616);assert.equal(f.stride,72);assert.equal(f.constructedRecords,616);
  assert.deepEqual(f.registrationOffsets,['0x0','0x0','0x0','0x0']);
  assert.equal(f.event489.index,489);assert.equal(f.event489.offset,72+489*72);assert.equal(f.lastRecord.index,615);assert.equal(f.lastRecord.offset+72,p.contract.inlineStorageEndExclusive);
  for(const r of [f.event489,f.lastRecord])for(const key of ['mainPointer','mainCount','oncePointer','onceCount','dispatchAndFlags40'])assert.equal(r[key],0);
 }
 assert.equal(p.fixtures[1].prefillByte,165);assert.notEqual(p.fixtures[0].base,p.fixtures[1].base);
 assert.equal(p.contract.event489RecordOffset,35280);assert.equal(p.contract.inlineStorageEndExclusive,44424);
 assert.equal(p.contract.observerDispatchExecuted,false);assert.equal(p.contract.registrationObserverRecordsOnly,true);assert.equal(p.contract.targetCalls,0);
});
test('event storage proof pins retained source and does not authenticate current listeners by construction alone',async()=>{
 assert.equal(sha(raw),'cc9c5d25e1b92689fd2422d336c6461efc87906530939a9d4510ed37a27f0df6');
 for(const s of p.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
 assert.equal(sha(await readFile(p.fixtureProgram.path)),p.fixtureProgram.sha256);
 assert.deepEqual(p.bindings.map(b=>[b.cellRva,b.sourceTargetRva]),[['0x49f8e90','0x3919a04'],['0x4a58680','0x2399cf0'],['0x4b5b630','0x3931204'],['0x4b5b660','0x3931570']]);
 assert.match(p.findings.join(' '),/does not establish.*current/);assert.match(p.limits.join(' '),/independently authenticate/);
});
