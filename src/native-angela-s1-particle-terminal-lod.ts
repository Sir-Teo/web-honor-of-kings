import { NATIVE_ANGELA_S1_PARTICLE_TERMINAL_LOD } from './native-angela-s1-particle-terminal-lod-profile';
export { NATIVE_ANGELA_S1_PARTICLE_TERMINAL_LOD };
/** Exact terminal lowest/device fast path. Null leaves the remaining native policy unresolved. */
export function nativeParticleTerminalLowestDevicePolicy(particleQuality: number, deviceDefaultLevel: number, lowestDevicePolicy: boolean): 5 | null {
  if (!Number.isInteger(particleQuality) || particleQuality < 0 || particleQuality > 5 || !Number.isInteger(deviceDefaultLevel)) throw new RangeError('finite native quality and device-level integers required');
  return lowestDevicePolicy || (particleQuality === 4 && deviceDefaultLevel === 4) ? 5 : null;
}
