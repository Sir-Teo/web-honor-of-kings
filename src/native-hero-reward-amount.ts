export { NATIVE_HERO_REWARD_ROWS, NATIVE_HERO_REWARD_SOURCE } from './native-hero-reward-profile';

export interface NativeHeroRewardRow {
  readonly experience: number;
  readonly extraExperience: number;
  readonly gold: number;
  readonly extraGold: number;
}

function word(value: number, min: number, max: number) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError('Hero reward input outside source word range');
  }
}

/** Amount getter only. The caller resolves the row, state rate and team-statistic gate. */
export function nativeHeroRewardAmountPrepared(
  row: NativeHeroRewardRow | null,
  kind: number,
  coefficient: number,
  extraRewardGate: boolean,
  admission: { unmodified26afea4InputsAndObservers: true },
): number {
  if (admission?.unmodified26afea4InputsAndObservers !== true) {
    throw new RangeError('Resolved hero getter inputs and unchanged observers required');
  }
  word(kind, -2147483648, 2147483647);
  word(coefficient, -2147483648, 2147483647);
  if (typeof extraRewardGate !== 'boolean') throw new RangeError('Resolved team-statistic gate required');
  if (row === null || (kind !== 0 && kind !== 1)) return 0;
  const base = kind === 0 ? row.experience : row.gold;
  const extra = kind === 0 ? row.extraExperience : row.extraGold;
  word(base, kind === 0 ? -2147483648 : 0, kind === 0 ? 2147483647 : 65535);
  word(extra, kind === 0 ? -2147483648 : 0, kind === 0 ? 2147483647 : 65535);
  const amount = Math.floor((Math.imul(base, coefficient) >>> 0) / 10000);
  return (amount + (extraRewardGate ? extra : 0)) >>> 0;
}
