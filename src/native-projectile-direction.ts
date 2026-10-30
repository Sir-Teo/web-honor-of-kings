import {nativeDirectionDisplacementRaw,type NativeRawPoint}from'./native-movement';
export const NATIVE_PROJECTILE_DIRECTION_SOURCE={
  proofSha256:'f41cd08b6a27fc018b2f2c987169a03692c0ded5859bf2b8e44fe38287134423',
  resolvedRootPositionKind:2,activeRootKindObserved:false,
  scope:'Caller-supplied resolved target, standard fresh context, MoveType1 unchanged defaults. Optional nav-height supplied explicitly; no native input conversion, actor homing or constant-ray claim.'
}as const;
function point(p:NativeRawPoint){
  for(const n of[p.x,p.y,p.z])if(!Number.isInteger(n)||n < -2147483648||n > 2147483647)throw new RangeError('Signed32 direction vector required');return p;
}
/** Ordinary normalization4334eb8 has the same scaled integer sqrt/rounding
 * as4334f84 within this positive norm domain. Extreme wrapped norms excluded. */
export function nativeProjectileNormalize1000(vector:NativeRawPoint):NativeRawPoint{
  point(vector);const squared=[vector.x,vector.y,vector.z].reduce((sum,n)=>sum+(BigInt(n)<<7n)**2n,0n);
  if(squared>2147483647n**2n)throw new RangeError('Direction norm outside ordinary positive signed32 subset');
  return nativeDirectionDisplacementRaw(vector,1000);
}
/** Snapshot once at movement enter. Q uses N*k with no additional /1000;
 * a successful nav query replaces only Q.y. Undefined means no replacement. */
export function nativePrepareProjectileDestination(enterPosition:NativeRawPoint,resolvedTarget:NativeRawPoint,velocityRaw:number,eventLengthMs:number,navHeightRaw?:number){
  const p=point(enterPosition),t=point(resolvedTarget);
  point({x:velocityRaw,y:eventLengthMs,z:navHeightRaw??0});
  if(eventLengthMs<0)throw new RangeError('Nonnegative event length required');
  const normal=nativeProjectileNormalize1000({x:(t.x-p.x)|0,y:0,z:(t.z-p.z)|0});
  const projectionScale=Math.trunc(Math.imul(velocityRaw,eventLengthMs)/1000)|0;
  const destination={x:(p.x+Math.imul(normal.x,projectionScale))|0,y:navHeightRaw??p.y,z:(p.z+Math.imul(normal.z,projectionScale))|0};
  return{normal,projectionScale,destination,targetSnapshot:{...t}};
}
export function nativeProjectileDirectionToStoredDestination(destination:NativeRawPoint,current:NativeRawPoint):NativeRawPoint{
  point(destination);point(current);return{x:(destination.x-current.x)|0,y:(destination.y-current.y)|0,z:(destination.z-current.z)|0};
}
