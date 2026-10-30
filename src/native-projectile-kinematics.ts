import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
export const NATIVE_PROJECTILE_KINEMATICS_SOURCE={
  proofSha256:'54222cdfaafac67910bd66620bc31a800cb0932510ee7a6457e2fc8375c0144b',
  trajectorySha256:'c60ace737a148aa28a99a188185cc2cd6494de2739c2bf8ca23642ba81a4a489',
  scope:'Conditional no-cap scalar/direction request, same coordinate tags, prepared direction supplied by caller. Spawn branch, collision correction and active scheduling remain separate.'
} as const;
function int32(value:number,label:string){
  if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${label} must be signed32 integer`);
  return value;
}
function within64(value:bigint){
  if(BigInt.asIntN(64,value)!==value)throw new RangeError('Signed64 overflow outside ordinary projectile subset');
  return value;
}
/** Selected22cd580 accelerated and22cd560 constant-speed consumers. Velocity
 * update wraps MUL W; distance retains both signed64 truncation stages. */
export function nativeProjectileNoCapScalar(velocityRaw:number,accelerationRaw:number,deltaMs:number){
  const v=int32(velocityRaw,'velocityRaw'),a=int32(accelerationRaw,'accelerationRaw'),dt=int32(deltaMs,'deltaMs');
  if(dt<0)throw new RangeError('Nonnegative action delta required');
  if(a===0)return{velocityAfter:v,distance:Math.trunc(Math.imul(v,dt)/1000)|0};
  const velocityAfter=(v+Math.trunc(Math.imul(a,dt)/1000))|0;
  const t=BigInt(dt),quadratic=within64(BigInt(a)*t*t);
  const total=within64(BigInt(v)*t+quadratic/2000n);
  return{velocityAfter,distance:Number(BigInt.asIntN(32,total/1000n))};
}
/** Raw candidate only. Native collision/receiver adjustments and different
 * coordinate cells are outside this same-tag integer request. */
export function nativeProjectileNoCapStep(position:NativeRawPoint,direction:NativeRawPoint,velocityRaw:number,accelerationRaw:number,deltaMs:number){
  const scalar=nativeProjectileNoCapScalar(velocityRaw,accelerationRaw,deltaMs);
  const displacement=nativeDirectionDisplacementRaw(direction,scalar.distance);
  return{...scalar,displacement,position:{x:(int32(position.x,'position.x')+displacement.x)|0,
    y:(int32(position.y,'position.y')+displacement.y)|0,z:(int32(position.z,'position.z')+displacement.z)|0}};
}
