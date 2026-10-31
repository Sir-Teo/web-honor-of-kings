import type { NativeRawInt3 } from './native-navigation-wall-kernels';
import { nativeArthurFiveMapCorePointResult, nativeArthurFiveMapCoreProjection } from './native-arthur-five-map-core';
import { nativeArthurFiveMapCoreGroundResult, type NativeArthurFiveMapGroundAdmission } from './native-arthur-five-map-ground';
import { nativeFlashOptimizedDestinationSearchPrepared, type NativeFlashOptimizedSearchAdmission } from './native-flash-optimized-search';
export interface NativeFlashOuterOptimizedAdmission {
  originalOptimizedWrapperAndLiteralTrueOptimization:true;
  originalRadiusZeroAndInitialized4000Ratio2000Cap:true;
  actualPhysicalB0B4AndCurrentTransformResolved:true;
  sameInitializedFrame0AndNonmutatingCallbacks:true;
  frozenTrigAndEmptyExcludedFrames:true;
}
export type NativeFlashOuterFallbackResult={status:'resolved';positionRaw:NativeRawInt3;metadata:number;ownerE0:number}|{status:'unsupported';reason:string};
function rawPoint(p:NativeRawInt3){for(const n of p)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 point required');}
function byte(n:number){if(!Number.isInteger(n)||n<0||n>255)throw new RangeError('Actual native byte required');}
/**2385b30 always seeds height from pointY, including false callbacks.
 * Whole wrapper ignores its boolean; false preserves metadata before addingB4. */
export function nativeFlashOuterGroundOutputPrepared(input:{point:NativeRawInt3;metadataSeed:number},geometry:NativeArthurFiveMapGroundAdmission){
  rawPoint(input.point);byte(input.metadataSeed);
  const result=nativeArthurFiveMapCoreGroundResult({positionRaw:input.point},geometry);
  if(result.status==='unsupported')return result;
  return{status:'resolved' as const,callbackAccepted:result.callbackAccepted,height:result.callbackAccepted?result.outputHeightRaw:result.localHeightBeforeDiscardRaw,metadata:result.callbackAccepted?result.outputMetadataByte:input.metadataSeed};
}
/**Only2388cfc before41017d0/keepY/physical commit. This function composes
 * proved five-map geometry; a failed search requires the actual original-displacement
 * fallback navigator result, never an invented unchanged/current position. */
export function nativeFlashOuterOptimizedPrepared(
 input:{current:NativeRawInt3;displacement:NativeRawInt3;physicalB0:number;physicalB4:number;metadataSeed:number;ownerE0Seed:number},
 fallback:(input:{current:NativeRawInt3;displacement:NativeRawInt3})=>NativeFlashOuterFallbackResult,
 geometry:NativeArthurFiveMapGroundAdmission,
 admission:NativeFlashOuterOptimizedAdmission,
){
 for(const key of ['originalOptimizedWrapperAndLiteralTrueOptimization','originalRadiusZeroAndInitialized4000Ratio2000Cap','actualPhysicalB0B4AndCurrentTransformResolved','sameInitializedFrame0AndNonmutatingCallbacks','frozenTrigAndEmptyExcludedFrames']as const)if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
 rawPoint(input.current);rawPoint(input.displacement);byte(input.metadataSeed);byte(input.ownerE0Seed);
 for(const n of [input.physicalB0,input.physicalB4])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Actual signed32 physical fields required');
 const requested:NativeRawInt3=[(input.current[0]+input.displacement[0])|0,(input.current[1]+input.displacement[1])|0,(input.current[2]+input.displacement[2])|0];
 const point=nativeArthurFiveMapCorePointResult({positionRaw:requested},geometry);
 if(point.status==='unsupported')return point;
 let candidate:NativeRawInt3=[...requested],route:'accepted'|'search'='accepted';
 if(!point.accepted){
  const searchAdmission:NativeFlashOptimizedSearchAdmission={selectedOptimizedWrapperPointRejected:true,selectedFlushOptimization16a:true,zeroRadiusAndInitialized4000Ratio2000Cap:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true};
  const search=nativeFlashOptimizedDestinationSearchPrepared({current:input.current,requested},p=>nativeArthurFiveMapCoreProjection(p,geometry),searchAdmission);
  if(search.status==='unsupported')return search;
  if(!search.success){
   const resolved=fallback({current:[...input.current],displacement:[...input.displacement]});
   if(resolved.status==='unsupported')return resolved;
   rawPoint(resolved.positionRaw);byte(resolved.metadata);byte(resolved.ownerE0);
   return{status:'resolved' as const,route:'fallback' as const,positionRaw:resolved.positionRaw,metadata:resolved.metadata,ownerE0:resolved.ownerE0,groundCallbackInvoked:false,actorPositionCommitted:false as const};
  }
  candidate=search.positionRaw;route='search';
 }
 const ground=nativeFlashOuterGroundOutputPrepared({point:candidate,metadataSeed:input.metadataSeed},geometry);
 if(ground.status==='unsupported')return ground;
 // Original2388ff0/2389024 writes height+B4, with ADDW wrapping. No max.
 candidate=[candidate[0],(ground.height+input.physicalB4)|0,candidate[2]];
 return{status:'resolved' as const,route,positionRaw:candidate,metadata:ground.metadata,ownerE0:input.ownerE0Seed,groundCallbackInvoked:true,groundCallbackAccepted:ground.callbackAccepted,actorPositionCommitted:false as const};
}
