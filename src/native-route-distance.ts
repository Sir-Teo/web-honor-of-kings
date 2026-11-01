import {nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';
const i64=(value:bigint)=>BigInt.asIntN(64,value);
const i32=(value:bigint)=>Number(BigInt.asIntN(32,value));

/** Original4350ff0/43510ec in a common frame. The projection fraction uses XZ;
 * all three coordinates interpolate with signed nearest rounding. Inputs are
 * int32 raw points. This preserves the source's32/64-bit arithmetic wraps. */
export function nativeRouteProjectionRaw(position:NativeRawPoint,previous:NativeRawPoint,current:NativeRawPoint):NativeRawPoint{
  const dx=(current.x-previous.x)|0,dz=(current.z-previous.z)|0;
  const px=(position.x-previous.x)|0,pz=(position.z-previous.z)|0;
  const numerator=i64(BigInt(px)*BigInt(dx)+BigInt(pz)*BigInt(dz));
  if(numerator<=0n)return previous;
  const denominator=i64(BigInt(dx)**2n+BigInt(dz)**2n);
  if(numerator>=denominator)return current;
  const half=denominator/2n;
  const component=(a:number,b:number)=>{
    const product=i64(numerator*BigInt((b-a)|0));
    const sign=(product<0n)!==(denominator<0n)?-1n:1n;
    return i32(BigInt(a)+i64(product+sign*half)/denominator);
  };
  return{x:component(previous.x,current.x),y:component(previous.y,current.y),z:component(previous.z,current.z)};
}

/** Arithmetic tail of GetDistanceByRouteWay2d0a5a4. The caller must first run
 * its waypoint getter and supply previous/current AFTER that possible advance.
 * Returns the source int32 floor of3D distance to the XZ-selected projection. */
export function nativeRouteDistanceRaw(position:NativeRawPoint,previous:NativeRawPoint,current:NativeRawPoint):number{
  const closest=nativeRouteProjectionRaw(position,previous,current);
  const dx=(position.x-closest.x)|0,dy=(position.y-closest.y)|0,dz=(position.z-closest.z)|0;
  return i32(nativeFloorSquareRoot64(BigInt(dx)**2n+BigInt(dy)**2n+BigInt(dz)**2n));
}
