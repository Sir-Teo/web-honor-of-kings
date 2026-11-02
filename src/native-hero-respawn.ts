import { NATIVE_HERO_RESPAWN_BASE_MS, NATIVE_HERO_RESPAWN_RATES, NATIVE_HERO_RESPAWN_THRESHOLD_MS } from './native-hero-respawn-profile';
export { NATIVE_HERO_RESPAWN_SOURCE } from './native-hero-respawn-profile';

/** Prepared Map20011/dynamic1, ordinary HeroControler defaults, no remap or revive modifiers.
 * All source level contributions are zero. This supplies the initial duration only. */
export function sourceMap20011HeroRespawnMs(managerMilliseconds: number): number {
  if (!Number.isInteger(managerMilliseconds) || managerMilliseconds < 0 || managerMilliseconds > 0xffffffff) {
    throw new RangeError('Expected unsigned32 dynamic manager milliseconds');
  }
  // Source thresholds are exactly 30000*(index+1). Native lookup selects the
  // strictly preceding row, clamping before the first and after the last.
  const index = Math.max(0, Math.min(NATIVE_HERO_RESPAWN_RATES.length - 1,
    Math.ceil(managerMilliseconds / NATIVE_HERO_RESPAWN_THRESHOLD_MS) - 2));
  return Math.trunc(NATIVE_HERO_RESPAWN_BASE_MS * NATIVE_HERO_RESPAWN_RATES[index]! / 10000);
}

/** Original35867C8 ordinary stage: caller admits raw state1 and zero2E8/52F/530 gates.
 * A result<=0 requests revival; completion and spawn cleanup belong to the caller. */
export function nativeOrdinaryHeroRespawnCountdownMs(remainingMs: number, actorDeltaMs: number): number {
  if (!Number.isInteger(remainingMs) || remainingMs < -2147483648 || remainingMs > 2147483647 ||
      !Number.isInteger(actorDeltaMs) || actorDeltaMs < -2147483648 || actorDeltaMs > 2147483647) {
    throw new RangeError('Expected signed32 respawn countdown inputs');
  }
  return (remainingMs - actorDeltaMs) | 0;
}
