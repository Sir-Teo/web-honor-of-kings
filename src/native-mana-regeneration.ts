export interface NativeManaRegenerationInput {
  remainingMs: number;
  actorDeltaMs: number;
  intervalMs: number;
  controlState: number;
  forbidRecoveryCount: number;
  currentMana: number;
  property32: number;
}

function int32(n: number) {
  if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Signed32 mana input required');
}

/** BaseEnergy recovery half of virtual110, under the configured Magic policy.
 * A setter request is separate from its permission, hooks and maximum clamp.
 * Dead/forbidden updates retain the timer; a late update emits at most once. */
export function nativeManaRegenerationStep(input: NativeManaRegenerationInput, admittedMagicRecovery: true) {
  if (admittedMagicRecovery !== true) throw new RangeError('Configured Magic recovery admission required');
  for (const n of Object.values(input)) int32(n);
  let remainingMs = input.remainingMs;
  if (remainingMs > 0) remainingMs = (remainingMs - input.actorDeltaMs) | 0;
  if (remainingMs > 0 || input.forbidRecoveryCount > 0 || input.controlState === 1) return { remainingMs, request: null };
  remainingMs = (remainingMs + input.intervalMs) | 0;
  const request = input.property32 === 0 ? null : { desiredMana: (input.currentMana + Math.trunc(input.property32 / 5)) | 0, notify: 0 };
  return { remainingMs, request };
}

/** Source function3 baseline. Base and level growth truncate independently.
 * Caller admits neutral other terms, valid soul level and no conversion hit. */
export function nativeManaRegenerationProperty32Prepared(input: { baseRaw: number; growthRaw: number; soulLevel: number }, admittedSimpleFunction3: true) {
  if (admittedSimpleFunction3 !== true || input.soulLevel < 1) throw new RangeError('Function3 and positive soul level required');
  for (const n of Object.values(input)) int32(n);
  return Math.max(0, (Math.trunc(input.baseRaw / 10000) + Math.trunc(Math.imul(input.growthRaw, (input.soulLevel - 1) | 0) / 10000)) | 0);
}
