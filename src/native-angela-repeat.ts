/** Bounded ordinary combine142100 context state; damage and AGE collision are separate. */
export const NATIVE_ANGELA_REPEAT_SOURCE = {
  completionProofSha256: '2cb5ebd5d4a7767047848f8084134ade223aa8af6796dda863ff3a5e17dcbff8',
  lifecycleProofSha256: '1d0d46bd4d13446c4c396106db3ac8ecd3ac38978c75d165291215dc6ffc06bf',
  combineId: 142100, actionLengthMs: 3000, fullBasis: 10000, repeatBasis: 3000,
} as const;

/** Explicit conditions for this subset. Unsupported lifecycle paths must use another adapter. */
export interface NativeAngelaRepeatConditions {
  historyEnabled: boolean;
  reflectionActive: boolean;
  actionLengthOverride: boolean;
  actionSpeedOverride: boolean;
  completionGateOverride: boolean;
  actorLifecycleChanged: boolean;
}
export interface NativeAngelaRepeatContext {
  readonly id: number;
  readonly targetKey: string;
  readonly localActionTimeMs: number;
  readonly firstFlag135: boolean;
}
export interface NativeAngelaRepeatState {
  readonly nextId: number;
  readonly contexts: readonly NativeAngelaRepeatContext[];
}
export interface NativeAngelaRepeatTick {
  readonly contextId: number;
  readonly previousActionTimeMs: number;
  readonly currentActionTimeMs: number;
  readonly crossedEnd: boolean;
}
function supported(conditions: NativeAngelaRepeatConditions): void {
  for (const key of ['historyEnabled', 'reflectionActive', 'actionLengthOverride',
    'actionSpeedOverride', 'completionGateOverride', 'actorLifecycleChanged'] as const) {
    if (conditions[key] !== false) throw new RangeError(`Unsupported Angela repeat condition: ${key}`);
  }
}
function context(state: NativeAngelaRepeatState, id: number): NativeAngelaRepeatContext {
  const value = state.contexts.find(value => value.id === id);
  if (!value) throw new RangeError(`No live ordinary Angela context ${id}`);
  return value;
}
export function createNativeAngelaRepeatState(): NativeAngelaRepeatState {
  return { nextId: 1, contexts: [] };
}
export function countNativeAngelaRepeatContexts(state: NativeAngelaRepeatState, targetKey: string): number {
  return state.contexts.filter(value => value.targetKey === targetKey).length;
}
/** Admission checks existing target state before appending. Cast/caster IDs are not this key. */
export function admitNativeAngelaRepeatContext(
  state: NativeAngelaRepeatState, targetKey: string, conditions: NativeAngelaRepeatConditions,
): { state: NativeAngelaRepeatState; contextId: number } {
  supported(conditions);
  if (!targetKey || !Number.isSafeInteger(state.nextId) || state.nextId < 1) throw new RangeError('Invalid repeat state or target key');
  const id = state.nextId;
  return {
    contextId: id,
    state: { nextId: id + 1, contexts: [...state.contexts, {
      id, targetKey, localActionTimeMs: 0,
      firstFlag135: countNativeAngelaRepeatContexts(state, targetKey) === 0,
    }] },
  };
}
/** Consume when the bound native MAGICHURT event dispatches, not on every simulation tick. */
export function consumeNativeAngelaRepeatBasis(
  state: NativeAngelaRepeatState, contextId: number, conditions: NativeAngelaRepeatConditions,
): { state: NativeAngelaRepeatState; basis: number } {
  supported(conditions);
  const value = context(state, contextId);
  if (!value.firstFlag135) return { state, basis: NATIVE_ANGELA_REPEAT_SOURCE.repeatBasis };
  return {
    basis: NATIVE_ANGELA_REPEAT_SOURCE.fullBasis,
    state: { ...state, contexts: state.contexts.map(item => item.id === contextId ? { ...item, firstFlag135: false } : item) },
  };
}
/**
 * Supply integer action-local milliseconds in the caller's native action iteration order.
 * Event dispatch sees the context counted, including on a final clamped update. Exact3000
 * remains live; the first strictly crossing update dispatches at3000 then removes it.
 * This callback does not imply a successful hit or re-run a previously executed AGE event.
 */
export function tickNativeAngelaRepeatContext(
  state: NativeAngelaRepeatState, contextId: number, localActionDeltaMs: number,
  conditions: NativeAngelaRepeatConditions,
  dispatchEligibleEvents: (state: NativeAngelaRepeatState, tick: NativeAngelaRepeatTick) => NativeAngelaRepeatState = state => state,
): NativeAngelaRepeatState {
  supported(conditions);
  if (!Number.isInteger(localActionDeltaMs) || localActionDeltaMs < 0 || localActionDeltaMs > 2147483647) {
    throw new RangeError('localActionDeltaMs must be a nonnegative signed32-bit integer');
  }
  const value = context(state, contextId);
  const requested = value.localActionTimeMs + localActionDeltaMs;
  if (requested > 2147483647) throw new RangeError('Action time overflow is outside this subset');
  const crossedEnd = requested > NATIVE_ANGELA_REPEAT_SOURCE.actionLengthMs;
  const current = Math.min(requested, NATIVE_ANGELA_REPEAT_SOURCE.actionLengthMs);
  const during = { ...state, contexts: state.contexts.map(item => item.id === contextId ? { ...item, localActionTimeMs: current } : item) };
  const afterEvents = dispatchEligibleEvents(during, {
    contextId, previousActionTimeMs: value.localActionTimeMs, currentActionTimeMs: current, crossedEnd,
  });
  context(afterEvents, contextId); // Reentrant removal/force-stop is outside the declared subset.
  return crossedEnd ? { ...afterEvents, contexts: afterEvents.contexts.filter(item => item.id !== contextId) } : afterEvents;
}
