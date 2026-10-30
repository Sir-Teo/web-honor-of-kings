import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-slot-passive-update.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-slot-passive-update.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualInstalledSingleType0ContextAndSourceSlot:true,actualValidOwnerAndSkill:true,actualPrefixInertAndNoReentrantMutation:true};
test('whole original Slot update forwards exact delta through original passive gates',()=>{
 for(const f of p.fixtures){const q=api.nativeJungleSlotPassiveUpdatePrepared(f.delta,f.slotCounter,f.eventGenerationMatches,g);assert.deepEqual(q.eventUpdateDeltaMs===null?[]:[q.eventUpdateDeltaMs],f.updates.map(v=>v.delta));assert.equal(q.actionCreationAdmitted,false);}
});
test('zero update is real dispatch; positive and negative nonzero slot counters both block',()=>{
 assert.equal(api.nativeJungleSlotPassiveUpdatePrepared(0,0,true,g).eventUpdateDeltaMs,0);for(const c of [-2147483648,-1,1,2147483647])assert.equal(api.nativeJungleSlotPassiveUpdatePrepared(66,c,true,g).eventUpdateDeltaMs,null);
 assert.throws(()=>api.nativeJungleSlotPassiveUpdatePrepared(1.5,0,true,g),RangeError);assert.throws(()=>api.nativeJungleSlotPassiveUpdatePrepared(66,0,true,{...g,actualPrefixInertAndNoReentrantMutation:false}),RangeError);
});
test('new proof retains actual installation and event-consumer boundary',()=>{assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_SLOT_PASSIVE_UPDATE_SOURCE.sha256);assert.match(p.limits[0],/installation/);});
