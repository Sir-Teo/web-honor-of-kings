import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-slot-descriptor.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-slot-descriptor.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelected2A1CD10Leaf:true,actualCurrentDifficultyLookupRowOrNull:true};
test('whole original descriptor leaf preserves distinct normal and passive IDs',()=>{
 for(const f of p.fixtures){const q=api.nativeJungleSlotDescriptorPrepared(f.slot,f.present?{skillIds:f.skillIds,passiveIds:f.passiveIds}:null,g);assert.deepEqual(q.descriptor,f.descriptor);assert.equal(q.accepted,f.accepted);assert.equal(q.contextInstallationAdmitted,false);}
});
test('passive-only and negative passive fields are nonzero requests; no unsafe negative index',()=>{
 const q=api.nativeJungleSlotDescriptorPrepared(0,{skillIds:Array(10).fill(0),passiveIds:[-7,...Array(9).fill(0)]},g);assert.equal(q.accepted,true);assert.equal(q.slotOwnedPassiveRequested,true);
 assert.throws(()=>api.nativeJungleSlotDescriptorPrepared(-1,null,g),RangeError);
 assert.throws(()=>api.nativeJungleSlotDescriptorPrepared(0,null,{...g,actualSelected2A1CD10Leaf:false}),RangeError);
});
test('source supplement retains unresolved type dispatch and actual installation',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_SLOT_DESCRIPTOR_SOURCE.sha256);assert.match(p.limits[0],/not admitted/);
});
