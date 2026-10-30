import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-request-prepare.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-request-prepare.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualEvent70RequestReachedAfterTimeGate:true,actualSelected50028Event70AndPassiveContextCallbacks:true,actualNullOwnerPoolFactoryResetAndSlotInitializer:true,actualUnchanged50028RowAndProgramName:true,actualEventSource70InvalidSoOwner58Selected:true,actualOriginalExecutionCopyAndNoReentrantMutation:true};
const gates={eventContextValid:true,ownerActorValid:true,executionContextValid:true,programNameNonzero:true};
test('whole original Event70 initializer/copy produces Slot1/type1, distinct exposing and manager creation fields',()=>{
 const q=api.nativeJungleBornRequestPrepare(gates,g),f=p.fixtures[0].startRequests[0];assert.equal(q.slotIndex,f.slotC8);assert.equal(q.executionType,f.type110);assert.equal(q.exposing1E9,!!f.exposing1E9);assert.equal(q.allowCreate1EB,!!f.allowCreate1EB);assert.equal(q.customActorMapCount,f.customActorMapCount16C);assert.equal(q.actionInstalled,false);
 assert.equal(p.fixtures[0].reset.type5C,0);assert.equal(p.fixtures[1].startRequests[0].exposing1E9,1);assert.equal(p.fixtures[1].startRequests[0].allowCreate1EB,1);
});
test('stale event owner/execution or absent program cannot request Action creation',()=>{
 for(const [i,key]of ['eventContextValid','ownerActorValid','executionContextValid','programNameNonzero'].entries()){assert.equal(api.nativeJungleBornRequestPrepare({...gates,[key]:false},g),null);assert.equal(p.fixtures[i+2].startRequests.length,0);}
 assert.throws(()=>api.nativeJungleBornRequestPrepare(gates,{...g,actualNullOwnerPoolFactoryResetAndSlotInitializer:false}),RangeError);
});
test('common prefix and real E8 preserve duplicate owner UnityObject roles and actual manager arg5',()=>{
 const q=api.nativeJungleBornRequestPrepare(gates,g),f=p.fixtures.at(-1).managerRequests[0];assert.equal(f.createArg2,q.managerCreateArgs.arg2);assert.equal(f.createArg3,q.managerCreateArgs.arg3);assert.equal(!!f.allowCreateArg5,q.managerCreateArgs.arg5);assert.equal(f.unityActorHandles.length,2);assert.equal(f.unityActorHandles[0],f.unityActorHandles[1]);assert.deepEqual(q.unityActorRoles,['owner','owner']);
});
test('new immutable proof preserves current stale Action boundary and exact slot initializer',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_REQUEST_PREPARE_SOURCE.sha256);assert.equal(p.cells['0x4ae8a40'].leafRva,'0x2f9084c');assert.equal(p.request.actionInstalled,false);assert.match(p.corrections.join(' '),/stale/);
});
