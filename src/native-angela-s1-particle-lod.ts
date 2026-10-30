import { NATIVE_ANGELA_S1_PARTICLE_LOD } from './native-angela-s1-particle-lod-profile';
export { NATIVE_ANGELA_S1_PARTICLE_LOD };
/** Source enum mapping only. Caller must establish the request enum and resource availability. */
export function nativeParticleLodSuffixCandidates(sourceEnum: number): readonly [string, string] {
  if (!Number.isInteger(sourceEnum) || sourceEnum < 0 || sourceEnum > 5) throw new RangeError('source particle LOD enum must be 0..5');
  return [NATIVE_ANGELA_S1_PARTICLE_LOD.primarySuffixes[sourceEnum]!, NATIVE_ANGELA_S1_PARTICLE_LOD.alternateSuffixes[sourceEnum]!];
}
