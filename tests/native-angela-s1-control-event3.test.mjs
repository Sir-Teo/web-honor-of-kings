import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const url='/reference/native-hero-animation/angela-s1-control-event3.json';
const p=JSON.parse(readFileSync('public'+url));
test('event3 source joins separate producer order, capped output reader and unadmitted animation processing',()=>{
 const ts=readFileSync('src/native-angela-s1-control-event3-profile.ts','utf8');assert.equal(sha(readFileSync('public'+url)),ts.match(/"sha256": "([a-f0-9]+)"/)[1]);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(p.nativePointerFixups['0x48afad0'],'0x35a78e8');assert.equal(p.nativePointerFixups['0x4aac820'],'0x2a30b44');assert.equal(p.producerContract.queueOffset,'0x8f0');assert.deepEqual(p.producerContract.header,{arrayPointerOffset:0,capacityOffset:24,countOffset:28,entryStride:24});
 assert.equal(p.admission.appendBeforeLaterPlayAnimProducer,true);assert.equal(p.admission.concreteCappedOutputReader,true);assert.equal(p.admission.event3OutputJumpSelected,true);
 assert.equal(p.admission.consumerProcessingOrderVersusS1,false);assert.equal(p.admission.ordinaryMovingCastRetainsRun,false);assert.equal(p.admission.currentHostQueueOrRunState,false);
 assert.match(p.consumerContract.doesNotProveProcessing,/Do not equate this export with a deferred animation command/);
});
test('complete ordinary virtual/append/copy fixtures perform only handle retention, count and reference updates',()=>{
 assert.equal(p.emulation.completeOrdinaryVirtualAndAppendAndCopy,true);assert.equal(p.emulation.calleeStubs,0);assert.equal(p.fixtures.length,4);
 for(const f of p.fixtures){
  assert.equal(f.nativeCount,f.previousCount+1);assert.ok(f.previousCount<f.capacity);assert.equal(f.eventType,3);
  assert.equal(f.nativeEventRefCount,f.eventHandleGenerationValid?6:5);assert.equal(f.eventPayloadUnchanged,true);assert.equal(f.allOtherObservedDataBytesUnchanged,true);
  assert.deepEqual(f.nativeCodeEntries,['0x35a78e8','0x35a78d8','0x2a30b44','0x2c5e0d4']);
  const stored=Buffer.from(f.nativeStoredHandleHex,'hex');assert.equal(stored.length,24);assert.equal(stored.readBigUInt64LE(),f.eventHandleGenerationValid?0x203000n:0n);
  for(const value of f.changedOffsetsFromSyntheticController){const off=Number(value);assert.ok((off>=0x90c&&off<0x910)||(off>=0x2000+24*f.previousCount&&off<0x2000+24*(f.previousCount+1))||(f.eventHandleGenerationValid&&off>=0x3008&&off<0x300c));}
 }
});
test('freshly bound type3 serializer only writes output tag and does not execute or mutate the input event',()=>{
 assert.equal(p.serializerCapture.actor,'0x6ee5d13948');assert.equal(p.serializerCapture.root,'0x6ee42ab000');assert.equal(p.serializerCapture.stableUsedBytes,true);assert.equal(p.serializerCapture.jumpByte,9);assert.equal(p.serializerCapture.jumpTargetRva,'0x2bbdd60');
 assert.equal(p.emulation.completeEvent3Serializer,true);
 assert.equal(p.serializerFixtures.length,2);
 for(const f of p.serializerFixtures){assert.equal(f.inputEventType,3);assert.equal(f.outputTag,f.generationValid?3:0);assert.equal(f.inputEventBytesUnchanged,true);assert.equal(f.allOtherOutputBytesUnchanged,true);}
});
