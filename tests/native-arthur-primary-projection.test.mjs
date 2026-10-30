import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-primary-projection.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-primary-projection.json'),proof=JSON.parse(bytes);
const admission={selectedPreparedSinglePrimaryMap:true,fullFrozenGridAndGeometryResolved:true,enabledPrimaryMaterialOverride:true,sourceBoundsAndZero1ad1b0Resolved:true,validQueryGenerationResolved:true,sameInitializedFrame0:true,entityMasks129_0_0AndFlags0:true,excludedFrameKeysEmpty:true,noInterveningMapMutation:true};
test('prepared single-key0 provider matches whole original35b5654 geometry and exact visited cell order',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_PRIMARY_PROJECTION_SOURCE.sha256);
 for(const f of proof.emulation.fixtures){const r=api.nativeArthurPreparedPrimaryProjection(f,admission);assert.equal(r.status,'resolved');assert.equal(r.success,f.success,JSON.stringify(f));assert.deepEqual(r.positionRaw,f.positionRaw,JSON.stringify(f));assert.deepEqual(r.cells,f.cells,JSON.stringify(f));assert.equal(r.actorPositionCommitted,false);assert.equal(r.groundHeightResolved,false);}
 assert(proof.emulation.fixtures.some(f=>f.success));assert(proof.emulation.fixtures.some(f=>!f.success));assert.equal(proof.emulation.providerOutputStubs,0);
});
test('does not admit unknown map policies, far coordinates or invalid inputs',()=>{
 const input={trial:[-10000,0,-17000],center:[-16813,0,-17192]};
 for(const key of Object.keys(admission))assert.throws(()=>api.nativeArthurPreparedPrimaryProjection(input,{...admission,[key]:false}),RangeError);
 assert.equal(api.nativeArthurPreparedPrimaryProjection({...input,trial:[100001,0,0]},admission).status,'unsupported');
 assert.throws(()=>api.nativeArthurPreparedPrimaryProjection({...input,trial:[0,.5,0]},admission),RangeError);
});
