import {prepareNativeAngelaS3BeamMesh} from './native-angela-s3-prepared-mesh';
import {prepareNativeAngelaS3Alignment2Instance} from './native-angela-s3-instance';
import {bakeSourceNativeAngelaS3MainMeshPositions} from './native-angela-s3-mesh-decode';
import {NATIVE_ANGELA_S3_CONDITIONAL_ALIGNMENT2_FIXTURE as fixture} from './native-angela-s3-particle-stage-profile';

/** Explicit synthetic cache/particle fixture for inspecting the source CPU path.
 * No active particle, fresh birth or attachment is inferred. The exact fixed
 * source packed-position decoder is matched; GPU receives identity matrix. */
export function prepareNativeAngelaS3FixtureGeometry(){
  const source=prepareNativeAngelaS3BeamMesh('unity-native',[1,1,1,1]);
  const matrix=prepareNativeAngelaS3Alignment2Instance({
    cachedMatrix3c:fixture.cachedMatrix3cColumnMajor,cachedWorldQuaternion7c:fixture.cachedWorldQuaternion7c,cachedParticleScale154:fixture.cachedParticleScale154,
    particlePosition:fixture.instanceInputs.particlePosition,particleAxis:[0,0,0],particleSize:fixture.instanceInputs.size,rawParticleGuard3c8:0,
    sourceAlignmentRaw:2,alignmentBasisOverrideBit29:false,size3D:false,rotation3D:false,particleRotation:0,incomingRotation:0,flip:[0,0,0],pivot:[0,0,0],
  },'unity-native').matrix;
  const baked=bakeSourceNativeAngelaS3MainMeshPositions(matrix,'unity-native');
  const colors=new Uint8Array(source.positions.length/3*4);
  for(let i=0;i<source.positions.length/3;i++)colors.set(fixture.hostMode4WhiteMeshColorOutputRgba,i*4);
  return{positions:baked.positions,uv0:source.uv0,indices:source.indices,colors,sourceNativeInstanceMatrix:matrix,
    objectToWorld:'identity' as const,normalizedColor:true as const,coordinates:'unity-native' as const,
    activeNativeParticleObserved:false as const,nativeCompressedMeshDecodeMatched:baked.nativeCompressedMeshDecodeMatched};
}
