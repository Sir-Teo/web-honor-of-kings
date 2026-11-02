import{nativeArthurUltimateMoveInitialTargetPrepared,nativeArthurUltimateMoveAcceptedEnterStatePrepared,nativeArthurUltimateMoveAcceptedEnterFlagsPrepared,nativeArthurUltimateMoveZeroInitialDirectionPrepared,
 nativeArthurUltimateMoveRealtimeOffset,nativeArthurUltimateMovePreOffsetProtection,nativeArthurUltimateMoveProtectionStepClock,nativeArthurUltimateMovePostStepProtection,nativeArthurUltimateMoveRequestedStep,nativeArthurUltimateMoveEventClock,nativeArthurUltimateMovePublicationPrepared,nativeArthurUltimateOptimizedDestinationSearch,type NativeArthurUltimateMoveProtectionState}from'./native-arthur-ultimate-move';
import{nativeArthurUltimateMoveInitialRecoveryPrepared}from'./native-arthur-ultimate-initial-recovery';
import{nativeArthurFiveMapCorePointResult,nativeArthurFiveMapCoreProjection,type NativeArthurFiveMapCoreAdmission}from'./native-arthur-five-map-core';
import{nativePreparedPrimaryGround,type NativePreparedPrimaryNavAdmission}from'./native-arthur-prepared-ground';
import{nativeWorldEmptyValidationFromRegionSnapshot}from'./native-world-region-query';
import{NATIVE_WORLD_REGION_GRID_SNAPSHOTS}from'./native-world-region-grid-profile';
import{nativeArthurOptimizedDestinationCaller}from'./native-arthur-optimized-destination-caller';
import{nativeArthurMove12AcceptedDestinationFlags,nativeArthurMove12PoststepGatePrepared}from'./native-arthur-move12-poststep-gate';
import{nativeArthurAcceptedPositionAndGround}from'./native-arthur-indexed-position-store';
import{nativeArthurFiveMapCoreGroundResult}from'./native-arthur-five-map-ground';
import{nativeArthurPositionGroundDispatch}from'./native-arthur-position-c5-dispatch';
import{nativeArthurValidDestinationLeaveRequest}from'./native-arthur-s1-leave-position';
import{nativeArthurMove12ZeroEnterLifecyclePrepared}from'./native-arthur-move12-zero-leave';
import type{NativeActionRate}from'./native-basic-attack-action-speed';
import type{NativeArthurRawPosition as Point}from'./native-arthur-s1-target-offset';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
export{NATIVE_ARTHUR_ULTIMATE_MOVE_ADAPTER_SOURCE}from'./native-arthur-ultimate-move-adapter-profile';

export interface BrowserArthurPreparedUltimateMove9Admission{
 actualUnscaledU1Move9AndLiteralFields:true;actualInstalledActionRateAndNoLaterMutation:true;
 selectedFrozenFiveMapFrame0Masks129_0_0:true;selectedCommonIndexedReceiverMode1LockYFalse:true;
 noDimensionRecordControllerOrFieldOverrides:true;selectedOrdinaryLeaveFlags1901911a8CdC4Zero:true;nonMutatingActorControllerAndFrameCallbacks:true;
}
interface State{rootMs:number;entered:boolean;previousEventRelativeMs:number;completed:boolean;eventEnded:boolean;zeroEnterCompleted:boolean;protection:NativeArthurUltimateMoveProtectionState|null;ignoreCollisionC5:boolean;special1ac:boolean;failedWorldProjection1ad:boolean;transformBaseHeightRaw:number}
export interface BrowserArthurPreparedUltimateMove9Result{
 status:'waiting'|'updated'|'completed'|'left'|'unsupported';reason?:string;completionResult:boolean;
 publication:ReturnType<typeof nativeArthurUltimateMovePublicationPrepared>|null;
 positionRequest:Point|null;requestedDelta:Point|null;eventDeltaMs:number;effectiveDeltaMs:number;
 initialSearchInvoked:boolean;destinationSearchInvoked:boolean;destinationSearchSuccess:boolean|null;
 groundCallbackRequested:boolean;groundCallbackAccepted:boolean|null;actorPositionCommitted:false;
}
const fiveMap:NativeArthurFiveMapCoreAdmission={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
const groundAdmission:NativePreparedPrimaryNavAdmission={selectedFrozenPrimaryMap:true,frozenFullGridAndGeometryResolved:true,primaryMapEnabledAndMaskOverride:true,identityPrimaryFrameTransform:true,sameInitializedFrame0:true,entityMasksResolved:true,noInterveningMapMutation:true};
const protectionAdmission={actualEnteredStateResolved:true,selectedNormalMove0:true,noMoveForwardWhenRot:true,zeroAcceleration:true,sameInitializedFrame:true,templateReferencesResolved:true,noInterveningStateMutation:true}as const;
const arr=(p:Readonly<Point>):NativeRawInt3=>[p.x,p.y,p.z],obj=(p:readonly number[]):Point=>({x:p[0],y:p[1],z:p[2]});
const copy=(p:Readonly<Point>):Point=>({...p});
function point(p:Readonly<Point>){for(const n of Object.values(p))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 point required');}
const clone=(s:State):State=>({...s,protection:s.protection?{...s.protection,destination94:[...s.protection.destination94],direction58:[...s.protection.direction58]}:null});
const unsupported=(reason:string)=>({status:'unsupported' as const,reason});
const world=(p:Readonly<Point>)=>nativeWorldEmptyValidationFromRegionSnapshot({snapshot:NATIVE_WORLD_REGION_GRID_SNAPSHOTS[0],x:p.x,z:p.z,frame:0},{callerAdmitsSnapshotForPreparedQuery:true,actualFrameMappingResolved:true,regionRegistrationStableDuringQuery:true});
const ground=(p:Readonly<Point>)=>nativePreparedPrimaryGround({positionRaw:arr(p),frame:0,includeMask:129,excludedFrameMask:0,secondaryMask:0,excludeNodeMask:0,worldHeightY:0},{...groundAdmission,currentHeightReceiverWorldYResolved:true});
const search=(from:Readonly<Point>,requested:Readonly<Point>)=>nativeArthurUltimateOptimizedDestinationSearch({current:arr(from),requested:arr(requested)},probe=>nativeArthurFiveMapCoreProjection({trial:probe.trial,center:probe.center},fiveMap),{selectedForceProjectionFailed:true,selectedFlushOptimization16a:true,radius1000NoFieldReferences:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true});

/** One isolated prepared U1 cast, not a Game/channel/impact implementation.
 * rootMs is actual installed-rate Action time; mandatory rate only supplies the
 * native66ms protection horizon. Authored Move9 enters>150, ends>350. Shared
 * physical leaves are reused only under this class's matching literal/default
 * guard. Unsupported branches commit neither state nor a position request. */
export class BrowserArthurPreparedUltimateMove9{
 private state:State={rootMs:0,entered:false,previousEventRelativeMs:0,completed:false,eventEnded:false,zeroEnterCompleted:false,protection:null,ignoreCollisionC5:true,special1ac:false,failedWorldProjection1ad:false,transformBaseHeightRaw:0};
 private busy=false;private readonly rate:NativeActionRate;
 constructor(rate:NativeActionRate,admission:BrowserArthurPreparedUltimateMove9Admission,initialStorage:{transformBaseHeightRaw:number}={transformBaseHeightRaw:0}){
  if(!rate||typeof rate.numerator!=='bigint'||typeof rate.denominator!=='bigint'||rate.numerator<=0n||rate.denominator<=0n||rate.numerator>0x7fffffffffffffffn||rate.denominator>0x7fffffffffffffffn)throw new RangeError('Actual positive installed signed64 Action rate required');
  for(const k of['actualUnscaledU1Move9AndLiteralFields','actualInstalledActionRateAndNoLaterMutation','selectedFrozenFiveMapFrame0Masks129_0_0','selectedCommonIndexedReceiverMode1LockYFalse','noDimensionRecordControllerOrFieldOverrides','selectedOrdinaryLeaveFlags1901911a8CdC4Zero','nonMutatingActorControllerAndFrameCallbacks']as const)if(admission?.[k]!==true)throw new RangeError(`Unproved ${k}`);
  if(!Number.isInteger(initialStorage.transformBaseHeightRaw)||initialStorage.transformBaseHeightRaw< -2147483648||initialStorage.transformBaseHeightRaw>2147483647)throw new RangeError('Actual signed32 initial transformB0 seed required');
  this.state.transformBaseHeightRaw=initialStorage.transformBaseHeightRaw;this.rate={...rate};
 }
 private store(current:Readonly<Point>,candidate:Readonly<Point>,ignoreCollisionC5:boolean,heightSeed:number){
  if(world(candidate).status!=='empty')return unsupported('physical-world-provider-not-empty-or-unresolved');
  const callback=ignoreCollisionC5?nativeArthurFiveMapCoreGroundResult({positionRaw:arr(candidate)},{...fiveMap,currentPrimaryHeightReceiverWorldY0Resolved:true}):undefined;
  if(callback?.status==='unsupported')return unsupported('physical-ground-unresolved:'+callback.reason);
  // Same class380e274→40fe684 caller: ordinary current no-parent outputs are
  // raw transformB0 and initialized frame0 materialbyte0. False callbacks do
  // not supply usable height/material; C5false Leave invokes no callback.
  const outputs=nativeArthurPositionGroundDispatch({ignoreCollisionC5,callerHeightSeedRaw:heightSeed,callerMaterialSeedByte:0,
   ground:callback?callback.callbackAccepted?{accepted:true,heightRaw:callback.outputHeightRaw,materialByte:callback.outputMetadataByte}:{accepted:false}:undefined},
   {actualAcceptedWorld40fe684AndC5Resolved:true,actualCallerOutputSeedsResolved:true,separateOutputsAndNoCallbackPositionMutation:true});
  const stored=nativeArthurAcceptedPositionAndGround({current:copy(current),candidate:copy(candidate),ownerLockY:false,entityMode:1,groundHeightRaw:outputs.heightRaw},{candidateResolvedAfterAllSourceConstraints:true,sourcePointValidatorAccepted:true,installedCommonReceiverAndOwnerSelectionResolved:true,initializedFrame0NoParentOrOverrides:true,separateGroundOutputsAndNoCallbackPositionMutation:true});
  return{status:'resolved' as const,positionRaw:stored.positionRaw,height:stored.transformBaseHeightRaw,groundCallbackRequested:outputs.groundCallbackRequested,groundCallbackAccepted:callback?.callbackAccepted??null};
 }
 private result(status:BrowserArthurPreparedUltimateMove9Result['status'],extra:Partial<BrowserArthurPreparedUltimateMove9Result>={}):BrowserArthurPreparedUltimateMove9Result{
  return{status,completionResult:this.state.completed,publication:null,positionRequest:null,requestedDelta:null,eventDeltaMs:0,effectiveDeltaMs:0,initialSearchInvoked:false,destinationSearchInvoked:false,destinationSearchSuccess:null,groundCallbackRequested:false,groundCallbackAccepted:null,actorPositionCommitted:false,...extra};
 }
 private leave(current:Point,next:State):BrowserArthurPreparedUltimateMove9Result{
  if(next.zeroEnterCompleted){nativeArthurMove12ZeroEnterLifecyclePrepared({actualZeroXZInitializerSet1a4TrueAnd1a5True:true,freshCCFalseAndSameEventContext:true,literalCheckType0AndNoOverrides:true,nonMutatingCompletionAndPublicationCallbacks:true});next.eventEnded=true;this.state=next;return this.result('left',{publication:nativeArthurUltimateMovePublicationPrepared(true,true)});}
  if(!next.protection)return this.result('unsupported',{reason:'missing-actual-Leave-destination'});
  const destination=obj(next.protection.destination94),accepted=nativeArthurFiveMapCorePointResult({positionRaw:arr(destination)},fiveMap);
  if(accepted.status!=='resolved'||!accepted.accepted)return this.result('unsupported',{reason:'Leave-final-point-not-accepted'});
  const height=ground(destination);if(height.status!=='resolved')return this.result('unsupported',{reason:'Leave-height-unresolved:'+height.reason});
  const leave=nativeArthurValidDestinationLeaveRequest(destination,height.outputHeightRaw,{outerMoveActorLeaveReaches381221c:true,selectedContext1901911a8CdC4FlagsZero:true,contextType0AndTemplateMoveType0:true,noFieldReferencesAndTemplate170False:true,targetDimensionLookupFalse:true,currentDimensionZeroAndSameInitializedFrame:true,sourceDestinationValid:true,nativeDestinationHeightQueryResolved:true,finalPointValidatorAccepted:true,sourceGroundingLeavesDestinationUnchanged:true,frameServiceCallbacksDoNotMutate:true});
  // Selected valid381221c already writes resolved ground height into rawB0
  // at3812a30; the later flagfalse physical call must not query ground again.
  const physical=this.store(current,leave.physicalCommitRequest.position,false,height.outputHeightRaw);if(physical.status==='unsupported')return this.result('unsupported',{reason:physical.reason});
  next.transformBaseHeightRaw=physical.height;next.eventEnded=true;next.completed=true;this.state=next;
  return this.result('left',{positionRequest:copy(physical.positionRaw),groundCallbackRequested:physical.groundCallbackRequested,groundCallbackAccepted:physical.groundCallbackAccepted,publication:nativeArthurUltimateMovePublicationPrepared(true,true)});
 }
 /** Entered C0 uses the same selected Leave correction at its current clock.
  * An unentered/previously left event cannot acquire a destination or publish. */
 stop(current:Point):BrowserArthurPreparedUltimateMove9Result{
  if(this.busy)throw new Error('Stop outside movement callbacks');point(current);
  if(!this.state.entered||this.state.eventEnded){this.state.eventEnded=true;return this.result('left');}
  this.busy=true;try{return this.leave(current,clone(this.state));}finally{this.busy=false;}
 }
 advance(actualRootMs:number,current:Point,target:Point|null):BrowserArthurPreparedUltimateMove9Result{
  if(this.busy)throw new Error('Reentrant ultimate movement provider is outside this composition');
  if(!Number.isInteger(actualRootMs)||actualRootMs<this.state.rootMs||actualRootMs>2000)throw new RangeError('Actual monotonic clamped U1root0..2000 required');
  point(current);if(target)point(target);
  const out=(status:BrowserArthurPreparedUltimateMove9Result['status'],extra:Partial<BrowserArthurPreparedUltimateMove9Result>={})=>this.result(status,extra);
  if(this.state.eventEnded)return out('left');
  if(!this.state.entered&&actualRootMs<=150){this.state.rootMs=actualRootMs;return out('waiting');}
  if(!this.state.entered&&actualRootMs>350)return out('unsupported',{reason:'fresh-Move9-window-skipped'});
  this.busy=true;
  try{
   const next=clone(this.state);next.rootMs=actualRootMs;
   if(actualRootMs>350)return this.leave(current,next);
   if(next.completed){this.state=next;return out('completed',{publication:nativeArthurUltimateMovePublicationPrepared(true,true)});}
   if(!target)return out('unsupported',{reason:'invalid-target-Move9-fallback-unresolved'});
   let initialSearchInvoked=false,destinationSearchInvoked=false,destinationSearchSuccess:boolean|null=null;
   if(!next.entered){
    const zero=nativeArthurUltimateMoveZeroInitialDirectionPrepared({sourceRaw:copy(current),targetRaw:copy(target)},{unchangedU1Move9Type0Dest1IgnoreYAndNoOverrides:true,actualValidActorsCommonFrameAndEntityF4Enabled:true,actualFreshResetAndNonMutatingCompletionCallback:true});
    if(zero){next.entered=true;next.zeroEnterCompleted=true;next.completed=true;this.state=next;return out('completed',{completionResult:true,publication:nativeArthurUltimateMovePublicationPrepared(true,true)});}
    const initial=nativeArthurUltimateMoveInitialTargetPrepared({sourceRaw:copy(current),targetRaw:copy(target)},{unchangedArthurU1Move9Type0Trajectory0Dest1:true,actualValidActor0Actor1CommonInitializedFrame:true,sourcePointAndEntityF4Enabled:true,noOptionalDistanceOrRecordPositionOverrides:true});
    const accepted=nativeArthurFiveMapCorePointResult({positionRaw:arr(initial.requestedDestination94)},fiveMap);
    if(accepted.status==='unsupported')return out('unsupported',{reason:accepted.reason});
    if(accepted.accepted){
     if(world(initial.requestedDestination94).status!=='empty')return out('unsupported',{reason:'initial-world-provider-not-empty-or-unresolved'});
     const entered=nativeArthurUltimateMoveAcceptedEnterStatePrepared(initial,{actualInitialTargetHelperOutputUnmutated:true,actualInitialPointAndWorldAcceptedUnchanged:true,ordinaryC6C7FalseSameFrame0:true,allEnterActorCommandCallbacksNonMutating:true,freshResetAndLiteralSpeed25000Acceleration0CurveEmpty:true,literalEnterCCConditionE8Zero:true});
     next.protection=entered.protection;const flags=nativeArthurUltimateMoveAcceptedEnterFlagsPrepared({actualWholeType0SetupLiteralIgnoreCollisionTrue:true,actualFreshResetAndNoInterveningFlagMutation:true,actualInitialPointAndWorldAcceptedUnchangedNoRecovery:true,allEnterActorCallbacksNonMutating:true});next.ignoreCollisionC5=flags.ignoreCollisionC5;next.special1ac=flags.special1ac;
    }else{
     initialSearchInvoked=true;const resolved=search(current,initial.requestedDestination94);if(resolved.status==='unsupported')return out('unsupported',{reason:resolved.reason});
     let outputHeight:number|undefined;if(resolved.success){const height=ground(obj(resolved.positionRaw));if(height.status!=='resolved')return out('unsupported',{reason:'initial-projected-height-unresolved:'+height.reason});outputHeight=height.outputHeightRaw;}
     const after=resolved.success?{x:resolved.positionRaw[0],y:outputHeight!,z:resolved.positionRaw[2]}:initial.requestedDestination94;
     if(world(after).status!=='empty')return out('unsupported',{reason:'initial-world-projection-recovery-unresolved'});
     const recovered=nativeArthurUltimateMoveInitialRecoveryPrepared({initial,search:resolved,groundOutputHeightRaw:outputHeight,worldAccepted:true},{actualInitialPointRejectedAndOriginalSearchResultResolved:true,originalU1Move9Type0Trajectory0ForceForwardTargetFalse:true,freshC5True1acFalseC6C7FalseAndNoOverrides:true,actualFinalWorldEmptyAndEnterReturnsSuccess:true,noInterveningActorOrCommandCallbackMutation:true});
     if(recovered.status==='unsupported')return out('unsupported',{reason:recovered.reason});
     if(!recovered.ignoreCollisionC5)return out('unsupported',{reason:'initial-search-failed-C5-false-navigation-unresolved'});
     next.protection=recovered.protection;next.ignoreCollisionC5=recovered.ignoreCollisionC5;next.special1ac=recovered.special1ac;
    }
    next.entered=true;
   }
   let protection=next.protection!;
   if(!protection.locked80){
    const requested=nativeArthurUltimateMoveRealtimeOffset(copy(current),copy(target),true).requestedBeforeProjection;
    const pre=nativeArthurUltimateMovePreOffsetProtection(protection,{currentPhysical:arr(current),candidateOffset:arr(requested)},protectionAdmission);protection=pre.state;
    if(pre.runDestinationResolution){
     const accepted=nativeArthurFiveMapCorePointResult({positionRaw:pre.candidateForProjection},fiveMap);if(accepted.status==='unsupported')return out('unsupported',{reason:accepted.reason});
     if(accepted.accepted){
      const destination=obj(pre.candidateForProjection);if(world(destination).status!=='empty')return out('unsupported',{reason:'destination-world-provider-not-empty-or-unresolved'});
      protection.destination94=[destination.x,0,destination.z];const flags=nativeArthurMove12AcceptedDestinationFlags(next.ignoreCollisionC5,true);next.ignoreCollisionC5=flags.ignoreCollisionC5;next.special1ac=flags.special1ac;
     }else{
      destinationSearchInvoked=true;const resolved=search(current,obj(pre.candidateForProjection));if(resolved.status==='unsupported')return out('unsupported',{reason:resolved.reason});destinationSearchSuccess=resolved.success;
      let outputHeight:number|undefined;if(resolved.success){const height=ground(obj(resolved.positionRaw));if(height.status!=='resolved')return out('unsupported',{reason:'destination-projected-height-unresolved:'+height.reason});outputHeight=height.outputHeightRaw;}
      const after=resolved.success?{x:resolved.positionRaw[0],y:outputHeight!,z:resolved.positionRaw[2]}:obj(protection.destination94);
      if(world(after).status!=='empty')return out('unsupported',{reason:'destination-world-projection-recovery-unresolved'});
      const resolvedState=nativeArthurOptimizedDestinationCaller({destination94:protection.destination94,ignoreCollisionC5:next.ignoreCollisionC5,special1ac:next.special1ac,failedWorldProjection1ad:next.failedWorldProjection1ad},{search:resolved,groundOutputHeightRaw:outputHeight,world:{validatorAccepted:true}},{selectedOrdinaryRealtimeOptimization:true,noTemplateFieldReferences:true,initializedCommonFrame0:true,actualSearchAndGroundOutputsResolved:true,actualWorldOutputsResolved:true,ignoreAreaLimit15cFalse:true,ignoreY16eTrue:true,noInterveningCallbackMutation:true});
      protection.destination94=resolvedState.state.destination94;next.ignoreCollisionC5=resolvedState.state.ignoreCollisionC5;next.special1ac=resolvedState.state.special1ac;next.failedWorldProjection1ad=resolvedState.state.failedWorldProjection1ad;
     }
    }
   }
   const clock=nativeArthurUltimateMoveEventClock(actualRootMs,next.previousEventRelativeMs,{actualOriginalUnscaledMove9NormalUpdate:true,actualPreviousContextE0Resolved:true});
   const capped=nativeArthurUltimateMoveProtectionStepClock(protection,clock.uncappedEventDeltaMs,protectionAdmission);protection=capped.state;
   if(!protection.locked80){protection.direction58=[(protection.destination94[0]-current.x)|0,0,(protection.destination94[2]-current.z)|0];protection.directionReadyCC=true;}
   if(!protection.directionReadyCC||protection.direction58[1]!==0)return out('unsupported',{reason:'retained-locked-direction-outside-flat-CC-subset'});
   const step=nativeArthurUltimateMoveRequestedStep({resolvedDirectionRaw:obj(protection.direction58),deltaMs:capped.effectiveDeltaMs,resolvedArrivalClamp:capped.realtimeArrivalClampAllowed},{actualOriginalMove9ContextAndFields:true,actualResolvedRealtimeGateAndCC:true,actualCappedDeltaAndDirection:true,curveEmptyAndAccelerationZero:true,maxPursuitFalseAndCommonFlatFrame:true});
   const gate=nativeArthurMove12PoststepGatePrepared({ignoreCollisionC5:next.ignoreCollisionC5,special1ac:next.special1ac,requestedDeltaRaw:step.requestedDeltaRaw},{actualCurrentContextBytesAndRequestedDeltaResolved:true,originalGateAndNoInterveningMutation:true});
   if(gate.status==='unsupported')return out('unsupported',{reason:gate.reason});if(gate.navigationRequested)return out('unsupported',{reason:'ultimate-poststep-navigation-outside-selected-C5-path'});
   const candidate={x:(current.x+step.requestedDeltaRaw.x)|0,y:current.y,z:(current.z+step.requestedDeltaRaw.z)|0},physical=this.store(current,candidate,gate.ignoreCollisionAfter,next.transformBaseHeightRaw);if(physical.status==='unsupported')return out('unsupported',{reason:physical.reason});
   const post=nativeArthurUltimateMovePostStepProtection(protection,{currentPhysicalAfterStep:arr(physical.positionRaw),currentEventRelativeMs:clock.currentEventRelativeMs,actionRateNumerator:this.rate.numerator,actionRateDenominator:this.rate.denominator,validTargetHandle:true,moveOutcome1a6:false},protectionAdmission);
   next.protection=post.state;next.previousEventRelativeMs=clock.currentEventRelativeMs;next.completed=step.completionSetterRequested||post.completionRequested19c;next.ignoreCollisionC5=gate.ignoreCollisionAfter;next.transformBaseHeightRaw=physical.height;this.state=next;
   return out('updated',{positionRequest:copy(physical.positionRaw),groundCallbackRequested:physical.groundCallbackRequested,groundCallbackAccepted:physical.groundCallbackAccepted,requestedDelta:copy(step.requestedDeltaRaw),eventDeltaMs:clock.uncappedEventDeltaMs,effectiveDeltaMs:capped.effectiveDeltaMs,publication:nativeArthurUltimateMovePublicationPrepared(next.completed,true),initialSearchInvoked,destinationSearchInvoked,destinationSearchSuccess});
  }finally{this.busy=false;}
 }
 inspect(){return{...clone(this.state),rate:{...this.rate}};}
}
export{NATIVE_ARTHUR_ULTIMATE_MOVE_STORE_SOURCE}from'./native-arthur-ultimate-move-store-profile';
