import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-camera/watch-skill-bullet-consumer.json'));
const b=await build({stdin:{contents:"export * from './src/native-watch-bullet-camera';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('Watch enter admission and effect order match64 native wrappers',()=>{
 assert.equal(p.enterFixtures.length,64);for(const f of p.enterFixtures)assert.deepEqual(m.nativeWatchBulletEnter(f.mapPresent,f.alreadyTracked,f.focusOwner,f.owner,f.bullet),f.result);
 assert.deepEqual(m.nativeWatchBulletEnter(true,true,9,9,999).effects,[]);assert.deepEqual(m.nativeWatchBulletEnter(true,false,9,9,999).effects,[{kind:'free-watch-focus'},{kind:'map-add',owner:9,bullet:999}]);
});
test('prepared valid bullet decisions match64 native leaves and keep boundaryfix out of lock request',()=>{
 assert.equal(p.validBulletFixtures.length,64);for(const f of p.validBulletFixtures)assert.deepEqual(m.nativeWatchValidBulletTrack(f.focusOwner,f.owner,f.moving,f.position,f.insideBoundary),f.result);
 const r=m.nativeWatchValidBulletTrack(9,9,false,[1.5,2.5,3.5],true);assert.deepEqual(r.boundaryQueries[0].point,[1.5,12.5,3.5]);assert.deepEqual(r.effects[0],{kind:'absolute-lock-request',position:[1.5,2.5,3.5],arguments:[0,0,0]});
});
test('Watch lifecycle is bound while native delegate routing and ordinary player applicability remain qualified',()=>{
 assert.equal(p.sourceSlots['0xea03c58'],'0x65be504');assert.equal(p.sourceSlots['0xea03c60'],'0x65be9f0');assert.equal(p.sourceSlots['0xea03c68'],'0x65beea0');assert.equal(p.sourceSlots['0xe94f658'],'0x4812ef4');assert.equal(p.admission.watchFormLifecycleSourceBound,true);
 for(const k of ['nativePacketToExactManagedDelegateJoined','currentWatchLifecycleObserved','ordinaryPlayerMainCameraConsumerEstablished','finalCameraPoseOrMatrixPorted','gameChangesMade'])assert.equal(p.admission[k],false);
 assert.ok(!p.registeredMethods.some(x=>x.name==='OnWatchCameraFollowBulletLeave'));assert.match(p.consumer.endedBulletCleanup,/No direct phase2/);
});
test('Watch consumer source and immutable native event producer stay byte bound',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(readFileSync('public'+p.producerDependency.url)),p.producerDependency.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);assert.equal(sha(Buffer.from(p.defaultBoundaryFix.bytesHex,'hex')),p.defaultBoundaryFix.sha256);
});
