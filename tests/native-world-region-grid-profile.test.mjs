import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-world-region-grid-profile.ts','src/native-world-region-query.ts'],bundle:true,write:false,format:'esm',platform:'node',outdir:'out'});
const modules=await Promise.all(b.outputFiles.map(f=>import(`data:text/javascript;base64,${Buffer.from(f.text).toString('base64')}`)));
const profile=modules.find(m=>m.NATIVE_WORLD_REGION_GRID_SOURCE),api=modules.find(m=>m.nativeWorldEmptyValidationFromRegionSnapshot);
const bytes=await readFile('public/reference/native-combat/world-region-grid-counts.json'),proof=JSON.parse(bytes);
const admission={callerAdmitsSnapshotForPreparedQuery:true,actualFrameMappingResolved:true,regionRegistrationStableDuringQuery:true};
test('full source-defined grids match guarded count receipts and admit each exact frame0 cell-center query',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),profile.NATIVE_WORLD_REGION_GRID_SOURCE.sha256);
 assert.deepEqual(profile.NATIVE_WORLD_REGION_GRID_SNAPSHOTS,proof.profiles);
 for(const snapshot of profile.NATIVE_WORLD_REGION_GRID_SNAPSHOTS){
  const[size,ox,oz,width,height]=snapshot.gridParameters;assert.equal(snapshot.capturedCells.length,width*height);
  assert.equal(width*height,169);assert.equal(snapshot.capturedCells.filter(c=>c.category9Count!==0).length,0);
  for(let z=0;z<height;z++)for(let x=0;x<width;x++){
   const q=api.nativeWorldEmptyValidationFromRegionSnapshot({snapshot,x:ox+x*size+5000,z:oz+z*size+5000,frame:0},admission);assert.equal(q.status,'empty');assert.deepEqual(q.cells,[z*width+x]);assert.equal(q.worldProviderConjunction,true);assert.equal(q.actorPositionCommitted,false);
  }
 }
 assert.equal(proof.targetInvocations,0);assert.equal(proof.groundMetadataReceiver.validHolder,true);assert.equal(proof.groundMetadataReceiver.validNavigationReceiver,true);
 assert.equal(proof.groundMetadataReceiver.entity1e0,129);assert.equal(proof.groundMetadataReceiver.entity1e8,0);
});
test('full captured counts still do not admit another frame, changed registry or a newly nonempty cell',()=>{
 const snapshot=profile.NATIVE_WORLD_REGION_GRID_SNAPSHOTS[0],input={snapshot,x:-16119,z:-15768,frame:0};
 assert.equal(api.nativeWorldEmptyValidationFromRegionSnapshot({...input,frame:1},admission).status,'unresolved');
 assert.throws(()=>api.nativeWorldEmptyValidationFromRegionSnapshot(input,{...admission,regionRegistrationStableDuringQuery:false}),RangeError);
 const changed={...snapshot,capturedCells:snapshot.capturedCells.map(c=>c.cellIndex===56?{...c,category9Count:1}:c)};
 assert.equal(api.nativeWorldEmptyValidationFromRegionSnapshot({...input,snapshot:changed},admission).status,'unresolved');
});
