/** Fixed-source original APK6 main mesh position decode. No arbitrary packed input or live Mesh admission. */
import {bakeNativeAngelaS3MeshPositions} from './native-angela-s3-instance';
export const NATIVE_ANGELA_S3_MESH_DECODE_PROOF={url:'/reference/native-projectiles/angela-s3-mesh-decode.json',sha256:'61ce2dcaf782b7a1da3ff657730f8073bbebe2195b36d55d94c7d9671bf8b74a'} as const;
export const NATIVE_ANGELA_S3_MAIN_MESH_IDENTITY='31fff194436c009c:-4775712072151256059' as const;
/** Native decoder uses f64 division/FMA then f32; this fixed-source implementation is independently matched for all24returned float32 values. No generic float64 FMA parity is asserted. */
export function decodeNativeAngelaS3MainMeshPositions():Float32Array {
 const bytes=new Uint8Array([151,32,255,255,75,16,0,0,255,255,75,16,0,0,75,16,75,16,151,32,75,16,75,16,75,16,255,255,213,6,75,16,255,255,194,25,75,16,75,16,194,25,75,16,75,16,213,6]),view=new DataView(bytes.buffer),positions=new Float32Array(24);
 const range=0.6358739733695984,start=-0.04047318547964096,scale=range/65535;
 for(let i=0;i<24;i++)positions[i]=Math.fround(view.getUint16(i*2,true)*scale+start);
 return positions;
}
/** Compose source-proved decode and final CPU writer; caller still supplies the complete prepared native instance matrix. */
export function bakeSourceNativeAngelaS3MainMeshPositions(sourceNativeMatrix:ArrayLike<number>,coordinates:'unity-native'|'reflected-x'){
 const output=bakeNativeAngelaS3MeshPositions({sourceRenderModeRaw:4,sourceNativeMatrix,sourceNativePositions:decodeNativeAngelaS3MainMeshPositions()},coordinates);
 return {...output,nativeCompressedMeshDecodeMatched:true as const,sourceMeshIdentity:NATIVE_ANGELA_S3_MAIN_MESH_IDENTITY};
}
