import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const bundle=await build({stdin:{contents:"export * from './src/native-flash-frozen-world';export{NATIVE_WORLD_REGION_GRID_SNAPSHOTS}from'./src/native-world-region-grid-profile';export{nativeArthurFiveMapCorePointResult}from'./src/native-arthur-five-map-core';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admitted={selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true};
test('Flash world profile checks full captured category9 domains for both explicit alternatives',()=>{
 const p=JSON.parse(readFileSync('public'+api.NATIVE_WORLD_REGION_GRID_SOURCE.url));assert.equal(createHash('sha256').update(readFileSync('public'+api.NATIVE_WORLD_REGION_GRID_SOURCE.url)).digest('hex'),api.NATIVE_WORLD_REGION_GRID_SOURCE.sha256);
 for(const s of api.NATIVE_WORLD_REGION_GRID_SNAPSHOTS){assert.equal(s.capturedCells.length,169);assert.ok(s.capturedCells.every(c=>c.category9Count===0));}
 for(let x=0;x<13;x++)for(let z=0;z<13;z++){
  const point=[-61458+x*10000+5000,777,-61458+z*10000+5000],r=api.nativeFlashFrozenWorldValidationPrepared(point,admitted);
  assert.equal(r.status,'resolved');assert.equal(r.accepted,true);assert.equal(r.queries.length,2);assert.equal(r.discoveredProviderCount,0);
  assert.equal(r.actualTlsSelectionObserved,false);assert.equal(r.actorPositionCommitted,false);assert.equal(r.sourceProfileOnly,true);
  for(const query of r.queries)assert.ok(query.cells.includes(z*13+x));
 }
 assert.match(p.finding,/not inferred from service prefix pointers/);
});
test('source wall/boundary cases distinguish empty world providers from navigation rejection',()=>{
 const search=JSON.parse(readFileSync('public/reference/native-combat/flash-optimized-search.json'));
 const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
 for(const f of search.emulation.fixtures){
  assert.equal(api.nativeFlashFrozenWorldValidationPrepared(f.requested,admitted).accepted,true);
  assert.equal(api.nativeArthurFiveMapCorePointResult({positionRaw:f.requested},geometry).accepted,false);
 }
});
test('new registration, uncaptured cells, missing alternative or an unadmitted frame cannot become an empty world',()=>{
 for(const key of Object.keys(admitted))assert.throws(()=>api.nativeFlashFrozenWorldValidationPrepared([0,0,0],{...admitted,[key]:false}),RangeError);
 const changed=structuredClone(api.NATIVE_WORLD_REGION_GRID_SNAPSHOTS),cell=changed[0].capturedCells.find(c=>c.cellIndex===84);cell.category9Count=1;
 const point=[-61458+6*10000+5000,0,-61458+6*10000+5000];assert.equal(api.nativeFlashFrozenWorldValidationPrepared(point,admitted,changed).status,'unsupported');
 const missing=structuredClone(api.NATIVE_WORLD_REGION_GRID_SNAPSHOTS);missing[1].capturedCells=missing[1].capturedCells.filter(c=>c.cellIndex!==84);assert.equal(api.nativeFlashFrozenWorldValidationPrepared(point,admitted,missing).status,'unsupported');
 const frames=structuredClone(api.NATIVE_WORLD_REGION_GRID_SNAPSHOTS);frames[0].candidateFrame=1;assert.equal(api.nativeFlashFrozenWorldValidationPrepared(point,admitted,frames).status,'unsupported');
 assert.throws(()=>api.nativeFlashFrozenWorldValidationPrepared([0,0,0],admitted,changed.slice(1)),RangeError);
 for(const value of [NaN,.5,100001])assert.throws(()=>api.nativeFlashFrozenWorldValidationPrepared([value,0,0],admitted),RangeError);
});
