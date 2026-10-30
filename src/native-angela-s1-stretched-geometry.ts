import { nativeParticleFloat32Fma as fma, nativeParticleRsqrtEstimate as estimate } from './native-particle-float32';
import { NATIVE_ANGELA_S1_STRETCHED_GEOMETRY_PROFILE as profile } from './native-angela-s1-stretched-geometry-profile';
const f=Math.fround;
const threshold=1.0000000031710769e-30;
const estimateBias=1.0019569396972656;
function point(v:ArrayLike<number>) {
 if (!v||v.length!==3) throw new Error('Explicit prepared three-component input required');
 const a=Array.from(v,f);
 if(a.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12||(x!==0&&Math.abs(x)<2**-126)))throw new Error('Ordinary finite float32 inputs required');
 return a;
}
function refinedInverse(n:number) {
 let r=estimate(n);
 r=f(r*f(fma(-f(n*r),r,3)*.5));
 r=f(r*f(fma(-f(n*r),r,3)*.5));
 return r;
}
/** Exact final source cutout position stage from explicitly prepared head/tail/half-width values. */
export function nativeParticleMode1CutoutPositions(input:{head:ArrayLike<number>;tail:ArrayLike<number>;halfWidth:ArrayLike<number>},coordinates:'unity-native'|'reflected-x') {
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit coordinate output required');
 const head=point(input.head),tail=point(input.tail),width=point(input.halfWidth),delta=tail.map((x,i)=>f(x-head[i]));
 const order=[0,1,2,3,0,3,4,5,0,5,6,7],out:number[]=[];
 for(const j of order) {
  const x=f(f(profile.cutoutUv[j*2])-.5),y=f(f(profile.cutoutUv[j*2+1])-.5);
  // Original source retains these products/adds; simplifying to UV interpolation changes rounding.
  const v=f(f(y+0)+0),u=f(f(f(y*0)-x)-.5),twiceV=f(v+v);
  for(let k=0;k<3;k++) {
   const a=f(width[k]*twiceV),b=f(delta[k]*u),p=f(head[k]+f(a-b));
   out.push(coordinates==='reflected-x'&&k===0?-p:p);
  }
 }
 return new Float32Array(out);
}
/** Prepared unit identity camera/emitter working frame only; not a general native camera/cache producer.
 * Birth/current velocity/LOD and transform into a selected world frame remain caller-owned. */
/** Selected source segment: half-width is separately clipped; source tail length is not. */
export function prepareNativeAngelaS1StretchedSegment(input:{position:ArrayLike<number>;velocity:ArrayLike<number>;sourcePreparedHalfSizeX:number},coordinates:'unity-native'|'reflected-x') {
 if(!input||!Number.isFinite(Math.fround(input.sourcePreparedHalfSizeX))||input.sourcePreparedHalfSizeX<0)throw new Error('Explicit finite nonnegative source half-width required');
 const sourceHalfWidth=Math.fround(input.sourcePreparedHalfSizeX);
 const head=point(input.position),v=point(input.velocity);
 const norm=fma(v[0],v[0],fma(v[1],v[1],f(v[2]*v[2])));
 let factor=0;
 if(norm>threshold)factor=f(f(profile.size*profile.lengthScale)*f(estimate(norm)*estimateBias));
 const tail=head.map((x,i)=>f(x-f(v[i]*factor)));
 // Source non-freeform perspective-facing width in the prepared camera plane.
 const a=fma(tail[2],head[0],f(tail[0]*-head[2]));
 const b=fma(tail[1],head[2],f(tail[2]*-head[1]));
 const widthNorm=fma(b,b,f(a*a));
 let width=[0,0,0];
 if(widthNorm>threshold) {
  const inv=refinedInverse(widthNorm),halfSize=sourceHalfWidth;
  width=[f(f(b*inv)*halfSize),f(f(a*inv)*halfSize),0];
 }
 return {head,tail,halfWidth:width,positions:nativeParticleMode1CutoutPositions({head,tail,halfWidth:width},coordinates),coordinates,
  frame:'explicit-prepared-native-working-frame' as const,selectedCameraPreparationAdmitted:false as const,particleSimulation:false as const,activeNativeLODObserved:false as const,
  proof:{url:profile.proofUrl,sha256:profile.proofSha256}};
}

export function prepareNativeAngelaS1StretchedGeometry(input:{position:ArrayLike<number>;velocity:ArrayLike<number>;preparedIdentityWorkingFrame:true;nativeSizeClampInactive:true;rawParticleGuard3c8:0},coordinates:'unity-native'|'reflected-x') {
 if(!input||input.preparedIdentityWorkingFrame!==true||input.nativeSizeClampInactive!==true||input.rawParticleGuard3c8!==0)throw new Error('Explicit identity native working frame, inactive size clamp and zero guard required');
 return prepareNativeAngelaS1StretchedSegment({position:input.position,velocity:input.velocity,sourcePreparedHalfSizeX:Math.fround(profile.size*.5)},coordinates);
}

/** Original16-bit quad index-writer prefix for the selected three cutout groups. */
export function nativeAngelaS1CutoutIndices() { return new Uint16Array(profile.indices); }

/** Source cutout staging/default interleaver UV0: identity footer flip/scale/offset. */
export function nativeAngelaS1CutoutUvs() { return new Float32Array([0,1,2,3,0,3,4,5,0,5,6,7].flatMap(i=>[profile.cutoutUv[i*2],profile.cutoutUv[i*2+1]])); }
