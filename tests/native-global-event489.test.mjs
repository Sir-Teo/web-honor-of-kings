import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const raw=await readFile('public/reference/native-combat/global-event489-empty.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
test('current wrapper has the source inherited616-record layout without assuming literal image vptr',()=>{
 const f=p.wrapperConstructorFixture;assert.equal(f.vtableRva,'0x4900a30');assert.equal(f.arrayOffset,72);assert.equal(f.count,616);
 assert.equal(f.events.filter(x=>x==='registration-observer').length,5);
 assert.equal(f.events[0],'0x39b1a24');assert.ok(f.events.includes('0x3931b60'));assert.ok(f.events.includes('0x3931204'));
 for(const c of p.captures){assert.equal(c.currentManager.imageVptrExact,false);assert.equal(c.currentManager.firstTargetRVA,'0x39b1a68');assert.equal(c.currentManager.firstTargetSourceEqual,true);assert.equal(c.currentManager.arrayEqualsThis48,true);assert.equal(c.currentManager.count40,616);}
 assert.deepEqual(p.captures[0].identity,p.captures[1].identity);assert.equal(p.installedBindings.length,6);
});
test('whole original Notify with exact current empty489 performs no callback and restores record depth',()=>{
 const f=p.emptyDispatchFixture;assert.equal(f.eventId,489);assert.equal(f.recordUnchanged,true);assert.equal(f.observerCallbacks,0);assert.equal(f.allDispatchSubroutinesOriginal,true);assert.equal(f.targetCalls,0);
 assert.deepEqual(f.calls,['0x3931570','0x3931834','0x39316a8','0x3931a30','0x39316f4','0x3931740']);
 assert.deepEqual(f.writes,[{offset:64,size:2,value:1},{offset:64,size:2,value:0}]);
 for(const c of p.captures){assert.equal(c.currentManager.event489.rawHex,f.recordHeaderHex);for(const kind of ['main','once'])assert.deepEqual(c.currentManager.event489[kind],{data:'0x0',count:0,capacity:0});}
 assert.equal(p.contract.noConcurrentObserverRegistration,true);assert.equal(p.admission.normalCampBornLifecycleComplete,false);assert.equal(p.admission.nativeEventInvoked,false);
});
test('current storage/dispatch source and all paired captures remain authenticated',async()=>{
 assert.equal(sha(raw),'277d1ae96c426b6406a0310b3eeb2326758f9141027f4d4f583e269d576ca037');
 assert.equal(sha(await readFile('public'+p.dependency.url)),p.dependency.sha256);assert.equal(sha(await readFile(p.fixtureProgram.path)),p.fixtureProgram.sha256);
 for(const s of p.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
 for(const c of p.captures){assert.equal(sha(await readFile(c.summary.path)),c.summary.sha256);assert.equal(c.usedMappingsEqual,true);for(const f of c.files){const b=await readFile(f.path);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}}
 assert.match(p.limits.join(' '),/Unrelated whole-process mappings changed/);assert.match(p.limits.join(' '),/historical constructor/);
});
