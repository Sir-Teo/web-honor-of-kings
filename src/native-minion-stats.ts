import { NATIVE_MINION_STAT_BASELINES, type NativeMinionStatBaseline } from './native-minion-stat-profile';
import { applyNativeMinionGrowthCoefficient, selectNativeMinionGrowthRow } from './native-minion-growth-policy';

/** Ordinary ValueProperty path; selected native actor family and mode overrides
 * remain unobserved. The caller supplies simulation milliseconds, not age. */
export function nativeMinionStats(unitKey: string, simulationMilliseconds: number) {
  const base = (NATIVE_MINION_STAT_BASELINES as Readonly<Record<string, NativeMinionStatBaseline>>)[unitKey];
  if (!base) throw new Error(`Unresolved native minion stats ${unitKey}`);
  if (!Number.isFinite(simulationMilliseconds) || simulationMilliseconds < 0)
    throw new RangeError('Minion growth requires nonnegative finite simulation milliseconds');
  const id = base.dynamicPropertyId;
  if (id !== 516 && id !== 576) throw new Error(`Unresolved native minion growth ${id}`);
  const row = selectNativeMinionGrowthRow(id, simulationMilliseconds);
  return {
    maxHp: applyNativeMinionGrowthCoefficient(base.hp, row.iHP),
    attack: applyNativeMinionGrowthCoefficient(base.attack, row.iAD),
    armor: applyNativeMinionGrowthCoefficient(base.defense, row.iDef),
    magicArmor: applyNativeMinionGrowthCoefficient(base.resistance, row.iRes),
    speedRaw: applyNativeMinionGrowthCoefficient(base.speedRaw, row.iMoveSpeed),
    sourceRowIndex: row.sourceRowIndex,
  };
}
