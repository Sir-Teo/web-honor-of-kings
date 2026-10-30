/** Conditional original12.1.1.6 LOD4 S1 local particle arithmetic. No scheduler or live-state claim. */
export const NATIVE_ANGELA_S1_LOCAL_PARTICLE_PROOF = {
  url: '/reference/native-projectiles/angela-s1-local-particle.json',
  sha256: '8b619e5d9b62dbb1f63945ed17df48ea8e8543817305ea8c6cef234a944be14a',
} as const;
export interface NativeAngelaS1LocalConditions {
  explicitLOD: 4;
  sourceScalarStageUnchanged: true;
  sourceDefaultEmissionMultipliers: true;
  sourceShape5ZeroScale: true;
  sourceSimulationSpaceRaw: 0;
  sourceScalingModeRaw: 2;
  sourceRingBufferModeRaw: 0;
  externalVelocityZero: true;
  motionOverridesDisabled: true;
  sourceParticleFlag7e0: false;
}
export interface NativeAngelaS1LocalParticle {
  position: Float32Array;
  velocity: Float32Array;
  normalizedAgePercent: number;
  size: number;
  reciprocalLifetime: number;
  snapshotStage: 'local-integration-before-retirement';
  nativeRetirementAdmitted: false;
  liveParticleObserved: false;
}
const f = Math.fround, speed = f(-.01), size = f(.85), maxAge = f(100.00000762939453);
function guard(c: NativeAngelaS1LocalConditions, deltaSeconds: number) {
  if (c.explicitLOD !== 4 || c.sourceScalarStageUnchanged !== true || c.sourceDefaultEmissionMultipliers !== true || c.sourceShape5ZeroScale !== true || c.sourceSimulationSpaceRaw !== 0 || c.sourceScalingModeRaw !== 2 || c.sourceRingBufferModeRaw !== 0 || c.externalVelocityZero !== true || c.motionOverridesDisabled !== true || c.sourceParticleFlag7e0 !== false) throw new Error('Unsupported S1 particle source conditions');
  const dt = f(deltaSeconds);
  if (!Number.isFinite(dt) || dt <= 0 || dt > f(.1)) throw new Error('Expected explicit positive native delta <= source system duration .1');
  return dt;
}
function snapshot(position: number[], velocity: number[], age: number): NativeAngelaS1LocalParticle {
  return { position: new Float32Array(position), velocity: new Float32Array(velocity), normalizedAgePercent: age, size, reciprocalLifetime: .5, snapshotStage: 'local-integration-before-retirement', nativeRetirementAdmitted: false, liveParticleObserved: false };
}
/** Fresh first ordinary interval only. Enabled zero-scale shape has native +Z fallback; speed is negative. */
export function prepareNativeAngelaS1FirstLocalParticle(input: NativeAngelaS1LocalConditions & { previousSystemTimeSeconds: 0; existingParticleCount: 0; freshOrdinarySystem: true; nativeDeltaSeconds: number }) {
  const dt = guard(input, input.nativeDeltaSeconds);
  if (input.previousSystemTimeSeconds !== 0 || input.existingParticleCount !== 0 || input.freshOrdinarySystem !== true) throw new Error('S1 first birth requires explicit fresh ordinary system');
  return snapshot([0, 0, f(speed * dt)], [-0, -0, speed], f(f(dt * 100) * .5));
}
/** Source ordinary kernel only; native death/compaction/post-module processing remains unimplemented. */
export function stepNativeAngelaS1LocalParticle(input: NativeAngelaS1LocalConditions & { particle: NativeAngelaS1LocalParticle; nativeDeltaSeconds: number }) {
  const dt = guard(input, input.nativeDeltaSeconds), p = input.particle;
  if (p.position.length !== 3 || p.velocity.length !== 3 || [...p.position, ...p.velocity].some(x => !Number.isFinite(x)) || p.size !== size || p.reciprocalLifetime !== .5 || p.normalizedAgePercent < 0 || p.normalizedAgePercent > 100 || !Number.isFinite(p.normalizedAgePercent) || p.velocity[0] !== 0 || p.velocity[1] !== 0 || p.velocity[2] !== speed) throw new Error('Unsupported S1 local particle state');
  // Native FMLA for age: reciprocal .5 is an exact binary scale of this bounded float32 increment.
  const age = Math.min(f(f(p.normalizedAgePercent) + f(dt * 100) * .5), maxAge);
  // Native separate FADD(velocity, external0), FMUL(dt), FADD(position): do not fuse.
  const position = [...p.position].map((v, i) => f(f(v) + f(f(p.velocity[i] + 0) * dt)));
  return snapshot(position, [...p.velocity], age);
}
