import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-select-counter.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-select-counter.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualValidEventActorAndController:true,literalTemplateD6TrueWithoutOverrides:true,actualSharedCallbackDeliveredOnce:true,observerDoesNotMutateCount:true};
test('literal source leaf writes ID15 counter before observer and preserves original signed32 arithmetic',()=>{
 for(const f of p.fixtures.filter(f=>f.literalForbidSelect)){const q=api.nativeJungleBornSelectCounterPrepared(f.oldCount,f.leave,g);assert.equal(q.count,f.newCount);assert.deepEqual({...q.observerRequest,count:q.count},f.observerRequests[0]);assert.equal(q.controllerByteOffset,0x23c+4*15);}
});
test('only the specifically joined nonpositive rule1 gate follows from this count',()=>{
 const a=api.nativeJungleBornSelectCounterPrepared(0,false,g);assert.equal(a.count,1);assert.equal(a.passesSpecificRule1NonpositiveCounterGate,false);
 const b=api.nativeJungleBornSelectCounterPrepared(a.count,true,g);assert.equal(b.count,0);assert.equal(b.passesSpecificRule1NonpositiveCounterGate,true);
 assert.throws(()=>api.nativeJungleBornSelectCounterPrepared(0,false,{...g,observerDoesNotMutateCount:false}),RangeError);
});
test('false literal flag does not touch counter and immutable proof stays pinned',()=>{
 const f=p.fixtures.find(f=>!f.literalForbidSelect);assert.equal(f.newCount,f.oldCount);assert.deepEqual(f.observerRequests,[]);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_SELECT_COUNTER_SOURCE.sha256);
});
