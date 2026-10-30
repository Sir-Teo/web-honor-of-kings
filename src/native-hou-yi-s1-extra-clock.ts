export interface NativeHouYiS1ExtraClockState {
  readonly firstEligiblePending: boolean;
  readonly previousEligibleRelativeMs: number;
  readonly accumulatorMs: number;
  readonly left: boolean;
  /** Helper input guard, separate from the native previous eligible time. */
  readonly lastActionTimeMs: number;
}

export interface NativeHouYiS1ExtraClockAdvance {
  readonly state: NativeHouYiS1ExtraClockState;
  readonly workerInvocations: 0 | 1;
}

export function createNativeHouYiS1ExtraClock(): NativeHouYiS1ExtraClockState {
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
export function advanceNativeHouYiS1ExtraClock(
  previous: NativeHouYiS1ExtraClockState,
  actionTimeMs: number,
  componentEligible: boolean,
  admission: {unchangedA4ExtraClockAndNoRuntimeOverrides: true}
): NativeHouYiS1ExtraClockAdvance {
  if(admission.unchangedA4ExtraClockAndNoRuntimeOverrides!==true||typeof componentEligible!=='boolean')throw new RangeError('Unchanged A4 extra clock and explicit eligibility required');
  const startMs=200,endMs=400;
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
  const workerInvocations = accumulatorMs >= 500 ? 1 : 0;
  if (workerInvocations) accumulatorMs = (accumulatorMs - 500) | 0;
  return {
    state: { ...state, previousEligibleRelativeMs: relativeMs, accumulatorMs },
    workerInvocations
  };
}

/** Independent source acceptance spacing/count gates, not worker scheduling. */
export function nativeHouYiS1ExtraHistoryReject(nowRelativeMs:number,lastAcceptedRelativeMs:number|null,acceptedCount:number,a:{unchangedPerTarget500AndCap1:true;actualComponentHistoryResolved:true}){
 if(a.unchangedPerTarget500AndCap1!==true||a.actualComponentHistoryResolved!==true)throw new RangeError('Actual unchanged per-component history required');actionInteger(nowRelativeMs,'now');actionInteger(acceptedCount,'acceptedCount');if(lastAcceptedRelativeMs!==null)actionInteger(lastAcceptedRelativeMs,'last');return{intervalReject:lastAcceptedRelativeMs!==null&&((nowRelativeMs-lastAcceptedRelativeMs)|0)<=500,countReject:acceptedCount>=1};
}
