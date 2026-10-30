import {nativeDirectionDisplacementRaw,nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';
export const NATIVE_S2_POOL_MOTION_SOURCE={proofSha256:'5583c09ebbe8ec29eda3bc939998cdf923394a1f6d41d8b1ed662fb582f1f60c',scope:'Admitted pool MoveBullet layout0 only; resolved direction/entry pose and event-local clock are caller-owned.'} as const;
/** Caller must establish every source branch; configured distance alone is insufficient. */
export interface NativeS2PoolMotionAdmission {
 effectiveDistanceRaw:3000; effectiveVelocityRaw:1000;
 ordinaryLayout0Target3MoveType2:true; zeroAccelerationAndGravity:true; zeroSpeedLimit:true; noConfusedCompletionOverride:true;
 reachDestStop:true; noAdjustSpeed:true; sameCoordinateFrame:true;
 noRelativeOrDynamicFlush:true; noDirectionOrDistanceOverrides:true;
 validPositionReceiverAcceptsRequest:true; noObserverOrExternalStop:true;
 noDeferredCompletionBranch:true; noReboundOrReceiverCorrection:true; validCurrentActor:true;
}
function admit(a:NativeS2PoolMotionAdmission){
 if(a.effectiveDistanceRaw!==3000||a.effectiveVelocityRaw!==1000)throw new RangeError('Unchanged effective S2 fields required');
 for(const key of ['ordinaryLayout0Target3MoveType2','zeroAccelerationAndGravity','zeroSpeedLimit','noConfusedCompletionOverride','reachDestStop','noAdjustSpeed','sameCoordinateFrame','noRelativeOrDynamicFlush','noDirectionOrDistanceOverrides','validPositionReceiverAcceptsRequest','noObserverOrExternalStop','noDeferredCompletionBranch','noReboundOrReceiverCorrection','validCurrentActor'] as const)if(a[key]!==true)throw new RangeError(`Unproved S2 branch: ${key}`);
}
function point(p:NativeRawPoint){for(const n of [p.x,p.y,p.z])if(!Number.isInteger(n)||n < -2147483648||n>2147483647)throw new RangeError('Signed32 point required');return p;}
function add(p:NativeRawPoint,q:NativeRawPoint){return{x:(p.x+q.x)|0,y:(p.y+q.y)|0,z:(p.z+q.z)|0};}
function subtract(p:NativeRawPoint,q:NativeRawPoint){return{x:(p.x-q.x)|0,y:(p.y-q.y)|0,z:(p.z-q.z)|0};}
function ordinaryDirection(d:NativeRawPoint){point(d);if(d.y!==0||(!d.x&&!d.z))throw new RangeError('Flat nonzero ordinary direction required');const n=[d.x,d.z].reduce((s,x)=>s+(BigInt(x)<<7n)**2n,0n);if(n>2147483647n**2n)throw new RangeError('Outside positive integer norm subset');}

export interface NativeS2PoolMotionState {
 position:NativeRawPoint; destination:NativeRawPoint; storedDirection:NativeRawPoint;
 previousRelativeMs:number; movementStopped:boolean; eventLeft:boolean; travelAccountedRaw:number;
}
/** D is resolved anew by source track14, never inferred from missile direction.
 * P is object3's entry pose in the actual common initialized movement frame. */
export function prepareNativeS2PoolMotion(position:NativeRawPoint,resolvedDirection:NativeRawPoint,admission:NativeS2PoolMotionAdmission):NativeS2PoolMotionState {
 admit(admission);point(position);ordinaryDirection(resolvedDirection);
 const destination=add(position,nativeDirectionDisplacementRaw(resolvedDirection,3000));destination.y=position.y;
 const storedDirection=subtract(destination,position);ordinaryDirection(storedDirection);
 return {position:{...position},destination,storedDirection,previousRelativeMs:0,movementStopped:false,eventLeft:false,travelAccountedRaw:0};
}
/** One actual core invocation; no hit query or BulletTrigger two-pass wrapper. */
export function stepNativeS2PoolMotion(input:{position:NativeRawPoint;destination:NativeRawPoint;storedDirection:NativeRawPoint;deltaMs:number},admission:NativeS2PoolMotionAdmission){
 admit(admission);const p=point(input.position),q=point(input.destination);ordinaryDirection(input.storedDirection);
 if(p.y!==q.y)throw new RangeError('Flat initialized frame required');
 if(!Number.isInteger(input.deltaMs)||input.deltaMs<0||input.deltaMs>3000)throw new RangeError('Admitted delta0..3000 required');
 const scalar=nativeProjectileNoCapScalar(1000,0,input.deltaMs).distance;
 const remaining=subtract(q,p),squared=BigInt(remaining.x)**2n+BigInt(remaining.z)**2n;
 if(squared>9223372036854775807n)throw new RangeError('Outside admitted remaining norm');
 const reached=BigInt(scalar)**2n>=squared;
 return {position:reached?{...q}:add(p,nativeDirectionDisplacementRaw(input.storedDirection,scalar)),movementStopped:reached,travelAccountedRaw:reached?Number(nativeFloorSquareRoot64(squared)):scalar};
}
/** Supplies event-local time, including the first conditional action delta.
 * Crossing duration leaves before update; it never forces a final endpoint.
 * Completion stops movement only, not independent pool hurt tracks17/18. */
export function advanceNativeS2PoolMotion(state:NativeS2PoolMotionState,eventRelativeMs:number,admission:NativeS2PoolMotionAdmission){
 admit(admission);
 if(!Number.isSafeInteger(eventRelativeMs)||eventRelativeMs<state.previousRelativeMs||eventRelativeMs<0)throw new RangeError('Monotone caller-owned event-local clock required');
 if(state.eventLeft||eventRelativeMs>3000)return {state:{...state,eventLeft:true},coreInvoked:false,deltaMs:0};
 if(state.movementStopped)return {state:{...state},coreInvoked:false,deltaMs:0};
 const deltaMs=eventRelativeMs-state.previousRelativeMs;
 const step=stepNativeS2PoolMotion({...state,deltaMs},admission);
 return {state:{...state,...step,travelAccountedRaw:(state.travelAccountedRaw+step.travelAccountedRaw)|0,previousRelativeMs:eventRelativeMs},coreInvoked:true,deltaMs};
}
