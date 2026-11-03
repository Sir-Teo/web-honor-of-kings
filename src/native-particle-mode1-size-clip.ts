import { nativeParticleFloat32Fma as fma } from './native-particle-float32';
export { NATIVE_PARTICLE_MODE1_SIZE_CLIP_PROOF } from './native-particle-mode1-size-clip-profile';
const f=Math.fround;
function finite(value:number){const x=f(value);if(!Number.isFinite(x))throw new Error('Finite float32 source clipping inputs required');return x;}
/** Shared ordinary particle base-view depth staging15E9078. Preserve the
 * source productY/FMAx/FMAz order; a generic matrix multiply differs. */
export function nativeParticlePreparedDepth(worldToCamera:ArrayLike<number>,simulationToWorld:ArrayLike<number>,position:ArrayLike<number>){
 const matrix=(input:ArrayLike<number>)=>{
  if(!input||input.length!==16)throw new Error('Prepared affine particle matrix required');
  const m=Array.from(input,finite);if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)throw new Error('Prepared affine particle matrix required');return m;
 };
 if(!position||position.length!==3)throw new Error('Prepared particle position required');
 const v=matrix(worldToCamera),m=matrix(simulationToWorld),p=Array.from(position,finite);
 const coefficients=[0,1,2,3].map(j=>{const o=j*4,x=fma(v[10],m[o+2],fma(v[2],m[o],f(v[6]*m[o+1])));return j===3?f(x+v[14]):x;});
 const depth=f(fma(p[2],coefficients[2],fma(p[0],coefficients[0],f(p[1]*coefficients[1])))+coefficients[3]);
 return{coefficients,depth};
}
/** Original perspective branch. Width is the prepared native far-plane horizontal sample distance. */
export function nativeParticlePerspectiveSizeClipCoefficients(input:{minimumParticleSize:number;maximumParticleSize:number;worldWidthAtFar:number;farClip:number;orthographic:false}){
 if(!input||input.orthographic!==false)throw new Error('Explicit perspective source branch required');
 const min=finite(input.minimumParticleSize),max=finite(input.maximumParticleSize),width=finite(input.worldWidthAtFar),far=finite(input.farClip);
 if(min<0||max<0||width<=0||far<=0)throw new Error('Nonnegative particle bounds and positive prepared width/far required');
 return [f(f(min*-width)/far),f(f(max*-width)/far),0,0] as const;
}
/** Exact ordinary mode1 clipping radius. Prepared depth is source RenderData+e0 dot position. */
export function nativeParticleMode1HalfSize(input:{sizeX:number;sizeY:number;depthDot:number;coefficients:ArrayLike<number>;rawGuard:number}){
 if(!input||!input.coefficients||input.coefficients.length!==4)throw new Error('Explicit four source clipping coefficients required');
 const x=finite(input.sizeX),y=finite(input.sizeY),depth=finite(input.depthDot),guard=finite(input.rawGuard),c=Array.from(input.coefficients,finite);
 if(x<0||y<0)throw new Error('Nonnegative source particle sizes required');
 const size=Math.max(x,y,9.999999974752427e-7),lower=fma(depth,c[0],c[2]),upper=fma(depth,c[1],c[3]);
 let radius=lower>=0?f(Math.max(size,lower)*.5):0;
 if(upper>=0)radius=Math.min(radius,f(upper*.5));
 const ratio=f(radius/size),visible=guard<100;
 return {ratio,halfSizeX:visible?f(x*ratio):0,halfSizeY:visible?f(y*ratio):0,sourceGuardVisible:visible,
  inactive:visible&&ratio===.5,preparedDepth:depth,selectedCameraObserved:false as const};
}
