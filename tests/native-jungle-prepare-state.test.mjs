import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-prepare-state.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-prepare-state.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelectedOriginalMessage12HandlerAndComponentRoute:true,noReentrantStateMutation:true};
test('numeric prepare transitions match original complete message12 dispatcher and setter',()=>{
 for(const f of p.fixtures){const valid=f.component&&f.generationMatches,q=api.nativeJunglePrepareMessage12Prepared(f.value,{pointerPresent:f.component,generationMatches:f.generationMatches,stateByte:valid?f.oldState:null},g);if(valid){assert.equal(q.stateByte,f.newState);assert.deepEqual(q.callback?{old:q.callback.oldStateByte,new:q.callback.newStateByte}:null,f.callbacks[0]??null);}else assert.deepEqual(q,{stateByte:null,callback:null});}
});
test('actual current hero null component is retained as a boundary, never substituted for jungle state',()=>{
 const current=p.captures.at(-1).summary.selected.message12State;assert.equal(current.component,'0x0');assert.equal(current.stopped,'null component');assert.equal(current.expectedGeneration,0);
 assert.throws(()=>api.nativeJunglePrepareMessage12Prepared(1,{pointerPresent:false,generationMatches:false,stateByte:3},g),RangeError);
});
test('live dispatch table and proof hashes are pinned separately from unsupported callback semantics',()=>{
 const table=Buffer.from(p.messageTable.bytesHex,'hex');for(const[n,a]of[[1,0x3900f88],[4,0x3901058],[12,0x3901210]])assert.equal(0x3900f88+4*table.readUInt16LE(2*(n-1)),a);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_PREPARE_STATE_SOURCE.sha256);assert.ok(p.limits.some(s=>s.includes('callback semantics')));
});
