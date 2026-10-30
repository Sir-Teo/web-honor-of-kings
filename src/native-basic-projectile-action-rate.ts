import { nativeBasicActionClockStep, type NativeActionRate } from './native-basic-attack-action-speed';
/** Source selected A1B1 entry only; strengthened, special, reflected and replayed
 * actions are excluded. This guard does not choose native scheduling or motion. */
export function nativeOrdinaryBasicProjectileRate(input: {
  rootSkillId: number;
  selectedOrdinaryFreshA1B1Admitted: true;
  freshActionResetAndNoLaterRateWriterAdmitted: true;
  resetRate: NativeActionRate;
  childAuxiliary150Return: number;
  standardUnmodifiedSpawnDefaultsAdmitted: true;
}): NativeActionRate {
  if (![14200, 14201, 14202, 16900, 16901].includes(input.rootSkillId)
    || input.selectedOrdinaryFreshA1B1Admitted !== true
    || input.freshActionResetAndNoLaterRateWriterAdmitted !== true
    || input.standardUnmodifiedSpawnDefaultsAdmitted !== true) throw new RangeError('Requires ordinary fresh ranged A1B1/defaults/reset branch');
  if (input.childAuxiliary150Return !== 0) throw new RangeError('Only independently admitted zero child auxiliary150 is supported');
  if (input.resetRate.numerator !== 1n || input.resetRate.denominator !== 1n) throw new RangeError('Requires source-bound unit reset pair');
  // False bAttackSpdAffectPlaySpeed passes context64=0, so no property18 getter.
  // Zero auxiliary contribution returns without installing parent or other rate.
  return { ...input.resetRate };
}
export function nativeOrdinaryBasicProjectileClockStep(currentMs: number, deltaMs: number, input: Parameters<typeof nativeOrdinaryBasicProjectileRate>[0]): number {
  return nativeBasicActionClockStep(currentMs, deltaMs, nativeOrdinaryBasicProjectileRate(input));
}
