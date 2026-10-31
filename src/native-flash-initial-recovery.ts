import type {NativeRawInt3} from './native-navigation-wall-kernels';
import {nativeArthurFiveMapCorePointResult,nativeArthurFiveMapCoreProjection} from './native-arthur-five-map-core';
import {nativeArthurFiveMapCoreGroundResult,type NativeArthurFiveMapGroundAdmission} from './native-arthur-five-map-ground';
import {nativeFlashOptimizedDestinationSearchPrepared} from './native-flash-optimized-search';
import {nativeFlashFrozenWorldValidationPrepared} from './native-flash-frozen-world';
export interface NativeFlashInitialRecoveryAdmission {
 actualLiteralType2SameInitializedFrame:true;
 exactUnchangedFlashPrefixAndFreshC5True1acFalse:true;
 sourceInitialSpeed1000000AndNoCurveOrDurationOverrides:true;
 actorAndMoveEventCallbacksNonmutating:true;
 selectedRetainedFrame0WorldCountProfile:true;
 noNewCategory9Registrations:true;
 frozenTrigAndEmptyExcludedFrames:true;
}
function point(p:NativeRawInt3){for(const n of p)if(!Number.isInteger(n)||Math.abs(n)>100000)throw new RangeError('Prepared Flash core-arena point required');}
function distanceXZ(a:NativeRawInt3,b:NativeRawInt3){const x=BigInt((a[0]-b[0])|0),z=BigInt((a[2]-b[2])|0),sum=x*x+z*z;let a0=sum,b0=(sum+1n)/2n;while(b0<a0){a0=b0;b0=(b0+sum/b0)/2n;}return Number(a0);}
/**Whole3814998 literal-type2 outcome under the frozen world profile, before
 * outerEnter's later time estimate, commands or NORMALteleport. Recovery runs
 *3810d98, not generic3816510. Search success changes direction/distance/speed.
 * A search failure clearsC5 but preserves the original prefix fields. */
export function nativeFlashInitialRecoveryPrepared(
 input:{current:NativeRawInt3;initialDirection58:NativeRawInt3;initialDistance38:4000;initialDestination94:NativeRawInt3},
 geometry:NativeArthurFiveMapGroundAdmission,
 admission:NativeFlashInitialRecoveryAdmission,
){
 for(const key of ['actualLiteralType2SameInitializedFrame','exactUnchangedFlashPrefixAndFreshC5True1acFalse','sourceInitialSpeed1000000AndNoCurveOrDurationOverrides','actorAndMoveEventCallbacksNonmutating','selectedRetainedFrame0WorldCountProfile','noNewCategory9Registrations','frozenTrigAndEmptyExcludedFrames']as const)if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
 point(input.current);point(input.initialDestination94);
 for(const n of input.initialDirection58)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Actual initial signed32 direction required');
 if(input.initialDistance38!==4000||input.initialDirection58[1]!==0)throw new RangeError('Exact nonzero Flash prefix outcome required');
 const direct=nativeArthurFiveMapCorePointResult({positionRaw:input.initialDestination94},geometry);
 if(direct.status==='unsupported')return direct;
 let destination94:NativeRawInt3=[...input.initialDestination94],direction58:NativeRawInt3=[...input.initialDirection58],distance38:number=4000,moveSpeed28=1000000,C5=true,initializer19c=0,initializer1a0=0;
 let route:'accepted'|'search-success'|'search-failure'='accepted';
 if(!direct.accepted){
  const search=nativeFlashOptimizedDestinationSearchPrepared({current:input.current,requested:input.initialDestination94},p=>nativeArthurFiveMapCoreProjection(p,geometry),{selectedOptimizedWrapperPointRejected:true,selectedFlushOptimization16a:true,zeroRadiusAndInitialized4000Ratio2000Cap:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true});
  if(search.status==='unsupported')return search;
  if(search.success){
   route='search-success';
   const ground=nativeArthurFiveMapCoreGroundResult({positionRaw:search.positionRaw},geometry);
   if(ground.status==='unsupported')return ground;
   const y=ground.callbackAccepted?ground.outputHeightRaw:ground.localHeightBeforeDiscardRaw;
   destination94=[search.positionRaw[0],y,search.positionRaw[2]];
   direction58=[(destination94[0]-input.current[0])|0,(destination94[1]-input.current[1])|0,(destination94[2]-input.current[2])|0];
   distance38=distanceXZ(destination94,input.current);
   //3812090 runs before the new38 is stored:4000*1000/1000000=4ms.
   initializer19c=initializer1a0=4;
   moveSpeed28=Math.trunc(Math.imul(distance38,1000)/4);
  }else{route='search-failure';C5=false;}
 }
 const world=nativeFlashFrozenWorldValidationPrepared(destination94,{selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true});
 if(world.status==='unsupported')return world;
 return{status:'resolved'as const,initializerAccepted:true as const,route,destination94,direction58,distance38,moveSpeed28,initializer19c,initializer1a0,C5,special1ac:false as const,worldProfileOnly:true as const,actualTlsSelectionObserved:false as const,actorPositionCommitted:false as const};
}
