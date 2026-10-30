import { nativeParticleFloat32Fma as fma } from './native-particle-float32';
import { nativeParticleInverseFrameXYZ } from './native-particle-camera-frame';
import { nativeParticleMode1HalfSize } from './native-particle-mode1-size-clip';
import { prepareNativeAngelaS1StretchedSegment, nativeParticleMode1CutoutPositions, nativeAngelaS1CutoutIndices, nativeAngelaS1CutoutUvs } from './native-angela-s1-stretched-geometry';
import { NATIVE_ANGELA_S1_WORLD_GEOMETRY_PROOF as proof } from './native-angela-s1-world-geometry-profile';
export { NATIVE_ANGELA_S1_WORLD_GEOMETRY_PROOF } from './native-angela-s1-world-geometry-profile';
const f=Math.fround;
function values(v:ArrayLike<number>,n:number){if(!v||v.length!==n)throw new Error(`Explicit prepared source input[${n}] required`);const a=Array.from(v,f);if(a.some(x=>!Number.isFinite(x)||Math.abs(x)>1e8))throw new Error('Ordinary finite prepared source values required');return a;}
function matrix(v:ArrayLike<number>){const m=values(v,16);if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)throw new Error('Prepared source affine input required');return m;}
const columns=(m:number[])=>[m.slice(0,3),m.slice(4,7),m.slice(8,11)];
const linear=(c:number[][],v:number[])=>[0,1,2].map(i=>fma(c[0][i],v[0],fma(c[1][i],v[1],f(c[2][i]*v[2]))));
const point=(c:number[][],t:number[],v:number[])=>[0,1,2].map(i=>fma(c[0][i],v[0],fma(c[1][i],v[1],fma(c[2][i],v[2],t[i]))));
/** Exact conditional CPU geometry from prepared native camera/cache and current particle values.
 * It constructs no emitter/cache, simulates no particle and observes no selected native LOD. */
export function prepareNativeAngelaS1WorldGeometry(input:{worldToCamera:ArrayLike<number>;simulationToWorld:ArrayLike<number>;position:ArrayLike<number>;velocity:ArrayLike<number>;sizeClipCoefficients:ArrayLike<number>;sourceCacheScale154:ArrayLike<number>;ordinaryBaseViewEqualsEffective:true;rawParticleGuard3c8:number},coordinates:'unity-native'|'reflected-x') {
 if(!input||input.ordinaryBaseViewEqualsEffective!==true)throw new Error('Explicit ordinary equal-base-view source profile required');
 const rawGuard=f(input.rawParticleGuard3c8);if(!Number.isFinite(rawGuard))throw new Error('Explicit finite raw particle guard required');
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit coordinate output required');
 const scale=values(input.sourceCacheScale154,3);if(scale.some(x=>x!==1))throw new Error('Selected source scale154unit profile required');
 const v=matrix(input.worldToCamera),m=matrix(input.simulationToWorld),p=values(input.position,3),velocity=values(input.velocity,3),clipCoefficients=values(input.sizeClipCoefficients,4);
 // Separate source base-view depth row. Its arithmetic order differs from a generic Matrix4 multiply.
 const depthCoefficients=[0,1,2,3].map(j=>{const o=j*4,x=fma(v[10],m[o+2],fma(v[2],m[o],f(v[6]*m[o+1])));return j===3?f(x+v[14]):x;});
 const depthDot=f(fma(p[2],depthCoefficients[2],fma(p[0],depthCoefficients[0],f(p[1]*depthCoefficients[1])))+depthCoefficients[3]);
 const clip=nativeParticleMode1HalfSize({sizeX:.8500000238418579,sizeY:.8500000238418579,depthDot,coefficients:clipCoefficients,rawGuard});
 const c=nativeParticleInverseFrameXYZ(v);
 // Fourth SIMD storage lanes are opaque. The next source inverse consumes XYZ only.
 const cStorage=[...c.columns.flatMap(col=>[...col,0]),...c.translation,0],d=nativeParticleInverseFrameXYZ(cStorage);
 const mc=columns(m),vc=columns(v),worldHead=point(mc,m.slice(12,15),p),cameraHead=point(d.columns,d.translation,worldHead);
 // Native velocity uses original V*M, while position uses the inverse-of-inverse D. Preserve both.
 const vm=mc.map(col=>linear(vc,col)),cameraVelocity=linear(vm,velocity);
 const stage=prepareNativeAngelaS1StretchedSegment({position:cameraHead,velocity:cameraVelocity,sourcePreparedHalfSizeX:clip.halfSizeX},'unity-native');
 const worldTail=point(c.columns,c.translation,stage.tail),halfWidth=[0,1,2].map(i=>fma(c.columns[1][i],stage.halfWidth[1],f(c.columns[0][i]*stage.halfWidth[0])));
 return {positions:nativeParticleMode1CutoutPositions({head:worldHead,tail:worldTail,halfWidth},coordinates),indices:nativeAngelaS1CutoutIndices(),uvs:nativeAngelaS1CutoutUvs(),
  head:worldHead,tail:worldTail,halfWidth,cameraHead,cameraVelocity,cameraTail:stage.tail,depthCoefficients,depthDot,clipRatio:clip.ratio,halfSizeX:clip.halfSizeX,sourceGuardVisible:clip.sourceGuardVisible,coordinates,
  proof,preparedOrdinaryWorldGeometry:true as const,requiredSourceObjectToWorld:'identity' as const,particleSimulation:false as const,selectedActiveCameraObserved:false as const,activeNativeLODObserved:false as const};
}
