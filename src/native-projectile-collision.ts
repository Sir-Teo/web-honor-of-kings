import {NATIVE_PROJECTILE_COLLISION_SOURCE as source} from './native-projectile-collision-profile';

export interface NativeHorizontalPointRaw {x:number;z:number}
export interface NativeAngelaS1Box2D {
  boxCenterRaw:NativeHorizontalPointRaw;
  rightAxisRaw:NativeHorizontalPointRaw;
  forwardAxisRaw:NativeHorizontalPointRaw;
}
export interface NativeAngelaS1BoxSphere2DInput extends NativeAngelaS1Box2D {
  sphereCenterRaw:NativeHorizontalPointRaw;
  /** Caller-admitted effective sphere radius, or an explicitly separate browser configuration choice. */
  effectiveSphereRadiusRaw:number;
}
function int32(value:number,name:string){
  if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${name} must be signed32 integer`);
  return value;
}
function point(value:NativeHorizontalPointRaw,name:string){int32(value.x,`${name}.x`);int32(value.z,`${name}.z`);}
function box(value:NativeAngelaS1Box2D){
  point(value.boxCenterRaw,'boxCenterRaw');point(value.rightAxisRaw,'rightAxisRaw');point(value.forwardAxisRaw,'forwardAxisRaw');
  const f=value.forwardAxisRaw,r=value.rightAxisRaw;
  const norm=f.x*f.x+f.z*f.z;
  if(Math.abs(f.x)>1000||Math.abs(f.z)>1000||norm<998000||norm>1002000||r.x!==f.z||r.z!==-f.x)throw new RangeError('Ordinary horizontal1000-basis axes with right=(forward.z,-forward.x) required');
}
const i32=(value:bigint)=>BigInt.asIntN(32,value);
const i64=(value:bigint)=>BigInt.asIntN(64,value);
const difference=(a:number,b:number)=>i32(BigInt(a)-BigInt(b));
const squaredSum=(x:bigint,z:bigint)=>i64(x*x+z*z);
function roundedProjection(axis:number,dot:bigint){
  const product=BigInt(axis)*dot;
  return (product+(product<0n?-500000n:500000n))/BigInt(source.closestPointProductDivisor);
}
function closest(value:NativeAngelaS1Box2D,target:NativeHorizontalPointRaw):NativeHorizontalPointRaw{
  const deltaX=difference(target.x,value.boxCenterRaw.x),deltaZ=difference(target.z,value.boxCenterRaw.z);
  const project=(axis:NativeHorizontalPointRaw,half:number)=>{
    const raw=i32(BigInt(axis.x)*deltaX+BigInt(axis.z)*deltaZ),limit=BigInt(half*source.axisBasis);
    return raw>limit?limit:raw < -limit?-limit:raw;
  };
  const rightDot=project(value.rightAxisRaw,source.halfWidthRaw),forwardDot=project(value.forwardAxisRaw,source.halfDepthRaw);
  return {
    x:Number(i32(BigInt(value.boxCenterRaw.x)+roundedProjection(value.rightAxisRaw.x,rightDot)+roundedProjection(value.forwardAxisRaw.x,forwardDot))),
    z:Number(i32(BigInt(value.boxCenterRaw.z)+roundedProjection(value.rightAxisRaw.z,rightDot)+roundedProjection(value.forwardAxisRaw.z,forwardDot))),
  };
}
/** Exact ordinary common-frame closest-point arithmetic, including native integer wrapping/rounding.
 * Caller supplies already-updated source S1 box geometry; this does not normalize axes or transform frames. */
export function nativeAngelaS1BoxClosestPoint2D(value:NativeAngelaS1Box2D,targetRaw:NativeHorizontalPointRaw){
  box(value);point(targetRaw,'targetRaw');return closest(value,targetRaw);
}
/** Source box/sphere current-position 2D narrowphase only. A false result does not implement
 * the native caller's subsequent3D fallback, target filters, scheduling or successful-hit callback. */
export function nativeAngelaS1BoxSphere2D(value:NativeAngelaS1BoxSphere2DInput):boolean{
  box(value);point(value.sphereCenterRaw,'sphereCenterRaw');
  const radius=BigInt(int32(value.effectiveSphereRadiusRaw,'effectiveSphereRadiusRaw'));
  if(radius<0n)throw new RangeError('Effective sphere radius must be nonnegative');
  const bound=i32(radius+BigInt(source.ordinaryBoundRaw));
  const centerDistance=squaredSum(difference(value.boxCenterRaw.x,value.sphereCenterRaw.x),difference(value.boxCenterRaw.z,value.sphereCenterRaw.z));
  if(centerDistance>i64(bound*bound))return false;
  const nearest=closest(value,value.sphereCenterRaw);
  return squaredSum(difference(value.sphereCenterRaw.x,nearest.x),difference(value.sphereCenterRaw.z,nearest.z))<=i64(radius*radius);
}
