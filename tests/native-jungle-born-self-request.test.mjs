import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-self-request.json'),p=JSON.parse(bytes),bridgeBytes=await readFile('public/reference/native-entities/jungle-born-self-wrapper-bridge.json'),bridge=JSON.parse(bridgeBytes),b=await build({entryPoints:['src/native-jungle-born-self-request.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualR0Tick0DeliveredAndNoTemplateOverride:true,actualActor0IsOriginatingMonsterAndValidBuffComponent:true,actualValidParentExecutionContextAndSelfWrapperPath:true,originalUpstreamTickCallbacksAccepted:true};
test('original literal actor0 and Self dispatcher stay distinct from actor1 and Target84',()=>{
 const f=p.dispatcherFixture;assert.notEqual(f.sourceActor,f.differentActor1);assert.equal(f.selectedTarget0,f.sourceActor);assert.deepEqual(f.defaults.probabilities,[100,100,100]);assert.equal(f.defaults.choose,0);assert.deepEqual(f.selfWrapperCalls.map(v=>v.combineId),[900032,0,0]);assert.ok(f.selfWrapperCalls.every(v=>v.actorHandlePointer===f.sourceActor));
});
test('actual Self wrapper bridge and original valid-positive guard suppress zeroID/invalid target',()=>{
 assert.equal(bridge.slots['0x4aec330'],'0x2fdb7a0');assert.equal(bridge.slots['0x4aec340'],'0x2fdb874');assert.deepEqual(p.wrapperGateFixtures.map(f=>f.allocatorRequests.length),[1,0,0]);
 const r=api.nativeJungleBornSelfRequestPrepared('monster:new-life',-1,g);assert.equal(r.targetId,r.sourceId);assert.equal(r.combineId,900032);assert.equal(r.layerArgument,-1);assert.equal(r.allocationOrActivationAdmitted,false);
});
test('actual Tick and upstream callbacks remain required; immutable source hashes are pinned',()=>{
 assert.throws(()=>api.nativeJungleBornSelfRequestPrepared('monster',0,{...g,actualR0Tick0DeliveredAndNoTemplateOverride:false}),RangeError);assert.throws(()=>api.nativeJungleBornSelfRequestPrepared('monster',0.5,g),RangeError);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_SELF_SOURCE.dispatcherSha256);assert.equal(createHash('sha256').update(bridgeBytes).digest('hex'),api.NATIVE_JUNGLE_BORN_SELF_SOURCE.sha256);
});
