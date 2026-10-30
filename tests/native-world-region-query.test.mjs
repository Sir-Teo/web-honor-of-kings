import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const built=await build({entryPoints:['src/native-world-region-query.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/world-region-empty-query.json'),proof=JSON.parse(bytes);
const admit={callerAdmitsSnapshotForPreparedQuery:true,actualFrameMappingResolved:true,regionRegistrationStableDuringQuery:true};
test('matches complete original ARM rectangle arithmetic at captured, boundary and wrapped coordinates',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_WORLD_EMPTY_QUERY_SOURCE.sha256);
 for(const f of proof.emulation.fixtures){const q=api.nativeWorldRegionRectangle(f.parameters,f.x,f.z,f.radius);assert.deepEqual([q.startX,q.startZ,q.countX,q.countZ],f.nativeRectangle);}
 assert.equal(proof.emulation.targetInvocations,0);
});
test('admits exact discovered-empty cell56 for both explicit owners, without claiming a selected TLS world or commit',()=>{
 for(const snapshot of api.NATIVE_WORLD_EMPTY_QUERY_SNAPSHOTS){
  const profile=proof.profiles[snapshot.fallbackIndex];assert.equal(snapshot.regionOwner,profile.regionOwner);assert.deepEqual(snapshot.gridParameters,profile.gridParameters);assert.deepEqual(snapshot.capturedCells,profile.capturedCells.map(({cellIndex,category9Count})=>({cellIndex,category9Count})));
  const q=api.nativeWorldEmptyValidationFromRegionSnapshot({snapshot,x:-16119,z:-15768,frame:0},admit);assert.equal(q.status,'empty');assert.deepEqual(q.cells,[56]);assert.equal(q.worldProviderConjunction,true);assert.equal(q.actualTlsSelectionObserved,false);assert.equal(q.actorPositionCommitted,false);assert.equal(q.navigationSolvedByHelper,false);
 }
});
test('unknown cells, nonempty cells, other frames and unadmitted snapshots are never silently empty',()=>{
 const snapshot=api.NATIVE_WORLD_EMPTY_QUERY_SNAPSHOTS[0],input={snapshot,x:-16119,z:-15768,frame:0};
 assert.equal(api.nativeWorldEmptyValidationFromRegionSnapshot({...input,x:0,z:0},admit).status,'unresolved');
 assert.equal(api.nativeWorldEmptyValidationFromRegionSnapshot({...input,frame:1},admit).status,'unresolved');
 assert.equal(api.nativeWorldEmptyValidationFromRegionSnapshot({...input,snapshot:{...snapshot,capturedCells:[{cellIndex:56,category9Count:1}]}},admit).status,'unresolved');
 for(const key of Object.keys(admit))assert.throws(()=>api.nativeWorldEmptyValidationFromRegionSnapshot(input,{...admit,[key]:false}),RangeError);
 assert.throws(()=>api.nativeWorldRegionRectangle([0,-61458,-61458,13,13,12,12],0,0,1000),RangeError);
});
