export const NATIVE_PROJECTILE_HIT_CLOCK_SOURCE = {
  proofUrl: '/reference/native-combat/angela-s1-hit-cadence.json',
  proofSha256: 'e695cc2ef3311f6afecbabf3adef585b2c71ec4ec930b5f453b44e60cde68a0e',
  intervalMs: 66,
  endInclusive: true,
  scope: 'Ordinary reset HitTrigger component with unchanged source defaults. Caller supplies child action time and owns eligibility, candidate order, target counters and per-target interval.'
} as const;

export interface NativeProjectileHitClockState {
  readonly firstEligiblePending: boolean;
  readonly previousEligibleRelativeMs: number;
  readonly accumulatorMs: number;
  readonly left: boolean;
  /** Helper input guard, separate from the native previous eligible time. */
  readonly lastActionTimeMs: number;
}

export interface NativeProjectileHitClockAdvance {
  readonly state: NativeProjectileHitClockState;
  readonly workerInvocations: 0 | 1;
}

export function createNativeProjectileHitClock(): NativeProjectileHitClockState {
  return {
    firstEligiblePending: true,
    previousEligibleRelativeMs: 0,
    accumulatorMs: 0,
    left: false,
    lastActionTimeMs: 0
  };
}

function actionInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value > 2147483647) {
    throw new RangeError(`${label} must be a nonnegative signed32 integer`);
  }
}

/** Absolute child-local integer time. Keep one clock per hit component and
 * stable start/end values until reset. An ineligible update preserves the
 * native previous eligible time. End crossing leaves without a final check. */
export function advanceNativeProjectileHitClock(
  previous: NativeProjectileHitClockState,
  actionTimeMs: number,
  startMs: number,
  endMs: number,
  componentEligible = true
): NativeProjectileHitClockAdvance {
  actionInteger(actionTimeMs, 'actionTimeMs');
  actionInteger(startMs, 'startMs');
  actionInteger(endMs, 'endMs');
  if (endMs < startMs) throw new RangeError('endMs must be at least startMs');
  if (actionTimeMs < previous.lastActionTimeMs) {
    throw new RangeError('Nondecreasing child action time required');
  }

  const state = { ...previous, lastActionTimeMs: actionTimeMs };
  if (state.left || actionTimeMs < startMs) return { state, workerInvocations: 0 };
  if (actionTimeMs > endMs) return { state: { ...state, left: true }, workerInvocations: 0 };
  if (!componentEligible) return { state, workerInvocations: 0 };

  const relativeMs = (actionTimeMs - startMs) | 0;
  if (state.firstEligiblePending) {
    return {
      state: { ...state, firstEligiblePending: false, previousEligibleRelativeMs: relativeMs },
      workerInvocations: 1
    };
  }

  const deltaMs = (relativeMs - state.previousEligibleRelativeMs) | 0;
  let accumulatorMs = (state.accumulatorMs + deltaMs) | 0;
  const workerInvocations = accumulatorMs >= NATIVE_PROJECTILE_HIT_CLOCK_SOURCE.intervalMs ? 1 : 0;
  if (workerInvocations) accumulatorMs = (accumulatorMs - NATIVE_PROJECTILE_HIT_CLOCK_SOURCE.intervalMs) | 0;
  return {
    state: { ...state, previousEligibleRelativeMs: relativeMs, accumulatorMs },
    workerInvocations
  };
}
