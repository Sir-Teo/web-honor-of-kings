import {prepareNativeAngelaS3Alignment2Instance,type NativeAngelaS3Alignment2Inputs} from './native-angela-s3-instance';
import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
import {NATIVE_HOU_YI_PREPARED_VISUAL as source} from './native-hou-yi-prepared-visual-profile';
export interface NativeHouYiCacheGeometryInputs {
 cacheAndParticle:NativeAngelaS3Alignment2Inputs;
 /** Final particle color AFTER source lifetime processing, supplied explicitly. Initial channel368 is insufficient. */
 preparedCurrentPackedRgba:number;
 authoredLod4Mode4Alignment2:true; nativeMeshDecodePolicy:'UnityPy-prepared'; noAdditionalHierarchyScale:true;
}
/** Source current-cache->instance->CPU mesh positions. Does not build cache from actor pose, evaluate color, schedule emission or perform a GPU draw. */
export function prepareNativeHouYiCacheGeometry(input:NativeHouYiCacheGeometryInputs,coordinates:'unity-native'|'reflected-x'){
 if(!input||input.authoredLod4Mode4Alignment2!==true||input.nativeMeshDecodePolicy!=='UnityPy-prepared'||input.noAdditionalHierarchyScale!==true)throw new Error('Explicit authored renderer/prepared mesh/unit-render-scale contract required');
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit output coordinate space required');
 const word=input.preparedCurrentPackedRgba;if(!Number.isInteger(word)||word<0||word>0xffffffff)throw new Error('Explicit final packed uint32 RGBA required');
 if(input.cacheAndParticle.particleSize!==Math.fround(source.initialModule.startSize.scalar))throw new Error('Only explicit unchanged source LOD4 size5.6 supported');
 const instance=prepareNativeAngelaS3Alignment2Instance(input.cacheAndParticle,'unity-native'),m=instance.matrix,f=Math.fround;
 const positions=new Float32Array(source.positionNativeUnityPyDecoded.flatMap(p=>[0,1,2].map(row=>{const v=f(m[row+12]+fma(m[row],f(p[0]),fma(m[row+4],f(p[1]),f(m[row+8]*f(p[2])))));return coordinates==='reflected-x'&&row===0?-v:v;})));
 const bytes=[word&255,(word>>>8)&255,(word>>>16)&255,word>>>24],colors=new Uint8Array(16);for(let i=0;i<4;i++)colors.set(bytes,i*4);
 return {positions,uv0:new Float32Array(source.uv0.flat()),indices:new Uint16Array(source.trianglesNative.flatMap(t=>coordinates==='reflected-x'?[t[0],t[2],t[1]]:[...t])),colors,normalizedColor:true as const,sourceNativeInstanceMatrix:m,coordinates,objectToWorld:'identity' as const,worldPositionsBaked:true as const,preparedCurrentColor:true as const,particleSimulation:false as const,nativeCompressedMeshDecodeMatched:false as const,actorToCacheProducerResolved:false as const};
}
