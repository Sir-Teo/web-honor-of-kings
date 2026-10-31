import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/flash-joint-teleport.json'));
const bundle=await build({stdin:{contents:[
 "export{nativeFlashInitialTargetPrepared}from'./src/native-flash-initial-target';",
 "export{nativeFlashInitialRecoveryPrepared}from'./src/native-flash-initial-recovery';",
 "export{nativeDirectionDisplacementRaw}from'./src/native-movement';",
 "export{nativeFlashOuterOptimizedPrepared}from'./src/native-flash-outer-optimized';",
 "export{nativeFlashFallbackNavigationPrepared}from'./src/native-flash-fallback-navigation';",
 "export{nativeFlashPostprocessPrepared}from'./src/native-flash-postprocessor';",
 "export{nativeFlashFrozenWorldValidationPrepared}from'./src/native-flash-frozen-world';",
 "export{nativeArthurFiveMapCorePointResult}from'./src/native-arthur-five-map-core';"
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true};
const initialAdmission={actualLiteralType2SameInitializedFrame:true,exactUnchangedFlashPrefixAndFreshC5True1acFalse:true,sourceInitialSpeed1000000AndNoCurveOrDurationOverrides:true,actorAndMoveEventCallbacksNonmutating:true,selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true,frozenTrigAndEmptyExcludedFrames:true};
const outerAdmission={originalOptimizedWrapperAndLiteralTrueOptimization:true,originalRadiusZeroAndInitialized4000Ratio2000Cap:true,actualPhysicalB0B4AndCurrentTransformResolved:true,sameInitializedFrame0AndNonmutatingCallbacks:true,frozenTrigAndEmptyExcludedFrames:true};
const fallbackAdmission={originalFallbackWrapperWithOriginalDisplacement:true,actualFiveMapCoreAndChosenPrimaryGeometry:true,sameInitializedFrame0AndMasks129ZeroZero:true,entityF4TrueE4E7ZeroFAOne:true,actualDefaultMoveDirectionStateNull:true,currentMatchesPhysicalGetterAndParentNull:true,actualHeightTermsAndNonmutatingCallbacks:true};
const vec=p=>({x:p[0],y:p[1],z:p[2]}),arr=p=>[p.x,p.y,p.z];
const committed=f=>f.events.find(e=>e.kind==='physical-virtual138').point;
test('joint native oracle retains complete worker, definitions-only reuse and source receipts',()=>{
 for(const r of [proof.generator,proof.nativeSource,...proof.dependencies,...proof.harnessDefinitions])if(!isAbsolute(r.path)||optionalReferenceInputAvailable(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.reusedInitializerDefinitions.oldPublishingCodeExecuted,false);
 assert.equal(proof.emulation.wholeOriginalTeleportWorker,true);assert.equal(proof.emulation.wholeOriginalInitializer,true);
 for(const key of ['geometryOrDestinationOutputStubs','groundOutputStubs','metadataQueryOutputStubs','targetInvocations'])assert.equal(proof.emulation[key],0);
 assert.equal(proof.emulation.physicalPositionResultSupplied,false);assert.equal(proof.emulation.actualRegistryMapCount,5);
});
test('JS prefix, recovered direction, outer and metadata composition matches whole native physical call',()=>{
 assert.equal(proof.fixtures.length,9);
 for(const f of proof.fixtures){
  const input=f.initialized;
  const prefix=api.nativeFlashInitialTargetPrepared({current:vec(input.current),skillDirection:vec(input.direction),physicalForward:vec(input.direction)},{literalFlashType2WithNoDynamicOverrides:true,liveSelfInitializedCommonPhysicalFrame:true,physicalF4EnabledAndNoOtherAbortConditions:true});assert.ok(prefix);
  const initial=api.nativeFlashInitialRecoveryPrepared({current:input.current,initialDirection58:arr(prefix.retainedDirection58),initialDistance38:prefix.distance38,initialDestination94:arr(prefix.requestedDestination94)},geometry,initialAdmission);
  assert.equal(initial.status,'resolved');assert.deepEqual(initial.destination94,input.destination);assert.deepEqual(initial.direction58,input.retainedDirection);assert.equal(initial.distance38,input.distance);assert.equal(initial.C5,Boolean(input.C5));
  const displacement=arr(api.nativeDirectionDisplacementRaw(vec(initial.direction58),initial.distance38));
  const workerOuter=f.events.find(e=>e.kind==='original-route'&&e.rva==='0x2388cfc');assert.deepEqual(displacement,workerOuter.displacement);
  const outer=api.nativeFlashOuterOptimizedPrepared({current:input.current,displacement,physicalB0:f.physicalB0,physicalB4:f.physicalB4,metadataSeed:0,ownerE0Seed:f.ownerE0BeforeWorker},({current,displacement})=>api.nativeFlashFallbackNavigationPrepared({current,displacement,physicalB0:f.physicalB0,physicalB4:f.physicalB4,entityHeightTerm80:0},fallbackAdmission),geometry,outerAdmission);assert.equal(outer.status,'resolved');
  const forbidden=()=>assert.fail('Frozen world positive case must not request a projection');
  const result=api.nativeFlashPostprocessPrepared({current:input.current,destination:outer.positionRaw,metadata:outer.metadata},{validateWorld:p=>api.nativeFlashFrozenWorldValidationPrepared(p,{selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true}),metadata:p=>{
    const point=api.nativeArthurFiveMapCorePointResult({positionRaw:p},geometry);assert.equal(point.status,'resolved');
    // This admitted primary node metadata and the no-node frame are both0.
    return{status:'resolved',metadata:0};
   },primaryProjection:forbidden,secondaryProjection:forbidden,validateNavigation:forbidden},{actualWorldAndProjectionOutcomesResolved:true,actualNavigationAndMetadataOutcomesResolved:true,unchangedEntityCategory129AndSecondaryMask0:true,sharedInitializedFrame0:true,noInterveningProviderMutation:true});
  assert.equal(result.status,'resolved');assert.deepEqual(result.position,committed(f));assert.equal(outer.ownerE0,f.ownerE0Final);
  assert.deepEqual(f.sourceFlags,{teleport:1,keepY:0,IgnoreCollision:1,bIgnoreAreaLimit:0,bUseFlushMoveOptimization:1});
  assert.equal(f.completion1A4,1);assert.equal(f.completion1CB,1);assert.equal(f.motion1CA,1);
 }
});
test('every frozen world predicate uses both actual169-cell snapshots and original rectangle output',()=>{
 const source=JSON.parse(readFileSync('public/reference/native-combat/world-region-grid-counts.json'));
 assert.deepEqual(proof.frozenWorldProfiles,source.profiles);
 for(const f of proof.fixtures)for(const call of f.events.filter(e=>e.kind==='frozen-world-validator')){
  const world=api.nativeFlashFrozenWorldValidationPrepared(call.point,{selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true});assert.equal(world.status,'resolved');assert.equal(world.accepted,true);assert.equal(call.actualTlsSelectionObserved,false);
  assert.equal(call.queries.length,2);
  for(const q of call.queries){const actual=world.queries.find(v=>v.fallbackIndex===q.fallbackIndex);const r=actual.rectangle;assert.deepEqual(q.nativeRectangle,[r.startX,r.startZ,r.countX,r.countZ]);assert.deepEqual(q.cells,actual.cells);assert.equal(q.discoveredProviderCount,0);}
 }
});
test('wall renormalization and valid owner generation precede actual ground and physical publication',()=>{
 const wall=proof.fixtures.find(f=>f.initialized.current[0]===-13164&&f.initialized.direction[2]===0);
 assert.deepEqual(wall.initialized.destination,[-9175,0,-320]);assert.deepEqual(committed(wall),[-9176,30,-320]);
 for(const f of proof.fixtures.filter(f=>f.initialized.C5===1)){
  assert.equal(f.entityHandleGenerationValid,true);const entry=f.events.find(e=>e.kind==='actual-ground-entry');assert.equal(entry.ownerActualGeneration,entry.ownerExpectedGeneration);
  const out=f.events.find(e=>e.kind==='actual-ground-output');assert.equal(out.accepted,true);assert.equal(out.height,0);assert.equal(committed(f)[1],30);
  const order=f.events.map(e=>e.kind==='original-route'?e.rva:e.kind);
  assert.ok(order.indexOf('0x2388cfc')<order.indexOf('actual-ground-output'));assert.ok(order.indexOf('actual-ground-output')<order.indexOf('0x41017d0'));assert.ok(order.indexOf('0x23854ec')<order.indexOf('physical-virtual138'));
 }
});
test('C5false keeps original displacement fallback and still reaches physical call and completion',()=>{
 const far=proof.fixtures.filter(f=>f.initialized.C5===0);assert.equal(far.length,2);
 for(const f of far){assert.deepEqual(committed(f),[-90000,37,-90000]);assert.equal(f.runtimeC5,0);assert.equal(f.ownerE0BeforeWorker,199);assert.equal(f.ownerE0Final,1);assert.equal(f.completion1A4,1);assert.equal(f.completion1CB,1);
  const outer=f.events.find(e=>e.rva==='0x2388cfc');assert.ok(outer.displacement.some(v=>v!==0));
  for(const rva of ['0x2383444','0x23834ec','0x2384060']){const calls=f.events.filter(e=>e.rva===rva);assert.ok(calls.length);for(const call of calls)assert.deepEqual(call.displacement,outer.displacement);}
 }
});
