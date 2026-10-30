import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const proof=await readFile('public/reference/native-entities/jungle-born-time-update.json'),p=JSON.parse(proof),b=await build({entryPoints:['src/native-jungle-born-time.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualInstalledPhysicalTimeEventParametersZeroOneThenFiveZeros:true,actualZeroCooldownEmptyConditionsDependencyAndSharingGroup:true,actualControllerUpdateDeliveredInMilliseconds:true,noReentrantMutationOrReset:true};
test('zero delta requests the passive Action once, without asserting an AGE Tick or self-buff execution',()=>{
 const a=api.nativeJungleBornTimeStepPrepared(api.createNativeJungleBornTime(),0,g);assert.equal(a.actionRequest.programKey,'136ceff7a1c899f3');assert.equal(a.actionRequest.actionInstalled,false);assert.equal(a.state.requestCount,1);
 assert.equal(api.nativeJungleBornTimeStepPrepared(a.state,66,g).actionRequest,null);
});
test('prepared helper matches whole original init/update sequences including exhausted-count elapsed retention',()=>{
 for(const f of p.fixtures){let s=api.createNativeJungleBornTime(),calls=[];for(const d of f.updates){const q=api.nativeJungleBornTimeStepPrepared(s,d,g);s=q.state;if(q.actionRequest)calls.push({delta:d});}assert.deepEqual(calls,f.calls);assert.equal(s.requestCount,f.countCC);assert.equal(s.elapsedMs,f.elapsedD0);}
});
test('clock and installation providers cannot be silently substituted',()=>{
 assert.throws(()=>api.nativeJungleBornTimeStepPrepared(api.createNativeJungleBornTime(),0,{...g,actualControllerUpdateDeliveredInMilliseconds:false}),RangeError);assert.throws(()=>api.nativeJungleBornTimeStepPrepared(api.createNativeJungleBornTime(),0.5,g),RangeError);assert.equal(createHash('sha256').update(proof).digest('hex'),api.NATIVE_JUNGLE_BORN_TIME_SOURCE.sha256);
});
