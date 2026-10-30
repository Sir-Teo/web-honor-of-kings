import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-combat/buff-context-startup.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-buff-context-startup.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualBuffRow3B1ToOwner60AndOriginalTail:true,postDurationCallbackDoesNotMutateOwnerOrAction:true,actualFrameSynchr58Input:true};
test('actual Buff row3B1 and D73 lowbit gate reproduce original whole tail including zero frame and invalid Action',()=>{
 for(const f of p.fixtures){const q=api.nativeBuffContextStartupPrepared({rowImmediateByte:f.row3B1,levelD73Byte:f.levelD73,fullFrameDeltaMs:f.frameDeltaMs,validActionHandle:f.validAction},g),updates=f.calls.filter(c=>c.operation==='initial-update');assert.equal(q.initialUpdate,updates.length===1);assert.equal(q.initialDeltaMs,updates[0]?.delta??0);assert.equal(q.postDurationCallbackRequested,f.calls.some(c=>c.operation==='post-duration'));}
});
test('D72 true does not start non-immediate Buff; D73 true does and source pair is not interchangeable',()=>{
 const no=p.fixtures.find(f=>f.row3B1===0&&f.levelD72===1&&f.levelD73===0),yes=p.fixtures.find(f=>f.row3B1===0&&f.levelD72===0&&f.levelD73===1);assert.ok(!no.calls.some(c=>c.operation==='initial-update'));assert.ok(yes.calls.some(c=>c.operation==='initial-update'));assert.equal(p.slots['0x4b37448'],'0x36a6dec');assert.equal(p.slots['0x4b37438'],'0x36a6de4');
});
test('fresh current selected flags are zero without generalizing across native modes',()=>{
 const c=p.capture.summary;assert.equal(c.stableUsedBytes,true);assert.equal(c.levelContext.D72,0);assert.equal(c.levelContext.D73,0);assert.equal(c.levelContext.D74,0);assert.match(c.levelContext.qualification,/no current BuffContext/);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_BUFF_CONTEXT_STARTUP_SOURCE.sha256);
});
