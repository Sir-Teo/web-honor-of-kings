import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-five-map-ground.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-five-map-ground.json'),proof=JSON.parse(bytes),admission={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true};
test('actual five-map ground true/false matches whole original callback with sentinel local outputs',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_FIVE_MAP_GROUND_SOURCE.sha256);assert.equal(proof.emulation.registryMapCount,5);assert.equal(proof.emulation.groundOutputStubs,0);
 for(const f of proof.emulation.fixtures){const r=api.nativeArthurFiveMapCoreGroundResult(f,admission);assert.equal(r.status,'resolved');assert.equal(r.callbackAccepted,f.callbackAccepted);assert.deepEqual(f.pointUnchanged,f.positionRaw);if(r.callbackAccepted){assert.equal(r.usableOutputs,true);assert.equal(r.outputHeightRaw,f.localHeightAfter);assert.equal(r.outputMetadataByte,f.localMetadataAfter);}else{assert.equal(r.usableOutputs,false);assert.equal(r.localHeightBeforeDiscardRaw,f.localHeightAfter);assert.equal(f.localMetadataAfter,f.seedLocalMetadata);assert.equal('outputHeightRaw'in r,false);assert.equal('outputMetadataByte'in r,false);}}
 assert(proof.emulation.fixtures.some(f=>!f.callbackAccepted&&f.positionRaw[1]!==0));
});
test('does not admit changed receivers, masks or far other-map points',()=>{
 const p={positionRaw:[-16119,0,-15768]};for(const k of Object.keys(admission))assert.throws(()=>api.nativeArthurFiveMapCoreGroundResult(p,{...admission,[k]:false}),RangeError);
 assert.equal(api.nativeArthurFiveMapCoreGroundResult({positionRaw:[140442,0,140692]},admission).status,'unsupported');
});
