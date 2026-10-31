export interface NativeRecoveryManaInput {
  currentMana: number;
  maximumMana: number;
  calculationType: 0 | 1;
  amount: number;
  phase: number;
  resourceKind: number;
  resolvedConfigKind: number;
}

/** Ordinary positive function58 request only. Exact literal parameter/growth
 * resolution, valid target/resource handles, neutral callbacks and matching
 * configured resource family are separate from the final setter/clamp. */
export function nativeRecoveryManaRequestPrepared(input: NativeRecoveryManaInput, admission: {
  actualFunction58AndLiteralParameters: true;
  validTargetAndResourceHandles: true;
  noOtherAmountTermsOrParameterOverrides: true;
  neutralEnergyPreSetterHooks: true;
}) {
  if (Object.values(admission).some(v => v !== true)) throw new RangeError('Ordinary function58 request admissions required');
  for (const n of Object.values(input)) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 energy input required');
  if (input.calculationType !== 0 && input.calculationType !== 1) throw new RangeError('Only ordinary flat/percentage energy modes admitted');
  if (input.resourceKind !== input.resolvedConfigKind || input.phase === 2) return null;
  const delta = input.calculationType === 0 ? input.amount : Math.trunc(Math.imul(input.maximumMana, input.amount) / 10000);
  return { desiredMana: (input.currentMana + delta) | 0, notify: 0 };
}
