import { NATIVE_ANGELA_S1_PARTICLE_LOD_ADMISSION } from './native-angela-s1-particle-lod-admission-profile';
export { NATIVE_ANGELA_S1_PARTICLE_LOD_ADMISSION };
/** Ordinary kind2 constructor/path contract: valid source actor, base callback and no external override. */
export function nativeAngelaS1FlyLodArguments(sourceActorForceParticleLod: number, templateForceLod3 = false) {
  if (!Number.isInteger(sourceActorForceParticleLod) || sourceActorForceParticleLod < 0 || sourceActorForceParticleLod > 5) {
    throw new RangeError('supported source actor forceParticleLod byte must be 0..5');
  }
  const forceParticleLod = templateForceLod3 ? 1 : sourceActorForceParticleLod;
  const orgRenderQualityArgument = forceParticleLod === 0 ? 5 : 5 - forceParticleLod;
  return { referenceKind: 2 as const, forceParticleLod, orgRenderQualityArgument,
    qualityCacheBypassed: false as const, terminalSelectionEstablished: false as const, activeFinalPoolResourceObserved: false as const };
}
