export { NATIVE_PARTICLE_CAMERA_FRAME_PROOF } from './native-particle-camera-frame-profile';
import { nativeParticleFloat32Fma as fma, nativeParticleRsqrtEstimate as estimate } from './native-particle-float32';
const f=Math.fround;
function cross(a:number[],b:number[]) {return [fma(b[2],a[1],f(b[1]*-a[2])),fma(b[0],a[2],f(b[2]*-a[0])),fma(b[1],a[0],f(b[0]*-a[1]))];}
/** Conditional nondegenerate source particle camera inverse, XYZ storage only.
 * Native SIMD fourth lanes are not an affine Matrix4 bottom row and are deliberately omitted. */
export function nativeParticleInverseFrameXYZ(matrix:ArrayLike<number>) {
 if(!matrix||matrix.length!==16)throw new Error('Explicit source matrix storage16 required');
 const m=Array.from(matrix,f);if(m.some(x=>!Number.isFinite(x)))throw new Error('Finite source matrix required');
 const cols=[m.slice(0,3),m.slice(4,7),m.slice(8,11)];
 const sq=cols.map(c=>f(f(f(c[0]*c[0])+f(c[1]*c[1]))+f(c[2]*c[2])));
 const n=f(f(f(sq[0]+sq[1])+sq[2])*0.33333298563957214);
 if(n<1.0000000031710769e-30)throw new Error('Nondegenerate source frame required');
 const factor=f(estimate(n)*1.0019569396972656),normalized=cols.map(c=>c.map(x=>f(x*factor)));
 const rows=[cross(normalized[1],normalized[2]),cross(normalized[2],normalized[0]),cross(normalized[0],normalized[1])];
 const products=normalized[0].map((x,i)=>f(x*rows[0][i])),det=f(f(products[0]+products[1])+products[2]);
 if(Math.abs(det)<=9.999999974752427e-7)throw new Error('Source fallback inverse branch not supported');
 const reciprocal=f(1/det),inverseColumns=[0,1,2].map(j=>rows.map(row=>f(f(row[j]*reciprocal)*factor)));
 const translation=[0,1,2].map(i=>fma(-inverseColumns[0][i],m[12],fma(-inverseColumns[1][i],m[13],f(inverseColumns[2][i]*-m[14]))));
 return {columns:inverseColumns,translation,sourceOpaqueFourthLanesOmitted:true as const};
}
