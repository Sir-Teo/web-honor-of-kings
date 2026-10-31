import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-combat/flash-optimized-search.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({stdin:{contents:"export * from './src/native-flash-optimized-search';export * from './src/native-arthur-five-map-core';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admission={selectedOptimizedWrapperPointRejected:true,selectedFlushOptimization16a:true,zeroRadiusAndInitialized4000Ratio2000Cap:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true};
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
test('Flash radius defaults bind table91 setter rows and original source consumers',()=>{
 for(const r of [p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 assert.deepEqual(p.globalTable.rows.map(r=>[r.id,r.value,r.byteOffset]),[[1407,4000,10920],[1408,2000,10928]]);
 for(const r of p.globalTable.rows){const b=Buffer.from(r.rawHex,'hex');assert.equal(sha(b),r.sha256);assert.equal(b.readUInt32LE(0),r.id);assert.equal(b.readInt32LE(4),r.value);}
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(Buffer.from(p.scalarOwner.classNameBytesHex,'hex').toString().replace(/\0$/,''),'PhysicsStaticMembers');assert.equal(p.scalarOwner.runtimeObserved,false);
 assert.equal(p.pointerFixups['0x49fd010'],'0x3dcb2b0');assert.equal(p.pointerFixups['0x4bb7500'],'0x3dcb1fc');
 const init=p.code.find(c=>c.rva==='0x2baa6bc').instructions;assert.ok(init.includes('2baa760: str w8, [x20, #0x18]'));assert.ok(init.includes('2baa790: str w10, [x20, #0x1c]'));
 assert.equal(p.pointerFixups['0x4a54b48'],'0x237f980');assert.equal(p.pointerFixups['0x4b3bd90'],'0x3714104');
 assert.equal(p.emulation.providerOutputStubs,0);assert.equal(p.emulation.actualRegistryMapCount,5);
});
test('Flash source-derived1600 search matches original controller and actual five-map geometry for wall and boundary candidates',()=>{
 assert.equal(p.emulation.fixtures.length,5);
 for(const f of p.emulation.fixtures){
  assert.equal(api.nativeArthurFiveMapCorePointResult({positionRaw:f.current},geometry).accepted,true);
  assert.equal(api.nativeArthurFiveMapCorePointResult({positionRaw:f.requested},geometry).accepted,false);
  let index=0;
  const r=api.nativeFlashOptimizedDestinationSearchPrepared(f,probe=>{
   const native=f.calls[index++];assert.ok(native);assert.equal(probe.index,native.index);
   assert.deepEqual(probe.trial,native.trial);assert.deepEqual(probe.center,native.center);
   assert.equal(probe.radiusRaw,probe.index>=9&&probe.index<=35?3200:1600);
   assert.deepEqual([probe.includeMask,probe.excludedFrameMask,probe.secondaryMask],native.masks);assert.equal(probe.flags,native.flags);
   const projected=api.nativeArthurFiveMapCoreProjection(probe,geometry);
   assert.equal(projected.status,'resolved');assert.equal(projected.success,native.providerSuccess);assert.deepEqual(projected.positionRaw,native.providerResult);
   return projected;
  },admission);
  assert.equal(r.status,'resolved');assert.equal(r.baseRadiusRaw,1600);assert.equal(index,f.calls.length);assert.equal(r.success,f.success);assert.deepEqual(r.positionRaw,f.result);
  assert.equal(r.groundHeightResolved,false);assert.equal(r.actorPositionCommitted,false);
 }
 assert.deepEqual(p.emulation.fixtures.map(f=>[f.result,f.calls.length]),[[[-9175,0,-320],9],[[-9405,0,-134],9],[[54150,0,0],37],[[-54100,0,0],37],[[-9175,0,-320],9]]);
});
test('Flash optimized search refuses unresolved config/provider inputs without an identity navigation fallback',()=>{
 const f=p.emulation.fixtures[0];
 for(const key of Object.keys(admission))assert.throws(()=>api.nativeFlashOptimizedDestinationSearchPrepared(f,()=>{throw Error('must not query');},{...admission,[key]:false}),RangeError);
 const r=api.nativeFlashOptimizedDestinationSearchPrepared(f,()=>({status:'unsupported',reason:'no-current-map-provider'}),admission);
 assert.equal(r.status,'unsupported');assert.equal(r.geometryResolved,false);assert.equal(r.reason,'no-current-map-provider');
 assert.throws(()=>api.nativeFlashOptimizedDestinationSearchPrepared({current:[0,0,0],requested:[100001,0,0]},()=>({status:'unsupported',reason:'unused'}),admission),RangeError);
});
test('original default-radius leaf covers zero, diagonal rounding and the4999/5000/5001 cap boundary',()=>{
 const leaf=p.emulation.radiusLeaf;
 assert.equal(leaf.completeOriginal237f980,true);assert.equal(leaf.originalSingletonGetterNonzero,true);
 assert.equal(leaf.originalHandleGetter,true);assert.equal(leaf.originalIntegerSqrt,true);assert.equal(leaf.calleeStubs,0);
 assert.deepEqual(leaf.providerScalars,[4000,2000]);assert.equal(leaf.fixtures.length,14);
 for(const f of leaf.fixtures){
  const r=api.nativeFlashOptimizedDestinationSearchPrepared(f,()=>({status:'resolved',positionRaw:f.current,success:false}),admission);
  assert.equal(r.status,'resolved');assert.equal(r.success,false);assert.equal(r.baseRadiusRaw,f.radiusRaw);
  for(const probe of r.probes)assert.equal(probe.radiusRaw,probe.index>=9&&probe.index<=35?f.radiusRaw*2:f.radiusRaw);
 }
 const cardinal=distance=>leaf.fixtures.find(f=>f.requested[0]-f.current[0]===distance&&f.requested[2]===f.current[2]);
 assert.equal(cardinal(0).radiusRaw,0);assert.equal(cardinal(1).radiusRaw,0);assert.equal(cardinal(2).radiusRaw,0);assert.equal(cardinal(3).radiusRaw,1);
 assert.equal(cardinal(3999).radiusRaw,1599);assert.equal(cardinal(4000).radiusRaw,1600);
 assert.equal(cardinal(4999).radiusRaw,1999);assert.equal(cardinal(5000).radiusRaw,2000);assert.equal(cardinal(5001).radiusRaw,2000);
 const diagonal=leaf.fixtures.find(f=>f.requested[0]-f.current[0]===2828);
 assert.equal(diagonal.nativeIntegerXZDistance,3999);assert.equal(diagonal.radiusRaw,1599);
 assert.equal(cardinal(-3999).radiusRaw,1599);
});
