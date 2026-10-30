import {prepareNativeAngelaS3Alignment2Instance,type NativeAngelaS3Alignment2Inputs} from './native-angela-s3-instance';
import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
import {nativeHouYiPreparedParticleColor,type NativeHouYiPreparedColorAdmission} from './native-hou-yi-particle-color';
import {NATIVE_HOU_YI_PREPARED_VISUAL as source} from './native-hou-yi-prepared-visual-profile';
export {NATIVE_HOU_YI_PREPARED_VISUAL} from './native-hou-yi-prepared-visual-profile';
/** One explicitly prepared particle, not emission or age scheduling. Use once per prepared particle (authored burst count2). */
export function prepareNativeHouYiLod4Particle(input:{cacheAndParticle:NativeAngelaS3Alignment2Inputs;remainingLifetime:number;initialLifetime:number;initialPackedRgba:number;colorAdmission:NativeHouYiPreparedColorAdmission;unchangedPreparedGeometry:true;noExternalScaleCalls:true},coordinates:'unity-native'|'reflected-x'){
 if(input.unchangedPreparedGeometry!==true||input.noExternalScaleCalls!==true||input.cacheAndParticle.particleSize!==Math.fround(source.initialModule.startSize.scalar))throw new Error('Explicit unchanged prepared LOD4 size/geometry/no external scale calls required');
 const instance=prepareNativeAngelaS3Alignment2Instance(input.cacheAndParticle,'unity-native'),m=instance.matrix,f=Math.fround,color=nativeHouYiPreparedParticleColor(input.remainingLifetime,input.initialLifetime,input.initialPackedRgba,input.colorAdmission);
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit output coordinates required');
 const positions=new Float32Array(source.positionNativeUnityPyDecoded.flatMap(p=>[0,1,2].map(row=>{const v=f(m[row+12]+fma(m[row],f(p[0]),fma(m[row+4],f(p[1]),f(m[row+8]*f(p[2])))));return coordinates==='reflected-x'&&row===0?-v:v;})));
 const colors=new Uint8Array(16);for(let i=0;i<4;i++)colors.set(color.rgbaBytes,i*4);
 return {positions,uv0:new Float32Array(source.uv0.flat()),indices:new Uint16Array(source.trianglesNative.flatMap(t=>coordinates==='reflected-x'?[t[0],t[2],t[1]]:[...t])),colors,normalizedColor:true as const,objectToWorld:'identity' as const,coordinates,sourceNativeInstanceMatrix:m,preparedParticleOnly:true as const,nativeCompressedMeshDecodeMatched:false as const,serializedGradientInstallerResolved:false as const};
}
