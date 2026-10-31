import {nativeFlashInitialTargetPrepared} from './native-flash-initial-target';
import {nativeFlashInitialRecoveryPrepared} from './native-flash-initial-recovery';
import {nativeFlashOuterOptimizedPrepared} from './native-flash-outer-optimized';
import {nativeFlashFallbackNavigationPrepared} from './native-flash-fallback-navigation';
import {nativeFlashPostprocessPrepared} from './native-flash-postprocessor';
import {nativeFlashFrozenWorldValidationPrepared} from './native-flash-frozen-world';
import {nativeArthurFiveMapCorePointResult} from './native-arthur-five-map-core';
import {nativeArthurFiveMapCoreGroundResult} from './native-arthur-five-map-ground';
import {nativeFlashLeaveRecoveryFrozenProfile} from './native-flash-leave-recovery-restored';
import {nativeFlashLeaveCleanupPrepared} from './native-flash-leave-cleanup';
import {nativeDirectionDisplacementRaw} from './native-movement';
import type {NativeRawInt3 as Point} from './native-navigation-wall-kernels';

// This browser selection uses retained frame0 geometry and both captured empty
// category9 grids. It requires the ordinary parentless entity profile; it does
// not claim live slot installation, TLS selection or arbitrary BlockEntity sets.
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,
 key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,
 primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,
 currentPrimaryHeightReceiverWorldY0Resolved:true}as const;
const worldAdmission={selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true}as const;
const vec=(p:Point)=>({x:p[0],y:p[1],z:p[2]});
const arr=(p:{x:number;y:number;z:number}):Point=>[p.x,p.y,p.z];
export interface BrowserFlashMove {
 origin:Point; initial:Point; direction:Point; distance:number; C5:boolean;
 completed:boolean; physicalB0:number; physicalB4:number; metadata:number; ownerE0:number;
}
type Unsupported={status:'unsupported';reason:string};

export function browserFlashEnterFrozenMove(input:{current:Point;direction:Point;physicalForward:Point;physicalB0:number;physicalB4:number;ownerE0:number}):
 Unsupported|{status:'aborted'}|{status:'resolved';move:BrowserFlashMove}{
 const prefix=nativeFlashInitialTargetPrepared({current:vec(input.current),skillDirection:vec(input.direction),physicalForward:vec(input.physicalForward)},
  {literalFlashType2WithNoDynamicOverrides:true,liveSelfInitializedCommonPhysicalFrame:true,physicalF4EnabledAndNoOtherAbortConditions:true});
 if(!prefix)return{status:'aborted'};
 const initial=nativeFlashInitialRecoveryPrepared({current:input.current,initialDirection58:arr(prefix.retainedDirection58),initialDistance38:prefix.distance38,
  initialDestination94:arr(prefix.requestedDestination94)},geometry,{actualLiteralType2SameInitializedFrame:true,exactUnchangedFlashPrefixAndFreshC5True1acFalse:true,
  sourceInitialSpeed1000000AndNoCurveOrDurationOverrides:true,actorAndMoveEventCallbacksNonmutating:true,...worldAdmission,frozenTrigAndEmptyExcludedFrames:true});
 if(initial.status==='unsupported')return initial;
 return{status:'resolved',move:{origin:[...input.current],initial:initial.destination94,direction:initial.direction58,distance:initial.distance38,C5:initial.C5,
  completed:false,physicalB0:input.physicalB0,physicalB4:input.physicalB4,metadata:0,ownerE0:input.ownerE0}};
}

function postprocess(current:Point,destination:Point,metadata:number){
 const excluded=():Unsupported=>({status:'unsupported',reason:'nonempty-world-provider-profile-required'});
 return nativeFlashPostprocessPrepared({current,destination,metadata},{
  validateWorld:p=>nativeFlashFrozenWorldValidationPrepared(p,worldAdmission),
  metadata:p=>{
   const result=nativeArthurFiveMapCorePointResult({positionRaw:p},geometry);
   if(result.status==='unsupported')return result;
   //23854ec queries scratch XYZ only. Both admitted primary node metadata and
   //the no-node common-frame0 metadata are0; candidate XYZ stay unchanged.
   return{status:'resolved',metadata:0};
  },primaryProjection:excluded,secondaryProjection:excluded,validateNavigation:excluded,
 },{actualWorldAndProjectionOutcomesResolved:true,actualNavigationAndMetadataOutcomesResolved:true,
  unchangedEntityCategory129AndSecondaryMask0:true,sharedInitializedFrame0:true,noInterveningProviderMutation:true});
}

/**NORMAL Update commits once even when initializer C5 is false. The worker
 * rescales the recovered direction again; moving straight to initial94 loses
 * the native one-unit difference at the recovered wall fixture. */
export function browserFlashUpdateFrozenMove(move:BrowserFlashMove,current:Point):Unsupported|
 {status:'resolved';position:Point|null;route:'completed'|'accepted'|'search'|'fallback'}{
 if(move.completed)return{status:'resolved',position:null,route:'completed'};
 const displacement=arr(nativeDirectionDisplacementRaw(vec(move.direction),move.distance));
 const outer=nativeFlashOuterOptimizedPrepared({current,displacement,physicalB0:move.physicalB0,physicalB4:move.physicalB4,metadataSeed:move.metadata,ownerE0Seed:move.ownerE0},
  ({current,displacement})=>nativeFlashFallbackNavigationPrepared({current,displacement,physicalB0:move.physicalB0,physicalB4:move.physicalB4,entityHeightTerm80:0},
   {originalFallbackWrapperWithOriginalDisplacement:true,actualFiveMapCoreAndChosenPrimaryGeometry:true,sameInitializedFrame0AndMasks129ZeroZero:true,
    entityF4TrueE4E7ZeroFAOne:true,actualDefaultMoveDirectionStateNull:true,currentMatchesPhysicalGetterAndParentNull:true,actualHeightTermsAndNonmutatingCallbacks:true}),geometry,
  {originalOptimizedWrapperAndLiteralTrueOptimization:true,originalRadiusZeroAndInitialized4000Ratio2000Cap:true,actualPhysicalB0B4AndCurrentTransformResolved:true,
   sameInitializedFrame0AndNonmutatingCallbacks:true,frozenTrigAndEmptyExcludedFrames:true});
 if(outer.status==='unsupported')return outer;
 const final=postprocess(current,outer.positionRaw,outer.metadata);
 if(final.status==='unsupported')return final;
 move.metadata=final.metadata;move.ownerE0=outer.ownerE0;move.completed=true;
 return{status:'resolved',position:final.position,route:outer.route};
}

/**Literal ordinary Leave: completion selects the final-position candidate;
 * the later ground-floor cleanup remains a separate native position request.
 * Component-state entries and generic invalid-current repair are not inferred.
 */
export function browserFlashLeaveFrozenMove(move:BrowserFlashMove,current:Point){
 const requests:Point[]=[];let candidate:Point=[...current],physicalB0=move.physicalB0,metadata=move.metadata;
 if(move.C5){
  candidate=move.completed?[...current]:[...move.initial];
  const point=nativeArthurFiveMapCorePointResult({positionRaw:candidate},geometry);
  if(point.status==='unsupported')return point;
  let needsGround=!move.completed;
  if(!point.accepted){
   const recovery=nativeFlashLeaveRecoveryFrozenProfile({completed:move.completed,current,initial:move.initial,direction:move.direction},geometry,
    {restoredReferenceRadiusCells10000_30000:true,initializedPhysicsRows928_929And1407_1408:true,unchangedSourceRecoveryAbiAndFrozenGeometry:true});
   if(recovery.status==='unsupported')return recovery;
   if(recovery.success){candidate=recovery.positionRaw;needsGround=true;}
   else{candidate=move.completed?[...move.initial]:[...move.origin];needsGround=!move.completed;}
  }
  if(needsGround){
   const ground=nativeArthurFiveMapCoreGroundResult({positionRaw:candidate},geometry);
   if(ground.status==='unsupported')return ground;
   if(!ground.callbackAccepted)return{status:'unsupported'as const,reason:'leave-final-height-failure-wrapper-unbound'};
   //381221c writes rawB0 and candidateY directly; it does not addB4 here.
   physicalB0=ground.outputHeightRaw;candidate=[candidate[0],physicalB0,candidate[2]];
  }
  const final=postprocess(current,candidate,metadata);if(final.status==='unsupported')return final;
  candidate=final.position;metadata=final.metadata;requests.push([...candidate]);
 }
 const point=nativeArthurFiveMapCorePointResult({positionRaw:candidate},geometry);
 if(point.status==='unsupported')return point;
 const world=nativeFlashFrozenWorldValidationPrepared(candidate,worldAdmission);
 if(world.status==='unsupported')return world;
 if(!point.accepted||!world.accepted)return{status:'unsupported'as const,reason:'leave-generic-invalid-current-repair-unbound'};
 const cleanup=nativeFlashLeaveCleanupPrepared({current:candidate,physicalB0,physicalB4:move.physicalB4},geometry,
  {literalFlashCleanupFlagsAndNullParent:true,statePredicateFalseNoComponentEntry:true,currentNavAndFrozenWorldPositive:true,nonmutatingNotifications:true});
 if(cleanup.status==='unsupported')return cleanup;
 if(cleanup.positionRequestRaw)requests.push(cleanup.positionRequestRaw);
 move.physicalB0=cleanup.physicalB0;move.metadata=metadata;
 return{status:'resolved'as const,requests,position:requests.at(-1)??null};
}
