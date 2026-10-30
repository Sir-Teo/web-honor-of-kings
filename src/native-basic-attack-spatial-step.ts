import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';
import {NATIVE_ORDINARY_BASIC_ATTACK_INPUTS} from './native-basic-attack-profile';
export const NATIVE_BASIC_ATTACK_SPATIAL_STEP_SOURCE={url:'/reference/native-combat/basic-attack-spatial-step.json',sha256:'489c5fb462ee3f4cf85e50ef4fb54279adcd273172830ea7e6d35cd5bba09c60',codeVersion:'12.1.1.6'} as const;
export interface NativeBasicSpatialStepInput {
 skillId:14200|16900;
 positionRaw:NativeRawPoint;
 /** Includes the source destination adjustment. Target physical position alone is insufficient. */
 resolvedDestinationRaw:NativeRawPoint;
 deltaActionMs:number;
 ordinaryMoveTypeZeroGravityZero:true;
 sourceDestinationProducerResolved:true;
 sameCellZeroInteger:true;
 noRuntimeMovementOverrides:true;
 targetStillValid:true;
}
const integer=(v:number)=>{if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 source integer required');return v;};
const point=(v:NativeRawPoint)=>({x:integer(v.x),y:integer(v.y),z:integer(v.z)});
/** Default gravity0 uses XYZ normalization, although arrival checks XZ only.
 * Returns a requested point before receiver corrections, never a damage admission. */
export function nativeOrdinaryBasicSpatialStep(input:NativeBasicSpatialStepInput){
 if(input.ordinaryMoveTypeZeroGravityZero!==true||input.sourceDestinationProducerResolved!==true||input.sameCellZeroInteger!==true||input.noRuntimeMovementOverrides!==true||input.targetStillValid!==true)throw new RangeError('Explicit ordinary source-resolved spatial guards required');
 const source=NATIVE_ORDINARY_BASIC_ATTACK_INPUTS[input.skillId];if(!source)throw new RangeError('Only ordinary14200/16900 families admitted');
 const p=point(input.positionRaw),d=point(input.resolvedDestinationRaw),dt=integer(input.deltaActionMs);
 if(dt<0||dt>source.moveWindowMs)throw new RangeError('Delta outside authored movement window');
 const direction={x:(d.x-p.x)|0,y:(d.y-p.y)|0,z:(d.z-p.z)|0};
 const normScaled=(BigInt(direction.x)**2n+BigInt(direction.y)**2n+BigInt(direction.z)**2n)<<14n;
 if(normScaled>0x7fffffffffffffffn)throw new RangeError('Scaled signed64 norm overflow outside admitted spatial subset');
 const scalar=nativeProjectileNoCapScalar(source.velocityRaw,0,dt);if(scalar.distance<0)throw new RangeError('Wrapped negative travel outside admitted subset');
 const arrivalCandidate=BigInt(scalar.distance)**2n>=BigInt(direction.x)**2n+BigInt(direction.z)**2n;
 const displacement=nativeDirectionDisplacementRaw(direction,scalar.distance);
 return{distanceRaw:scalar.distance,arrivalCandidate,damageDispatchAdmitted:false as const,acceptedNativePositionObserved:false as const,
 requestedPositionRaw:arrivalCandidate?d:{x:(p.x+displacement.x)|0,y:(p.y+displacement.y)|0,z:(p.z+displacement.z)|0}};
}
