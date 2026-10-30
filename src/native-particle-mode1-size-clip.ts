import { nativeParticleFloat32Fma as fma } from './native-particle-float32';
export { NATIVE_PARTICLE_MODE1_SIZE_CLIP_PROOF } from './native-particle-mode1-size-clip-profile';
const f=Math.fround;
function finite(value:number){const x=f(value);if(!Number.isFinite(x))throw new Error('Finite float32 source clipping inputs required');return x;}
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
