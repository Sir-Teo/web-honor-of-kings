import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-track-bind.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-track-bind.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualCapturedR0TemplateNodeDescriptorAndSingleDefaultTrack:true,actualOriginalTrackConstructorOrOrdinaryReturnReset:true,actualOriginalTrackFactoryBindAndFirstTraversal:true,actualEnabledTrackEmptyConditionListAndZeroField58:true,actualOriginalLocalTrackResultMapAndNoReentrantMutation:true,actualPostConstructorMarkerRuntimeVirtual98PreparedOriginal:true,actualValidEventTrackParentHandlesAndNoLaterTemplateOverride:true};
test('original reset, empty-condition evaluation, local start state and flag transport match the R0 leaf',()=>{
 const q=api.nativeJungleBornTrackBindPrepared('R0-node',0,g);for(const f of p.fixtures.slice(0,3)){assert.equal(q.firstConditionResult,Number(f.emptyConditionResult));assert.equal(q.track.flag7A,!!f.afterStart7A);assert.equal(q.track.active7B,!!f.active7B);assert.equal(q.onDeliveredTick.parentExecution1EB,!!f.execution1EB);assert.deepEqual([q.track.clock68,q.track.previous6C],f.trackClock);assert.equal(q.localResultEntry,Number(f.localResultEntry));assert.equal(q.runtimeEvent.startRaw,f.boundEventStart30);}
 assert.equal(q.tickDelivered,false);assert.equal(q.actionInstalled,false);assert.equal(q.actualRuntimeVirtual98SelectionObserved,false);
});
test('factory prepare alone is not a reset, and a false start argument overwrites the reset flag',()=>{
 assert.equal(p.fixtures[3].afterPrepare7A,0);assert.equal(p.fixtures[3].afterStart7A,1);assert.equal(p.fixtures[4].afterReset7A,1);assert.equal(p.fixtures[4].afterStart7A,0);assert.equal(p.fixtures[4].execution1EB,0);assert.equal(p.fixtures[5].active7B,0);assert.equal(p.fixtures[7].boundEventStart30,23);
});
test('physical runtime virtual98 selection, enabled empty branch and original reset remain explicit obligations',()=>{
 for(const k of ['actualPostConstructorMarkerRuntimeVirtual98PreparedOriginal','actualEnabledTrackEmptyConditionListAndZeroField58','actualOriginalTrackConstructorOrOrdinaryReturnReset'])assert.throws(()=>api.nativeJungleBornTrackBindPrepared('R0-node',0,{...g,[k]:false}),RangeError);
 assert.throws(()=>api.nativeJungleBornTrackBindPrepared('R0-node',23,g),RangeError);
});
test('new immutable proof binds the actual runtime ClassInfo separately from the event template',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_TRACK_BIND_SOURCE.sha256);assert.equal(p.currentProfile.runtimeClassHash,'0x353f4812');assert.equal(p.currentProfile.runtimeClassSize,344);assert.equal(p.currentProfile.actualRuntimeVirtual98Observed,false);assert.equal(p.sourceCells['0x4b6e3f8'],'0x39ede18');assert.equal(p.sourceCells['0x4acfeb0'],'0x2d20c70');assert.equal(p.sourceCells['0x4acfec0'],'0x2d20c9c');
});
