import {NATIVE_FOUNTAIN_PROFILE as P} from './native-fountain-profile';
export interface NativeFountainClock {remainingMs: number; queries: number}
export const createNativeFountainClock = (): NativeFountainClock => ({remainingMs: P.intervalMs, queries: 0});
/** Selected simpleUpdate1/TriggerTimes0 area clock. A query consumes the visit
 * even when empty; equality fires once and overshoot is discarded. */
export function advanceNativeFountainClock(clock: NativeFountainClock, deltaMs: number) {
  if (!Number.isInteger(deltaMs) || deltaMs < 0 || deltaMs > 1000 || !Number.isInteger(clock.remainingMs) || clock.remainingMs < 0 || clock.remainingMs > P.intervalMs)
    throw new RangeError('Prepared nominal fountain countdown and bounded integer delta required');
  const remaining = clock.remainingMs - deltaMs;
  if (remaining > 0) {clock.remainingMs = remaining; return false;}
  clock.remainingMs = P.intervalMs; clock.queries = (clock.queries + 1) | 0; return true;
}
const i32 = (value: number) => Number.isInteger(value) && value >= -2147483648 && value <= 2147483647;
/** Original no-shape/non-captain fallback, fixed source radius6000. Radius
 * rejection bounds both deltas before multiplication, keeping the accepted
 * path exact in Number while matching native signed32 difference arithmetic. */
export function nativeFountainContainsRaw(center: {x: number; z: number}, point: {x: number; z: number}) {
  if (!i32(center.x) || !i32(center.z) || !i32(point.x) || !i32(point.z)) throw new RangeError('Common-frame signed32 XZ points required');
  const dx = (point.x - center.x) | 0, dz = (point.z - center.z) | 0, radius = P.radiusRaw;
  if (dx <= -radius || dx >= radius || dz <= -radius || dz >= radius) return false;
  return dx * dx + dz * dz < radius * radius;
}
