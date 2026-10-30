import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
import {NATIVE_HOU_YI_PARTICLE_ALPHA_KEYS as keys} from './native-hou-yi-particle-color-profile';
export {NATIVE_HOU_YI_PARTICLE_COLOR_SOURCE} from './native-hou-yi-particle-color-profile';
export type NativeHouYiPreparedColorAdmission={originalLod4Gradient:true;nativeKeyStoragePrepared:true;remainingAndInitialLifetimePrepared:true;singleGradientNoOverrides:true};
/** Conditional original ColorModule arithmetic; does not establish the serialized loader, birth/update age or live instance. */
export function nativeHouYiPreparedParticleColor(remainingLifetime:number,initialLifetime:number,inputPackedRgba:number,admission:NativeHouYiPreparedColorAdmission){
 if(!admission||admission.originalLod4Gradient!==true||admission.nativeKeyStoragePrepared!==true||admission.remainingAndInitialLifetimePrepared!==true||admission.singleGradientNoOverrides!==true)throw new Error('Explicit prepared native gradient/lifetime admission required');
 const f=Math.fround;if(!Number.isFinite(remainingLifetime)||!Number.isFinite(initialLifetime)||initialLifetime<0||!Number.isInteger(inputPackedRgba)||inputPackedRgba<0||inputPackedRgba>0xffffffff)throw new Error('Finite source lifetime and uint32 packed RGBA required');
 const remaining=f(remainingLifetime),initial=f(initialLifetime),age=initial===0?0:Math.max(f(f(initial-remaining)/initial),0),t=Math.min(keys[2][0],Math.max(keys[0][0],f(age*65535)));
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const [a,av]=keys[i],[b,bv]=keys[i+1],ratio=Math.min(f(f(t-a)/f(Math.max(b-a,9.999999974752427e-7))),1),alpha=fma(f(bv-av),ratio,av),alphaByte=Math.trunc(f(f(Math.max(0,Math.min(1,alpha))*255)+.5));
 let word=0;const rgbaBytes:number[]=[];for(let lane=0;lane<4;lane++){const input=(inputPackedRgba>>>(8*lane))&255,g=lane===3?alphaByte:255,v=(input*(g+1))>>>8;rgbaBytes.push(v);word=(word|(v<<(8*lane)))>>>0;}
 return {packedRgba:word,rgbaBytes,normalizedAge:age,gradientAlpha:alpha,liveParticleObserved:false as const,serializedGradientInstallerResolved:false as const};
}
