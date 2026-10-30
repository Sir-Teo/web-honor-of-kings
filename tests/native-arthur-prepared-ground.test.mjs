import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-prepared-ground.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-prepared-ground.json'),proof=JSON.parse(bytes);
const admission={selectedFrozenPrimaryMap:true,frozenFullGridAndGeometryResolved:true,primaryMapEnabledAndMaskOverride:true,identityPrimaryFrameTransform:true,sameInitializedFrame0:true,entityMasksResolved:true,noInterveningMapMutation:true,currentHeightReceiverWorldYResolved:true};
test('matches whole prepared point-predicate/default selector and enabled ground callback fixtures',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_PREPARED_GROUND_SOURCE.sha256);assert.equal(proof.emulation.targetInvocations,0);
 assert.deepEqual([proof.currentNavSelection.entity1e0,proof.currentNavSelection.entity1e4,proof.currentNavSelection.entity1e8],[129,0,0]);assert.equal(proof.currentNavSelection.selectedRoute,'default10');
 for(const f of proof.emulation.fixtures){
  const accept=api.nativePreparedPrimaryNavPointAcceptance(f,admission);assert.equal(accept.status,'accepted');assert.equal(accept.accepted,f.predicateAccepted);assert.equal(accept.nodeIndex,f.nodeIndex);assert.deepEqual(accept.positionRaw,f.positionRaw);assert.equal(accept.projectionPerformed,false);
  const ground=api.nativePreparedPrimaryGround(f,admission);assert.equal(ground.status,'resolved');assert.equal(ground.callbackAccepted,f.callbackAccepted);assert.equal(ground.nodeIndex,f.nodeIndex);assert.equal(ground.outputHeightRaw,f.outputHeightRaw);assert.equal(ground.outputMetadataByte,f.outputMetadataByte);assert.deepEqual(ground.candidateUnchanged,f.candidateUnchanged);assert.equal(ground.actorPositionCommitted,false);
  assert.deepEqual(f.predicateCalls,[{entry:'35b3570',masks:[129,0,0,0]}]);
 }
});
test('exact original barycentric arithmetic matches actual Y0/50 triangles, signed and degenerate fixtures',()=>{
 for(const f of proof.emulation.barycentricFixtures)assert.equal(api.nativeGroundBarycentricHeightRaw(f.triangle,f.point),f.nativeHeightRaw,JSON.stringify(f));
 const heights=new Set(proof.emulation.barycentricFixtures.map(f=>f.nativeHeightRaw));assert(heights.has(50));assert([...heights].some(v=>v>0&&v<50));assert([...heights].some(v=>v<0));
 assert.equal(proof.nonflatMaskFinding.rows.length,12);assert(proof.nonflatMaskFinding.rows.every(r=>(r.flags&129)===0));
});
test('requires prepared admissions and keeps null-primary, nonwalkable Y50, masks and height alternatives unsupported',()=>{
 const f=proof.emulation.fixtures[0];for(const key of Object.keys(admission))assert.throws(()=>api.nativePreparedPrimaryGround(f,{...admission,[key]:false}),RangeError);
 for(const altered of [{frame:1},{includeMask:161},{excludedFrameMask:1},{secondaryMask:1},{excludeNodeMask:1},{positionRaw:[1000000,0,1000000]},{worldHeightY:50}])assert.equal(api.nativePreparedPrimaryGround({...f,...altered},admission).status,'unsupported');
 const nonflat=proof.emulation.barycentricFixtures.find(q=>q.triangle.some(v=>v[1]!==0));assert.equal(api.nativePreparedPrimaryNavPointAcceptance({...f,positionRaw:nonflat.point},admission).status,'unsupported');
 assert.throws(()=>api.nativeGroundBarycentricHeightRaw([[0,0,0],[1,.5,0],[0,0,1]],[0,0,0]),RangeError);
});
