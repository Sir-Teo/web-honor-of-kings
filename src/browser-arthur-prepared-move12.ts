import {BrowserArthurMove12} from './browser-arthur-move12';
import {nativePreparedPrimaryGround,type NativePreparedPrimaryNavAdmission} from './native-arthur-prepared-ground';
import {nativeWorldEmptyValidationFromRegionSnapshot} from './native-world-region-query';
import {NATIVE_WORLD_REGION_GRID_SNAPSHOTS} from './native-world-region-grid-profile';
import {nativeArthurMove12AcceptedDestinationFlags} from './native-arthur-move12-poststep-gate';
import {nativeArthurAcceptedPositionAndGround} from './native-arthur-indexed-position-store';
import {nativeArthurValidDestinationLeaveRequest} from './native-arthur-s1-leave-position';
import type {NativeArthurRawPosition as Point} from './native-arthur-s1-target-offset';
import {nativeArthurMove12InitialTargetPrepared,nativeArthurMove12AcceptedEnterStatePrepared} from './native-arthur-move12-enter';
import {nativeArthurMove12AcceptedEnterFlagsPrepared,nativeArthurMove12ZeroInitialDirectionPrepared} from './native-arthur-move12-enter-extensions';
import {nativeArthurMove12ZeroEnterLifecyclePrepared}from'./native-arthur-move12-zero-leave';
import type{NativeActionRate}from'./native-basic-attack-action-speed';
import{nativeArthurFiveMapCorePointResult,nativeArthurFiveMapCoreProjection}from'./native-arthur-five-map-core';
import{nativeArthurOptimizedDestinationSearch}from'./native-arthur-optimized-search';
import{nativeArthurOptimizedDestinationCaller}from'./native-arthur-optimized-destination-caller';
import{nativeArthurMove12InitialFiveMapSearchPrepared,nativeArthurMove12InitialRecoveryPrepared}from'./native-arthur-move12-initial-recovery';
import{nativeArthurFiveMapCoreGroundResult}from'./native-arthur-five-map-ground';
import{nativeArthurPositionGroundDispatch}from'./native-arthur-position-c5-dispatch';
import{nativeArthurPoststepNavigation}from'./native-arthur-poststep-navigation';
const navAdmission:NativePreparedPrimaryNavAdmission={selectedFrozenPrimaryMap:true,frozenFullGridAndGeometryResolved:true,primaryMapEnabledAndMaskOverride:true,identityPrimaryFrameTransform:true,sameInitializedFrame0:true,entityMasksResolved:true,noInterveningMapMutation:true};
const fiveMapAdmission={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true}as const;
const navInput=(p:Readonly<Point>)=>({positionRaw:[p.x,p.y,p.z] as [number,number,number],frame:0,includeMask:129,excludedFrameMask:0,secondaryMask:0,excludeNodeMask:0});
const world=(p:Readonly<Point>)=>nativeWorldEmptyValidationFromRegionSnapshot({snapshot:NATIVE_WORLD_REGION_GRID_SNAPSHOTS[0],x:p.x,z:p.z,frame:0},{callerAdmitsSnapshotForPreparedQuery:true,actualFrameMappingResolved:true,regionRegistrationStableDuringQuery:true});
const unsupported=(reason:string)=>({status:'unsupported' as const,reason});
/** Game-selected frozen source map/frame/masks, empty category9 registry,
 * unchanged type0 Move12, controller274=0, lockY=false, indexed common receiver,
 * no callback mutation or dimension/field overrides. These are reconstruction
 * inputs, not assertions about every live actor/map/controller. Unknown primary
 * or projection branches hold this cast instead of inventing identity results. */
export class BrowserArthurPreparedMove12{
 private readonly motion:BrowserArthurMove12;
 private transformBaseHeightRaw=0;
 constructor(rate:NativeActionRate={numerator:1n,denominator:1n}){this.motion=new BrowserArthurMove12(rate);}
 advance(rootMs:number,current:Point,target:Point|null){
  let nextHeight=this.transformBaseHeightRaw;
  let optimizedSearches=0,optimizedSuccesses=0,optimizedMisses=0;
  const store=(from:Readonly<Point>,candidate:Readonly<Point>,ignoreCollisionC5:boolean,heightSeed=this.transformBaseHeightRaw,materialSeed=0)=>{
   if(world(candidate).status!=='empty')return unsupported('world-provider-query-unresolved');
   const ground=ignoreCollisionC5?nativeArthurFiveMapCoreGroundResult({positionRaw:[candidate.x,candidate.y,candidate.z]},{...fiveMapAdmission,currentPrimaryHeightReceiverWorldY0Resolved:true}):undefined;
   if(ground?.status==='unsupported')return unsupported(ground.reason);
   // Actual current no-parent path seeds height from rawB0, and material from
   // initialized frame0. A false ground callback preserves those seeds and
   // still stores XYZ; it is not a blocked-movement result.
   const outputs=nativeArthurPositionGroundDispatch({ignoreCollisionC5,callerHeightSeedRaw:heightSeed,callerMaterialSeedByte:materialSeed,ground:ground?ground.callbackAccepted?{accepted:true,heightRaw:ground.outputHeightRaw,materialByte:ground.outputMetadataByte}:{accepted:false}:undefined},
    {actualAcceptedWorld40fe684AndC5Resolved:true,actualCallerOutputSeedsResolved:true,separateOutputsAndNoCallbackPositionMutation:true});
   const committed=nativeArthurAcceptedPositionAndGround({current:{...from},candidate:{...candidate},ownerLockY:false,entityMode:1,groundHeightRaw:outputs.heightRaw},{candidateResolvedAfterAllSourceConstraints:true,sourcePointValidatorAccepted:true,installedCommonReceiverAndOwnerSelectionResolved:true,initializedFrame0NoParentOrOverrides:true,separateGroundOutputsAndNoCallbackPositionMutation:true});
   nextHeight=committed.transformBaseHeightRaw;
   return{status:'resolved' as const,positionRaw:committed.positionRaw};
  };
  const result=this.motion.advance(rootMs,{currentPositionRaw:current,targetPositionRaw:target,
   resolveEnter:(from,to)=>{
    const zero=nativeArthurMove12ZeroInitialDirectionPrepared({sourceRaw:{...from},targetRaw:{...to}},{unchangedType0Dest1IgnoreYAndNoOverrides:true,actualValidActorsCommonFrameAndEntityF4Enabled:true,actualFreshResetAndNonMutatingCompletionCallback:true});
    if(zero)return{status:'zero-enter-completed',lifecycle:nativeArthurMove12ZeroEnterLifecyclePrepared({actualZeroXZInitializerSet1a4TrueAnd1a5True:true,freshCCFalseAndSameEventContext:true,literalCheckType0AndNoOverrides:true,nonMutatingCompletionAndPublicationCallbacks:true})};
    const initial=nativeArthurMove12InitialTargetPrepared({sourceRaw:{...from},targetRaw:{...to}},
     {unchangedArthurA4Move12Type0Trajectory0Dest1:true,actualValidActor0Actor1CommonInitializedFrame:true,sourcePointAndEntityF4Enabled:true,noOptionalDistanceOrRecordPositionOverrides:true});
    const point=initial.requestedDestination94,accepted=nativeArthurFiveMapCorePointResult({positionRaw:[point.x,point.y,point.z]},fiveMapAdmission);
    if(accepted.status==='unsupported')return unsupported(accepted.reason);
    if(!accepted.accepted){
     const recovery=nativeArthurMove12InitialFiveMapSearchPrepared(initial,{actualInitialPointPredicateAndSearchAdapterResolved:true,original16aTrueRadius2200NoOverrides:true,initialHelperOutputUnmutated:true,fiveMap:fiveMapAdmission});
     if(recovery.status==='unsupported')return unsupported(recovery.reason);
     if(recovery.status!=='resolved')return unsupported('inconsistent-initial-point-result');
     const search=recovery.search;let height:number|undefined;
     optimizedSearches++;if(search.success)optimizedSuccesses++;else optimizedMisses++;
     if(search.success){
      const p=search.positionRaw,ground=nativePreparedPrimaryGround({...navInput({x:p[0],y:p[1],z:p[2]}),worldHeightY:0},{...navAdmission,currentHeightReceiverWorldYResolved:true});
      if(ground.status!=='resolved')return unsupported('initial-projected-ground-output-unresolved:'+ground.reason);height=ground.outputHeightRaw;
     }
     const before=search.success?{x:search.positionRaw[0],y:height!,z:search.positionRaw[2]}:point;
     if(world(before).status!=='empty')return unsupported('initial-projected-world-provider-query-unresolved');
     const entered=nativeArthurMove12InitialRecoveryPrepared({initial,search:{success:search.success,positionRaw:search.positionRaw},groundOutputHeightRaw:height,worldAccepted:true},
      {actualInitialPointRejectedAndOriginalSearchResultResolved:true,originalType0Trajectory0ForceForwardTargetFalse:true,freshC5True1acFalseC6C7FalseAndNoOverrides:true,actualFinalWorldEmptyAndEnterReturnsSuccess:true,noInterveningActorOrCommandCallbackMutation:true});
     if(entered.status!=='resolved')return unsupported(entered.reason);
     return{status:'resolved',protection:entered.protection,ignoreCollisionC5:entered.ignoreCollisionC5,special1ac:entered.special1ac};
    }
    if(world(point).status!=='empty')return unsupported('initial-world-provider-query-unresolved');
    const entered=nativeArthurMove12AcceptedEnterStatePrepared(initial,{actualInitialTargetHelperOutputUnmutated:true,actualInitialPointAndWorldAcceptedUnchanged:true,ordinaryC6C7FalseSameFrame0:true,allEnterActorCommandCallbacksNonMutating:true,freshResetAndLiteralSpeed30000Acceleration0CurveEmpty:true,literalEnterCCConditionE8Zero:true});
    const flags=nativeArthurMove12AcceptedEnterFlagsPrepared({actualWholeType0SetupLiteralIgnoreCollisionTrue:true,actualFreshResetAndNoInterveningFlagMutation:true,actualInitialPointAndWorldAcceptedUnchangedNoRecovery:true,allEnterActorCallbacksNonMutating:true});
    return{status:'resolved',protection:entered.protection,...flags};
   },
   resolveDestination:(requested,from,c5,context)=>{
    // Actual five-map exclusions reduce the bounded frame0 core arena to
    // primary geometry; the registry count is still five.
    const accepted=nativeArthurFiveMapCorePointResult({positionRaw:[requested.x,requested.y,requested.z]},fiveMapAdmission);
    if(accepted.status==='unsupported')return unsupported(accepted.reason);
    if(accepted.accepted){
     if(world(requested).status!=='empty')return unsupported('destination-world-provider-query-unresolved');
     return{status:'resolved',positionRaw:{x:requested.x,y:0,z:requested.z},...nativeArthurMove12AcceptedDestinationFlags(c5,true)};
    }
    const search=nativeArthurOptimizedDestinationSearch({current:[from.x,from.y,from.z],requested:[requested.x,requested.y,requested.z]},probe=>
     nativeArthurFiveMapCoreProjection({trial:probe.trial,center:probe.center},fiveMapAdmission),
     {selectedForceProjectionFailed:true,selectedFlushOptimization16a:true,radius2200NoFieldReferences:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true});
    if(search.status==='unsupported')return unsupported(search.reason);
    optimizedSearches++;if(search.success)optimizedSuccesses++;else optimizedMisses++;
    let height:number|undefined;
    if(search.success){
     const p=search.positionRaw,ground=nativePreparedPrimaryGround({...navInput({x:p[0],y:p[1],z:p[2]}),worldHeightY:0},{...navAdmission,currentHeightReceiverWorldYResolved:true});
     if(ground.status!=='resolved')return unsupported('projected-ground-output-unresolved:'+ground.reason);height=ground.outputHeightRaw;
    }
    const before=search.success?{x:search.positionRaw[0],y:height!,z:search.positionRaw[2]}:context.previousDestination94;
    if(world(before).status!=='empty')return unsupported('projected-world-provider-query-unresolved');
    const result=nativeArthurOptimizedDestinationCaller({destination94:[context.previousDestination94.x,context.previousDestination94.y,context.previousDestination94.z],ignoreCollisionC5:c5,special1ac:context.special1ac,failedWorldProjection1ad:context.failedWorldProjection1ad},
     {search:{success:search.success,positionRaw:search.positionRaw},groundOutputHeightRaw:height,world:{validatorAccepted:true}},
     {selectedOrdinaryRealtimeOptimization:true,noTemplateFieldReferences:true,initializedCommonFrame0:true,actualSearchAndGroundOutputsResolved:true,actualWorldOutputsResolved:true,ignoreAreaLimit15cFalse:true,ignoreY16eTrue:true,noInterveningCallbackMutation:true});
    const s=result.state;return{status:'resolved',positionRaw:{x:s.destination94[0],y:s.destination94[1],z:s.destination94[2]},ignoreCollisionC5:s.ignoreCollisionC5,special1ac:s.special1ac,failedWorldProjection1ad:s.failedWorldProjection1ad};
   },
   resolveStep:input=>{
    if(!input.navigationRequested)return store(input.current,input.candidate,input.ignoreCollisionC5);
    const p=input.current,d=input.requestedDelta;
    const nav=nativeArthurPoststepNavigation({current:[p.x,p.y,p.z],requestedDelta:[d.x,d.y,d.z],transformRawBaseB0:this.transformBaseHeightRaw,transformOffsetB4:0,entityHeightTerm80:0},
     {actualC5FalseNavigationSelected:true,actualDefaultMoveDirectionStateNull:true,entityNavigationF4True:true,actualFiveMapCoreAdmissionResolved:true,currentMatchesIndexedPhysicalGetter:true,initializedCommonFrame0:true,currentTransformParentNull:true,actualHeightTermsResolved:true,selectedTemplateF8Zero:true,chosenPrimaryGridAndGeometryResolved:true,noInterveningStateOrHeightMutation:true});
    if(nav.status!=='resolved')return unsupported(nav.reason);
    // Source aliases nav X3/X4 outputs to physical X5/X6 seeds.
    return store(input.current,{x:nav.positionRaw[0],y:nav.positionRaw[1],z:nav.positionRaw[2]},input.ignoreCollisionC5,nav.outputStatus,Number(nav.outputCollision));
   },
   resolveLeave:(from,destination)=>{
    const ground=nativePreparedPrimaryGround({...navInput(destination),worldHeightY:0},{...navAdmission,currentHeightReceiverWorldYResolved:true});
    if(ground.status!=='resolved')return unsupported(ground.reason);
    const leave=nativeArthurValidDestinationLeaveRequest({...destination},ground.outputHeightRaw,{outerMoveActorLeaveReaches381221c:true,selectedContext1901911a8CdC4FlagsZero:true,contextType0AndTemplateMoveType0:true,noFieldReferencesAndTemplate170False:true,targetDimensionLookupFalse:true,currentDimensionZeroAndSameInitializedFrame:true,sourceDestinationValid:true,nativeDestinationHeightQueryResolved:true,finalPointValidatorAccepted:true,sourceGroundingLeavesDestinationUnchanged:true,frameServiceCallbacksDoNotMutate:true});
    // Shared381221c writes resolved Leave height into TransformB0 before the
    // C5false physical call. That call preserves this NEW seed, not oldB0.
    return store(from,leave.physicalCommitRequest.position,false,ground.outputHeightRaw);
   }});
  if(result.status!=='unsupported')this.transformBaseHeightRaw=nextHeight;
  return{...result,optimizedSearchInvocations:result.status!=='unsupported'?optimizedSearches:0,optimizedProjectionSuccesses:result.status!=='unsupported'?optimizedSuccesses:0,optimizedProjectionMisses:result.status!=='unsupported'?optimizedMisses:0};
 }
 inspect(){return{...this.motion.inspect(),transformBaseHeightRaw:this.transformBaseHeightRaw};}
}
