import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-poststep-navigation.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-poststep-navigation.json'),proof=JSON.parse(bytes),admission={actualC5FalseNavigationSelected:true,actualDefaultMoveDirectionStateNull:true,entityNavigationF4True:true,actualFiveMapCoreAdmissionResolved:true,currentMatchesIndexedPhysicalGetter:true,initializedCommonFrame0:true,currentTransformParentNull:true,actualHeightTermsResolved:true,selectedTemplateF8Zero:true,chosenPrimaryGridAndGeometryResolved:true,noInterveningStateOrHeightMutation:true};
test('whole poststep wrapper/orchestrator matches actual native point/segment/wall/height outputs',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_POSTSTEP_NAVIGATION_SOURCE.sha256);assert.equal(proof.emulation.navigationOutputStubs,0);
 let supported=0,unsupported=0;
 for(const f of proof.emulation.fixtures){const r=api.nativeArthurPoststepNavigation(f,admission);assert.equal(f.allWallStatesNull,true);if(r.status==='unsupported'){unsupported++;assert.equal(r.reason,'post-ring-edge-rounding-recovery');continue;}supported++;assert.deepEqual(r.adjustedDelta,f.adjustedDelta,JSON.stringify(f));assert.deepEqual(r.positionRaw,f.endpoint);assert.equal(r.outputStatus,f.outputStatus);assert.equal(r.outputCollision,f.outputCollision);assert.equal(r.ownerE0After,f.ownerE0After);assert.equal(r.wallHandlerEntered,f.wallHandlerEntered);assert.equal(r.moveDirectionStateCreated,false);assert.equal(r.actorPositionCommitted,false);}
 assert.equal(supported,proof.emulation.fixtures.length);assert.equal(unsupported,0);
});
test('retains explicit null-state, parent/height/caller gates and unsupported step domains',()=>{
 const input={current:[-16813,0,-17192],requestedDelta:[990,0,0],transformRawBaseB0:0,transformOffsetB4:0,entityHeightTerm80:0};for(const k of Object.keys(admission))assert.throws(()=>api.nativeArthurPoststepNavigation(input,{...admission,[k]:false}),RangeError);
 for(const requestedDelta of[[6001,0,0],[0,1,0]])assert.equal(api.nativeArthurPoststepNavigation({...input,requestedDelta},admission).status,'unsupported');
 const zero=api.nativeArthurPoststepNavigation({...input,requestedDelta:[0,0,0],transformRawBaseB0:23,transformOffsetB4:7},admission);assert.deepEqual(zero.adjustedDelta,[0,30,0]);assert.equal(zero.ownerE0After,true);assert.equal(zero.outputStatus,23);
});
