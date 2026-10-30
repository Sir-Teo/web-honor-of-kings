import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import {prepareNativeS2OrdinaryMotion,stepNativeS2OrdinaryMotion,type NativeS2OrdinaryMotionAdmission} from './native-angela-s2-ordinary-motion';
import {composeNativeS2BulletUpdate,nativeS2DependentResult3,type NativeS2ResultFlags,type NativeS2UpdateCall} from './native-angela-s2-update-order';
import type {NativeRawPoint} from './native-movement';
export const NATIVE_S2_FLIGHT_SOURCE={proofSha256:'69e2e911748fb075d88cb18a0de5efb65d1f64a7d618427571cca52d75a6c4fc',rootSpawnAuthoredMs:200,eventEndInclusiveMs:858,objectAuthoredEndMs:900,childDeclaredEndMs:4358,poolClock:null,missileDeletionClock:null} as const;
export interface NativeS2FlightAdmission extends NativeS2OrdinaryMotionAdmission {
 selectedOriginalDefault142:true; originalImmediateTickExecuted:true;
 ordinaryUnpausedUnitySpeedAction:true; spawnContextOverride:false;
 freshOriginalComponents:true; noExternalTrackStop:true;
}
export interface NativeS2FlightState {
 position:NativeRawPoint;destination:NativeRawPoint;storedDirection:NativeRawPoint;
 childActionMs:number;previousMovementRelativeMs:number;eventLeft:boolean;
 flags:NativeS2ResultFlags;travelAccountedRaw:number;
}
export type NativeS2MidpointQuery=(input:{position:NativeRawPoint;relativeMs:number;flags:NativeS2ResultFlags})=>{hitAcceptedByte:number;eliminationByte:number};
function admit(a:NativeS2FlightAdmission){for(const k of ['selectedOriginalDefault142','originalImmediateTickExecuted','ordinaryUnpausedUnitySpeedAction','freshOriginalComponents','noExternalTrackStop'] as const)if(a[k]!==true)throw new RangeError(`Unproved S2 flight branch: ${k}`);if(a.spawnContextOverride!==false)throw new RangeError('Source ordinary spawn context required');}
function time(n:number,max:number){if(!Number.isInteger(n)||n<0||n>max)throw new RangeError('Admitted integer action clock required');}
/** Caller provides source-resolved root dispatch time and initial frame delta.
 * Native immediate start advances child by this delta; root−200 is not used.
 * Ordinary first-update subset here requires initial child delta<=858. */
export function startNativeS2Flight(input:{rootActionMsAtDispatch:number;initialChildFrameDeltaMs:number;parentPosition:NativeRawPoint;parentForward:NativeRawPoint;resolvedBulletDirection:NativeRawPoint},admission:NativeS2FlightAdmission,query:NativeS2MidpointQuery){
 admit(admission);time(input.rootActionMsAtDispatch,1000);if(input.rootActionMsAtDispatch<200)throw new RangeError('Root SpawnBullet authored200 not reached');time(input.initialChildFrameDeltaMs,858);
 const spawned=nativeOrdinarySpawnRaw(input.parentPosition,input.parentForward,{x:0,y:1000,z:0},false);
 const prepared=prepareNativeS2OrdinaryMotion(spawned.position,spawned.position,input.resolvedBulletDirection,admission);
 const initial:NativeS2FlightState={position:spawned.position,...prepared,childActionMs:0,previousMovementRelativeMs:0,eventLeft:false,flags:{movementStopped:false,hitAcceptedByte:0,eliminationByte:0},travelAccountedRaw:0};
 return advanceNativeS2Flight(initial,input.initialChildFrameDeltaMs,admission,query);
}
/** One caller-admitted child action update. Hit callback runs only at the source
 * midpoint, including after first-substep arrival when a remainder exists.
 * Emits dependency; does not process condition tracks, delete actors or spawn pool. */
export function advanceNativeS2Flight(previous:NativeS2FlightState,childActionMs:number,admission:NativeS2FlightAdmission,query:NativeS2MidpointQuery){
 admit(admission);time(childActionMs,4358);time(previous.childActionMs,4358);if(childActionMs<previous.childActionMs)throw new RangeError('Monotonic child clock required');
 let state:NativeS2FlightState={...previous,position:{...previous.position},flags:{...previous.flags},childActionMs};
 if(state.eventLeft||childActionMs>858){const leftNow=!state.eventLeft;state.eventLeft=true;return{state,calls:[] as NativeS2UpdateCall[],leftNow,dependentResult:nativeS2DependentResult3(state.flags),stopGateLatched:false,lifetimeEffect:'external-condition-and-object-lifecycle' as const};}
 let movementClock=previous.previousMovementRelativeMs;
 const motionResults:{movementStoppedAfter:boolean}[]=[],actualCalls:NativeS2UpdateCall[]=[];
 let hitResult:{hitAcceptedByte:number;eliminationByte:number}|undefined;
 const stopped=()=>state.flags.movementStopped||state.flags.hitAcceptedByte!==0||state.flags.eliminationByte!==0;
 if(!stopped())for(let passes=2;passes>=1;passes--){
  const delta=childActionMs-movementClock,step=Math.trunc(delta/passes),remaining=delta-step;movementClock+=step;
  const result=stepNativeS2OrdinaryMotion({...state,deltaMs:step},admission);state={...state,position:result.position,travelAccountedRaw:(state.travelAccountedRaw+result.travelAccountedRaw)|0,flags:{...state.flags,movementStopped:result.movementStopped}};
  motionResults.push({movementStoppedAfter:result.movementStopped});actualCalls.push({kind:'motion',deltaMs:step,movementRelativeMs:movementClock});
  if(remaining<1)break;
  hitResult=query({position:{...state.position},relativeMs:movementClock,flags:{...state.flags}});actualCalls.push({kind:'hit',relativeMs:movementClock});state.flags={...state.flags,...hitResult};
  if(stopped())break;
 }
 const ordered=composeNativeS2BulletUpdate({previousMovementRelativeMs:previous.previousMovementRelativeMs,relativeMs:childActionMs,motionTargetValid:true,initial:previous.flags,motionResults,hitResult});
 if(JSON.stringify(actualCalls)!==JSON.stringify(ordered.calls))throw new Error('Source composition call-order mismatch');
 state.previousMovementRelativeMs=ordered.previousMovementRelativeMs;state.flags=ordered.flags;
 return{state,calls:ordered.calls,leftNow:false,dependentResult:ordered.dependentResult,stopGateLatched:ordered.stopGateLatched,lifetimeEffect:'external-condition-and-object-lifecycle' as const};
}
