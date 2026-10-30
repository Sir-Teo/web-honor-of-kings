import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-single-map-point.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-single-map-point.json'),proof=JSON.parse(bytes);
const admission={selectedPreparedRegistryExactlyOneKey0:true,fullFrozenGridAndGeometryResolved:true,primaryEnabledAndMaterialOverride:true,identityPrimaryFrame0:true,selectedDefault10NavReceiver:true,entityMasks129_0_0Resolved:true,noInterveningMapMutation:true};
test('single-map point result matches whole original35b3570 and237f228 true/false fixtures',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_SINGLE_MAP_POINT_SOURCE.sha256);assert.equal(proof.policy.numMaps,1);assert.equal(proof.emulation.predicateOutputStubs,0);
 for(const f of proof.emulation.fixtures){const r=api.nativeArthurPreparedSingleMapPointResult(f,admission);assert.equal(r.status,'resolved');assert.equal(r.accepted,f.accepted,JSON.stringify(f));assert.equal(r.accepted,f.wrapperAccepted);if(r.accepted)assert.equal(r.nodeIndex,f.nodeIndex);assert.deepEqual(r.positionRaw,f.unchanged);assert.equal(r.registryMapCount,1);assert.equal(r.projectionPerformed,false);}
 assert(proof.emulation.fixtures.some(f=>f.accepted));assert(proof.emulation.fixtures.some(f=>!f.accepted));
});
test('requires explicitly selected one-map policy and signed coordinates',()=>{
 const input={positionRaw:[-16119,0,-15768]};for(const key of Object.keys(admission))assert.throws(()=>api.nativeArthurPreparedSingleMapPointResult(input,{...admission,[key]:false}),RangeError);
 assert.throws(()=>api.nativeArthurPreparedSingleMapPointResult({positionRaw:[0,.5,0]},admission),RangeError);
});
