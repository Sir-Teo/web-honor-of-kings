import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';
/** Conditional source stage; this does not admit a whole attack/cadence or damage dispatch. */
export const NATIVE_BASIC_ATTACK_CORE_SOURCE={
  url:'/reference/native-combat/basic-attack-core.json',
  sha256:'fbb10d166dd03ec6f90c9636b946d6e8520490c5325822a9f2e0623693909df2',
  codeVersion:'12.1.1.6',
} as const;
export const NATIVE_ORDINARY_BASIC_ATTACK_INPUTS={
  14200:{heroId:142,releaseActionMs:200,childKey:'77a3d7c3c50ba5fe',velocityRaw:12000,accelerationRaw:0,moveWindowMs:4950},
  16900:{heroId:169,releaseActionMs:200,childKey:'08965380daffc8bb',velocityRaw:18000,accelerationRaw:0,moveWindowMs:3000},
} as const;
export interface NativeOrdinaryBasicAttackStepInput {
  skillId:14200|16900;
  /** Explicit source-resolved points; source actor position/height policy is caller-owned. */
  positionRaw:NativeRawPoint;
  destinationRaw:NativeRawPoint;
  deltaActionMs:number;
  ordinaryBaseAction:true;
  sameCoordinateTags:true;
  noRuntimeMovementOverrides:true;
  targetStillValid:true;
}
function integer(v:number,name:string){
  if(!Number.isInteger(v)||v < -2147483648||v > 2147483647)throw new RangeError(`${name} must be signed32 integer`);
  return v;
}
function point(p:NativeRawPoint){return{x:integer(p.x,'x'),y:integer(p.y,'y'),z:integer(p.z,'z')};}
/** Full-template MoveType0, acceleration/speedLimit0, bAdjustSpeedfalse,
 * bReachDestStoptrue, b3DMotionfalse. EqualY further narrows this API so that
 * its flat candidate cannot be mistaken for source height interpolation.
 * Native destination refresh and position receiver corrections are excluded.
 * Do not call dealDamage solely because arrivalCandidate is true. */
export function nativeOrdinaryBasicAttackStep(input:NativeOrdinaryBasicAttackStepInput){
  if(input.ordinaryBaseAction!==true||input.sameCoordinateTags!==true||input.noRuntimeMovementOverrides!==true||input.targetStillValid!==true)
    throw new RangeError('Ordinary basic projectile guards must be explicit and true');
  const source=NATIVE_ORDINARY_BASIC_ATTACK_INPUTS[input.skillId];
  if(!source)throw new RangeError('Only ordinary initial14200/16900 projectile routes are admitted');
  const p=point(input.positionRaw),dest=point(input.destinationRaw),dt=integer(input.deltaActionMs,'deltaActionMs');
  if(dt<0||dt>source.moveWindowMs)throw new RangeError('Delta outside authored movement window');
  if(p.y!==dest.y)throw new RangeError('Prepared equalY flat-ground subset required');
  const direction={x:(dest.x-p.x)|0,y:0,z:(dest.z-p.z)|0};
  const scalar=nativeProjectileNoCapScalar(source.velocityRaw,0,dt);
  if(scalar.distance<0)throw new RangeError('Wrapped negative distance outside ordinary subset');
  const remainingSquared=BigInt(direction.x)**2n+BigInt(direction.z)**2n;
  if(remainingSquared>0x7fffffffffffffffn)throw new RangeError('Signed64 distance overflow outside ordinary subset');
  const arrivalCandidate=BigInt(scalar.distance)**2n>=remainingSquared;
  const displacement=arrivalCandidate?direction:nativeDirectionDisplacementRaw(direction,scalar.distance);
  return{distanceRaw:scalar.distance,arrivalCandidate,damageDispatchAdmitted:false as const,
    positionRaw:arrivalCandidate?dest:{x:(p.x+displacement.x)|0,y:p.y,z:(p.z+displacement.z)|0}};
}
