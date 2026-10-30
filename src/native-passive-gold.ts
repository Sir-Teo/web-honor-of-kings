import { NATIVE_PASSIVE_GOLD_PROFILE } from './native-passive-gold-profile';
export { NATIVE_PASSIVE_GOLD_PROFILE, NATIVE_PASSIVE_GOLD_SOURCE } from './native-passive-gold-profile';
export type NativePassiveGoldClock = Readonly<{ lastLogicalMs: number; elapsedMs: number }>;
function word(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) throw new RangeError('Expected unsigned32 logical clock word');
}
/** Fresh default-profile initialization; caller supplies FrameSynchr logical time. */
export function createNativePassiveGoldClock(logicalMs = 0): NativePassiveGoldClock {
  word(logicalMs);
  return { lastLogicalMs: logicalMs, elapsedMs: 0 };
}
export function advanceNativePassiveGoldClock(state: NativePassiveGoldClock, logicalMs: number,
  gates: { dynamicPausedF8: boolean; battleLogic38aEnabled: boolean }) {
  word(state.lastLogicalMs); word(state.elapsedMs); word(logicalMs);
  if (typeof gates?.dynamicPausedF8 !== 'boolean' || typeof gates?.battleLogic38aEnabled !== 'boolean') throw new Error('Explicit native update gates required');
  if (gates.dynamicPausedF8 || !gates.battleLogic38aEnabled) {
    return { state: { ...state }, workerInvocations: 0 as 0 | 1, rowIndex: -1, baseGoldAmount: 0, rawSoulXp: 0 };
  }
  const rows = NATIVE_PASSIVE_GOLD_PROFILE.rows;
  let rowIndex = rows.findIndex(row => logicalMs < row.untilExclusiveMs);
  if (rowIndex < 0) rowIndex = rows.length - 1;
  const row = rows[rowIndex];
  let elapsedMs = (state.elapsedMs + ((logicalMs - state.lastLogicalMs) >>> 0)) >>> 0;
  let workerInvocations: 0 | 1 = 0;
  if (elapsedMs >= row.intervalMs) {
    elapsedMs = (elapsedMs - row.intervalMs) >>> 0;
    workerInvocations = 1;
  }
  // Raw XP only controls this worker's early return; it is never awarded here.
  const baseGoldAmount = workerInvocations && row.rawSoulXp !== 0
    ? Math.floor(((NATIVE_PASSIVE_GOLD_PROFILE.scaleF4 * row.autoGoldByte) >>> 0) / 1000) : 0;
  return { state: { lastLogicalMs: logicalMs, elapsedMs }, workerInvocations, rowIndex, baseGoldAmount, rawSoulXp: row.rawSoulXp };
}
export function nativePassiveGoldForEligibleActor(pulse: ReturnType<typeof advanceNativePassiveGoldClock>,
  actor: { validActorAndHeroProperty: boolean; goldGrowthDisabledAD: boolean; ordinaryScale1000AndNoIncomeModifiers: true }): number {
  if (actor?.ordinaryScale1000AndNoIncomeModifiers !== true) throw new Error('Ordinary scale1000 and unmodified income must be admitted');
  return pulse.workerInvocations && actor.validActorAndHeroProperty && !actor.goldGrowthDisabledAD ? pulse.baseGoldAmount : 0;
}
