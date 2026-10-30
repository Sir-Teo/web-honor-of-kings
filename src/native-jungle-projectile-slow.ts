import { NATIVE_JUNGLE_PROJECTILE_SLOW_PROOF } from './native-jungle-projectile-slow-profile';
export { NATIVE_JUNGLE_PROJECTILE_SLOW_PROOF };
/** Caller owns candidate acceptance, BuffContext identity, role gates and native stop scheduling. */
export interface NativeJungleProjectileSlowGuards {
  accepted206001CandidateAndSourceRoles: true;
  unchangedRowsNoParameterOverridesAndSsf224Zero: true;
  ordinaryProperty15PercentModeNoMutationHooks: true;
  validSnapshotOwnershipAndExactlyOnceDispatch: true;
}
function admitted(g: NativeJungleProjectileSlowGuards) {
  for (const k of ['accepted206001CandidateAndSourceRoles','unchangedRowsNoParameterOverridesAndSsf224Zero','ordinaryProperty15PercentModeNoMutationHooks','validSnapshotOwnershipAndExactlyOnceDispatch'] as const)
    if (g?.[k] !== true) throw new Error(`Unadmitted slow branch: ${k}`);
}
function int32(n: number) { if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Signed32 input required'); return n; }
function layers(n: number) { if (!Number.isInteger(n) || n < 1 || n > 3) throw new RangeError('Admitted own context layers1..3 required'); return n; }
export interface NativeJungleProjectileSlowState {
  readonly combineId: 206001;
  readonly ownOverlayLayers: number;
  readonly resistanceSnapshot44: number;
  readonly suppressedSnapshot: boolean;
  readonly savedAppliedPercentRaw: number;
  readonly active: boolean;
}
/** Enter state0 only; does not allocate native snapshots or execute auxiliary11002. */
export function nativeJungleProjectileSlowEnterPrepared(ownLayers: number, resistance44: number, suppressed: boolean, g: NativeJungleProjectileSlowGuards) {
  admitted(g); layers(ownLayers); int32(resistance44);
  if (typeof suppressed !== 'boolean') throw new TypeError('Source-admitted suppression snapshot required');
  const amount = Math.imul(500, ownLayers);
  const applied = suppressed ? 0 : resistance44 > 0 ? Math.trunc(Math.imul(amount, (10000 - resistance44) | 0) / 10000) | 0 : amount;
  const state: NativeJungleProjectileSlowState = Object.freeze({ combineId: 206001, ownOverlayLayers: ownLayers, resistanceSnapshot44: resistance44, suppressedSnapshot: suppressed, savedAppliedPercentRaw: applied, active: true });
  return { state, property15PercentDeltaRaw: (-applied) | 0, auxiliaryCombineId: 11002 as const, auxiliaryDispatchImplemented: false as const };
}
/** State2 restores saved SSF114, even if recipient resistance changed after enter. */
export function nativeJungleProjectileSlowLeavePrepared(state: NativeJungleProjectileSlowState, g: NativeJungleProjectileSlowGuards) {
  admitted(g);
  if (state.combineId !== 206001 || !state.active) throw new Error('One active206001 state required');
  layers(state.ownOverlayLayers); int32(state.savedAppliedPercentRaw);
  return { state: Object.freeze({ ...state, active: false }), property15PercentDeltaRaw: state.savedAppliedPercentRaw };
}
/** Admission computes a new context; old native stop/leave must complete separately before new enter. */
export function nativeJungleProjectileSlowReplacementPrepared(oldLayers: number, g: { effectiveMax3NoObserverOrGrowthChange: true; ordinaryRule3NoStopBypassOrCasterFilter: true }) {
  if (g?.effectiveMax3NoObserverOrGrowthChange !== true || g?.ordinaryRule3NoStopBypassOrCasterFilter !== true) throw new Error('Unadmitted rule3/effectiveMax3');
  if (!Number.isInteger(oldLayers) || oldLayers < 0 || oldLayers > 3) throw new RangeError('Existing layers0..3 required');
  return { incomingLayers: oldLayers < 3 ? oldLayers + 1 : 1, stopAllEligibleSameIdContexts: oldLayers !== 0, combineId: 206001 as const, filterByCaster: false as const, requiresCompletedOldLeaveBeforeNewEnter: oldLayers !== 0 };
}
/** Nominal full-span event rescale only, after all effective duration modifiers were admitted absent. */
export function nativeJungleProjectileSlowNominalDurationPrepared(g: { noOverrideSourceObserversFunction148OrTargetDurationModifiers: true; ordinaryScalableDurationAndUnchangedRows: true }) {
  if (g?.noOverrideSourceObserversFunction148OrTargetDurationModifiers !== true || g?.ordinaryScalableDurationAndUnchangedRows !== true) throw new Error('Effective status duration not admitted');
  return { authoredProgramMs: 1000 as const, actionDurationMs: 2000 as const, skillFuncDurationMs: 2000 as const, normalPerFrameReapplication: false as const, clock: 'accepted effect Action local integer milliseconds' as const };
}
