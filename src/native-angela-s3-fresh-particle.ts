import { nativeParticleAgeInitialStage } from './native-particle-age-initial-stage';
import { nativeParticleConstantColorBytes } from './native-particle-stream-subset';
import { prepareNativeAngelaS3Alignment2Instance } from './native-angela-s3-instance';
import { NATIVE_ANGELA_S3_FRESH_PARTICLE_PROFILE as profile } from './native-angela-s3-fresh-particle-profile';

/** Prepared initial-channel snapshot only. This does not play/reset/update a ParticleSystem. */
export interface NativeAngelaS3FreshParticleInputs {
 freshSystem: true;
 existingParticleCount: 0;
 inheritedInitialOverrides: false;
 defaultEmissionMultipliers: true;
 ordinaryEmissionPath: true;
 previousTimeSeconds: 0;
 currentTimeSeconds: number;
 cachedMatrix3c: ArrayLike<number>;
 cachedWorldQuaternion7c: ArrayLike<number>;
 cachedParticleScale154: ArrayLike<number>;
}
/** A single first interval is admitted; repeat use, pooling and end-of-update aging are separate. */
export function prepareNativeAngelaS3FreshParticle(input: NativeAngelaS3FreshParticleInputs, coordinates: 'unity-native' | 'reflected-x') {
 if (!input || input.freshSystem !== true || input.existingParticleCount !== 0 || input.inheritedInitialOverrides !== false || input.defaultEmissionMultipliers !== true || input.ordinaryEmissionPath !== true || input.previousTimeSeconds !== 0) {
  throw new Error('Explicit fresh ordinary source profile without particles or inherited overrides required');
 }
 if (coordinates !== 'unity-native' && coordinates !== 'reflected-x') throw new Error('Explicit coordinate output required');
 const current = Math.fround(input.currentTimeSeconds);
 if (!Number.isFinite(current) || current < 0 || current > profile.systemDurationSeconds) throw new Error('First source interval must stay within duration10');
 if (current === 0) return null;
 const stage = nativeParticleAgeInitialStage({ startSize: profile.startSize, startLifetime: profile.startLifetime, startSpeed: profile.startSpeed, localScale: [1, 1, 1], scaling: [...profile.scaling] });
 const rgbaBytes = nativeParticleConstantColorBytes([...profile.rgbaFloat32]);
 // Ordinary initializer multiplies packed color by its source-default white emit multiplier.
 // That rounded /255 product preserves these bytes; the later white-mesh product also preserves them.
 const position = [0, 0, 0] as const;
 const instance = prepareNativeAngelaS3Alignment2Instance({
  cachedMatrix3c: input.cachedMatrix3c, cachedWorldQuaternion7c: input.cachedWorldQuaternion7c,
  cachedParticleScale154: input.cachedParticleScale154, particlePosition: position, particleAxis: [0, 0, 0],
  particleSize: stage.startSize, rawParticleGuard3c8: 0, sourceAlignmentRaw: 2,
  alignmentBasisOverrideBit29: false, size3D: false, rotation3D: false,
  particleRotation: 0, incomingRotation: 0, flip: [0, 0, 0], pivot: [0, 0, 0],
 }, coordinates);
 return {
  conditionalFirstBurstCount: 1 as const, position,
  startSize: stage.startSize, startLifetime: stage.startLifetime, startSpeed: stage.startSpeed,
  reciprocalLifetime: Math.fround(1 / stage.startLifetime), rgbaBytes,
  matrix: instance.matrix, normalBasis: instance.normalBasis, coordinates,
  snapshotStage: profile.snapshotStage, ordinaryUpdateEndStateAdmitted: false as const,
  particleSimulation: false as const, pooledReuseAdmitted: false as const, liveParticleObserved: false as const,
  proof: { url: profile.proofUrl, sha256: profile.proofSha256 },
 };
}
