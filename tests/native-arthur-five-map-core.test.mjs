import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-arthur-five-map-core'; export {nativeArthurOptimizedDestinationSearch} from './src/native-arthur-optimized-search';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-five-map-core.json'),proof=JSON.parse(bytes);
const admission={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
const searchAdmission={selectedForceProjectionFailed:true,selectedFlushOptimization16a:true,radius2200NoFieldReferences:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true};
test('actual guarded five-map point/predicate and geometry match complete native executions',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_FIVE_MAP_CORE_SOURCE.sha256);assert.equal(proof.emulation.registryMapCount,5);assert.equal(proof.emulation.providerOutputStubs,0);
 for(const f of proof.emulation.points){const r=api.nativeArthurFiveMapCorePointResult(f,admission);assert.equal(r.status,'resolved');assert.equal(r.accepted,f.accepted);assert.equal(r.accepted,f.wrapperAccepted);assert.equal(r.registryMapCount,5);assert.equal(f.queriedOnlyPrimary,true);}
 for(const f of proof.emulation.projections){const r=api.nativeArthurFiveMapCoreProjection(f,admission);assert.equal(r.status,'resolved');assert.equal(r.success,f.success);assert.deepEqual(r.positionRaw,f.positionRaw);assert.deepEqual(r.cells,f.cells);assert.equal(r.registryMapCount,5);assert.equal(r.primaryReductionProved,true);}
});
test('composed five-map provider matches complete native search point/probe order',()=>{
 for(const f of proof.emulation.searches){let n=0;const r=api.nativeArthurOptimizedDestinationSearch(f,p=>{const expected=f.calls[n++];assert.deepEqual(p.trial,expected.trial);assert.deepEqual(p.center,expected.center);const v=api.nativeArthurFiveMapCoreProjection(p,admission);assert.equal(v.success,expected.providerSuccess);assert.deepEqual(v.positionRaw,expected.providerResult);return v;},searchAdmission);assert.equal(r.success,f.success);assert.deepEqual(r.positionRaw,f.result);assert.equal(n,f.calls.length);}
});
test('current receiver/transform/mask guards and bounded domain are mandatory',()=>{
 const p={positionRaw:[-16119,0,-15768]};for(const key of Object.keys(admission))assert.throws(()=>api.nativeArthurFiveMapCorePointResult(p,{...admission,[key]:false}),RangeError);
 assert.equal(api.nativeArthurFiveMapCorePointResult({positionRaw:[140442,0,140692]},admission).status,'unsupported');assert.equal(api.nativeArthurFiveMapCoreProjection({trial:[-150000,0,-150000],center:p.positionRaw},admission).status,'unsupported');
});
