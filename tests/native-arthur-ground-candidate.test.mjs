import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-ground-candidate.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-ground-candidate.json'),proof=JSON.parse(bytes);
const admit={currentFrame0Key0MapAndGeometryJoinResolved:true,currentCell340CandidateOrderResolved:true,currentMapEnabledAndMaskOverrideResolved:true,currentCachedWorldPositionAndHeightReceiverResolved:true,noInterveningMeshOrCallbackMutation:true};
test('matches whole original ARM ground callback, including barycentric and actual cached-world height receiver',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_GROUND_CANDIDATE_SOURCE.sha256);assert.equal(proof.emulation.targetInvocations,0);
 assert.equal(proof.currentGround.primary.arrayJoins.vertices.matchesRetainedFlatNavigation,true);assert.equal(proof.currentGround.primary.arrayJoins.nodes.matchesRetainedFlatNavigation,true);
 assert.deepEqual(proof.currentGround.primary.meshTransformWorldPosition,[0,0,0]);assert.equal(proof.currentGround.primary.meshTransformDirtyBB,0);
 for(const f of proof.emulation.fixtures){
  const q=api.nativeArthurGroundFromCapturedPrimaryCell({candidate:f.candidate,frame:f.frame,initialized:!!f.initialized,includeMask:f.includeMask,secondaryMask:f.secondaryMask},admit);
  assert.equal(q.status,'resolved');assert.equal(q.callbackAccepted,f.nativeCallbackAccepted);assert.equal(q.selectedNode,f.selectedNode);assert.equal(q.outputHeight,f.nativeOutputHeight);assert.equal(q.outputMetadataByte,f.nativeOutputMetadataByte);assert.deepEqual(q.candidateUnchanged,f.candidate);assert.equal(q.actorPositionCommitted,false);assert.equal(q.navigationSolvedByHelper,false);
  assert.equal(f.inputCandidateUnchanged,true);assert(f.observedCalls.some(c=>c.rva==='0x2388848'));assert(f.observedCalls.some(c=>c.rva==='0x389b35c'&&c.barycentricHeightInput===0));assert(f.observedCalls.some(c=>c.rva==='0x389aa94'));
 }
});
test('does not equate grounded height output with candidate XYZ mutation or admit other cells, masks or frames',()=>{
 const input={candidate:[-16119,37,-15768],frame:0,initialized:true,includeMask:129,secondaryMask:0};const q=api.nativeArthurGroundFromCapturedPrimaryCell(input,admit);assert.equal(q.outputHeight,0);assert.equal(q.candidateUnchanged[1],37);
 for(const altered of [{frame:1},{initialized:false},{includeMask:1},{secondaryMask:1},{candidate:[0,0,0]}])assert.equal(api.nativeArthurGroundFromCapturedPrimaryCell({...input,...altered},admit).status,'unsupported');
 for(const key of Object.keys(admit))assert.throws(()=>api.nativeArthurGroundFromCapturedPrimaryCell(input,{...admit,[key]:false}),RangeError);
 assert.throws(()=>api.nativeArthurGroundFromCapturedPrimaryCell({...input,candidate:[.5,0,0]},admit),RangeError);
});
