import {nativeDirectionDisplacementRaw,nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';
export const NATIVE_S2_ORDINARY_MOTION_SOURCE={proofSha256:'061048b3e784663e093c395a936589ea87657783f582df18f8e662364a7b606b',scope:'Conditional admitted single substep. No flight/pool clock or installed-state claim.'} as const;
/** Caller must establish every source branch; configured distance alone is insufficient. */
export interface NativeS2OrdinaryMotionAdmission {
 effectiveDistanceRaw:10000; effectiveVelocityRaw:14500;
 ordinaryLayout3MoveType2:true; zeroAccelerationAndGravity:true;
 reachDestStop:true; noAdjustSpeed:true; sameCoordinateFrame:true;
 noRelativeOrDynamicFlush:true; noDirectionOrDistanceOverrides:true;
 validPositionReceiverAcceptsRequest:true; noObserverOrExternalStop:true;
 noDeferredCompletionBranch:true;
}
function admit(a:NativeS2OrdinaryMotionAdmission){
 if(a.effectiveDistanceRaw!==10000||a.effectiveVelocityRaw!==14500)throw new RangeError('Unchanged effective S2 fields required');
 for(const key of ['ordinaryLayout3MoveType2','zeroAccelerationAndGravity','reachDestStop','noAdjustSpeed','sameCoordinateFrame','noRelativeOrDynamicFlush','noDirectionOrDistanceOverrides','validPositionReceiverAcceptsRequest','noObserverOrExternalStop','noDeferredCompletionBranch'] as const)if(a[key]!==true)throw new RangeError(`Unproved S2 branch: ${key}`);
}
function point(p:NativeRawPoint){for(const n of [p.x,p.y,p.z])if(!Number.isInteger(n)||n < -2147483648||n>2147483647)throw new RangeError('Signed32 point required');return p;}
function add(p:NativeRawPoint,q:NativeRawPoint){return{x:(p.x+q.x)|0,y:(p.y+q.y)|0,z:(p.z+q.z)|0};}
function subtract(p:NativeRawPoint,q:NativeRawPoint){return{x:(p.x-q.x)|0,y:(p.y-q.y)|0,z:(p.z-q.z)|0};}
function ordinaryDirection(d:NativeRawPoint){point(d);if(d.y!==0||(!d.x&&!d.z))throw new RangeError('Flat nonzero ordinary direction required');const n=[d.x,d.z].reduce((s,x)=>s+(BigInt(x)<<7n)**2n,0n);if(n>2147483647n**2n)throw new RangeError('Outside positive integer norm subset');}
/** Inputs are resolved movement-frame positions/direction, not render coordinates.
 * Entry origin may differ from current; flat subset explicitly requires equal Y. */
export function prepareNativeS2OrdinaryMotion(origin:NativeRawPoint,current:NativeRawPoint,resolvedDirection:NativeRawPoint,admission:NativeS2OrdinaryMotionAdmission){
 admit(admission);point(origin);point(current);ordinaryDirection(resolvedDirection);
 if(origin.y!==current.y)throw new RangeError('Flat entry origin/current Y required');
 const destination=add(origin,nativeDirectionDisplacementRaw(resolvedDirection,10000));
 destination.y=current.y;
 const storedDirection=subtract(destination,current);ordinaryDirection(storedDirection);
 return{destination,storedDirection};
}
/** Source2ef2b2c ordinary substep; caller first checks initial stopped state and
 * supplies the wrapper's split delta. Fixed e8 is preserved between steps. */
export function stepNativeS2OrdinaryMotion(input:{position:NativeRawPoint;destination:NativeRawPoint;storedDirection:NativeRawPoint;deltaMs:number},admission:NativeS2OrdinaryMotionAdmission){
 admit(admission);const p=point(input.position),q=point(input.destination);ordinaryDirection(input.storedDirection);
 if(p.y!==q.y)throw new RangeError('Flat motion subset required');
 if(!Number.isInteger(input.deltaMs)||input.deltaMs<0||input.deltaMs>858)throw new RangeError('Caller-owned admitted event delta0..858 required');
 const scalar=nativeProjectileNoCapScalar(14500,0,input.deltaMs).distance;
 const remaining=subtract(q,p);const squared=BigInt(remaining.x)**2n+BigInt(remaining.z)**2n;
 if(squared>9223372036854775807n)throw new RangeError('Remaining norm overflow outside ordinary subset');
 const reached=BigInt(scalar)**2n>=squared;
 return{position:reached?{...q}:add(p,nativeDirectionDisplacementRaw(input.storedDirection,scalar)),movementStopped:reached,
 travelAccountedRaw:reached?Number(nativeFloorSquareRoot64(squared)):scalar};
}
