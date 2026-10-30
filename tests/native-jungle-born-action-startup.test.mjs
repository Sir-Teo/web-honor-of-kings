import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-action-startup.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-action-startup.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actual50028RowA4OneCopiedToOwner60:true,actualSuccessfulGenericActionConstructionAndOriginalStartupTail:true,actualFrameSynchr58InputAndNoReentrantMutation:true};
test('original50028 A4 producer forwards actual0/16/66 raw frame deltas, without asserting local Action time',()=>{
 for(const f of p.fixtures.filter(f=>f.rowA4===1)){const q=api.nativeJungleBornActionStartupPrepared(f.frameDeltaMs,g);assert.deepEqual(f.initialActionUpdateRequests,[q.initialActionUpdateDeltaMs]);assert.equal(q.actionRateStillRequired,true);assert.equal(q.actionInstalledByThisHelper,false);}
});
test('actual rowA4 and distinct A5 bytes are preserved and non-one immediate values do not alias true',()=>{
 const row=Buffer.from(p.row50028.bytesHex,'hex');assert.equal(row.readInt32LE(0),50028);assert.equal(row[0xa4],1);assert.equal(row[0xa5],0);
 for(const f of p.fixtures.filter(f=>!f.contextD72&&f.rowA4!==1))assert.deepEqual(f.initialActionUpdateRequests,[]);
 assert.deepEqual(p.fixtures.find(f=>f.contextD72).initialActionUpdateRequests,[66]);
});
test('construction/frame providers stay explicit and source proof stays pinned',()=>{
 assert.throws(()=>api.nativeJungleBornActionStartupPrepared(66,{...g,actualSuccessfulGenericActionConstructionAndOriginalStartupTail:false}),RangeError);assert.throws(()=>api.nativeJungleBornActionStartupPrepared(-1,g),RangeError);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_ACTION_STARTUP_SOURCE.sha256);
});
