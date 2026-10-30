import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
/** Exact selected distance table, requiring an already prepared native ray distance. */
export const NATIVE_ANGELA_S1_ATTENUATION_PROOF={url:'/reference/native-combat/angela-s1-attenuation.json',sha256:'0e85d9917eb904539796fc9e5a4a4dcbb3a03935e1da865653f5f67b44d0fd3c'} as const;
const f=Math.fround;
const points=[[0,1,9],[2.3326399326324463,1,2],[10.564452171325684,0.4590293765068054,2],[15.781513214111328,0.21224820613861084,2],[20,0,4]] as const;
const slopes=[[0,0],[0.12147992849349976,0.2704853117465973],[0.19167880713939667,0.12339058518409729],[0.2370518296957016,0.10612410306930542],[0,0]] as const;
/** No browser-position conversion, listener selection, cone/obstruction/occlusion,
 * multi-ray policy or media/bus mixing is performed. Native [ray+24] is supplied. */
export function prepareNativeAngelaS1Attenuation(input:{preparedNativeRayDistance:number;distancePolicy:'explicit-native-ray-scalar';fpcr:0}){
 const d=f(input.preparedNativeRayDistance);
 if(input.distancePolicy!=='explicit-native-ray-scalar'||input.fpcr!==0||!Number.isFinite(d)||d<0)throw new Error('Finite nonnegative prepared native ray distance and FPCR0 required');
 let i=0;while(i<4&&d>=points[i+1][0])i++;
 const p=points[i],s=slopes[i];let factor:number;
 if(p[2]===2){
  const t=f(f(d-p[0])*s[0]);
  factor=fma(f(t*s[1]),f(t-3),p[1]);
 }else factor=fma(f(d-p[0]),s[0],p[1]);
 return {rayFactor30:factor,rayFactor34:factor,rayFactor38:factor,playbackAdmitted:false,liveDistanceObserved:false,finalMix:false} as const;
}
