// Scalar XP progression; pool/skill callbacks remain caller-owned.
import { NATIVE_HERO_XP_PROFILE, NATIVE_HERO_XP_SOURCE } from './native-hero-xp-profile';
export { NATIVE_HERO_XP_SOURCE };
export type NativeHeroXpId = 142 | 166 | 169;
function validate(heroId: NativeHeroXpId, level: number) {
  if (![142,166,169].includes(heroId)) throw new RangeError('Unknown source hero');
  if (!Number.isInteger(level) || level < 1 || level > NATIVE_HERO_XP_PROFILE.cap) throw new RangeError('Invalid source level');
}
export function nativeHeroXpThreshold(heroId: NativeHeroXpId, level: number): number {
  validate(heroId, level);
  return NATIVE_HERO_XP_PROFILE.thresholds[level - 1];
}
/** Native computed aggregate with current XP prepared as zero. */
export function nativeHeroXpRequiredForLevel(heroId: NativeHeroXpId, level: number): number {
  validate(heroId, level);
  let total = 0;
  for (let i = 0; i < level - 1; i++) total = (total + NATIVE_HERO_XP_PROFILE.thresholds[i]) | 0;
  return total;
}
export type NativeHeroXpState = Readonly<{ level: number; xp: number }>;
export function advanceNativeHeroXpPrepared(heroId: NativeHeroXpId, state: NativeHeroXpState,
  scalarDelta: number, admission: { ordinarySoulGrowAndUnchangedXpObservers: true }) {
  if (admission?.ordinarySoulGrowAndUnchangedXpObservers !== true) throw new Error('SoulGrow and unchanged scalar XP observers must be admitted');
  validate(heroId, state.level);
  const { cap, thresholds } = NATIVE_HERO_XP_PROFILE;
  if (!Number.isInteger(state.level) || state.level < 1 || state.level > cap) throw new RangeError('Invalid source level');
  for (const n of [state.xp, scalarDelta]) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('XP words must be signed32');
  let level = state.level;
  let xp = (state.xp + scalarDelta) | 0;
  let xpNext: number = thresholds[level - 1];
  const levelSetterRequests: number[] = [];
  while (xp >= xpNext) {
    xp = (xp - xpNext) | 0;
    if (level + 1 > cap) {
      levelSetterRequests.push(cap);
      xpNext = thresholds[cap - 1];
      xp = xpNext;
      break;
    }
    level += 1;
    levelSetterRequests.push(level);
    xpNext = thresholds[level - 1];
  }
  return { level, xp, xpNext, cap, levelSetterRequests, scalarDelta, poolCallbacksExecuted: false as const };
}
