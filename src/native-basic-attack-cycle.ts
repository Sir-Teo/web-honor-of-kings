import {NATIVE_BASIC_ATTACK_CYCLE_STEPS} from './native-basic-attack-cycle-profile';

type OrdinaryContext = {
  ordinaryBaseSkinAndUnchangedProgramAdmitted: boolean;
  sourceActor0AndSlot0Admitted: boolean;
  noDynamicChangeFieldOverridesOrAlternateSkillMapping: boolean;
};
function context(input: OrdinaryContext) {
  if (!input.ordinaryBaseSkinAndUnchangedProgramAdmitted || !input.sourceActor0AndSlot0Admitted || !input.noDynamicChangeFieldOverridesOrAlternateSkillMapping) throw new Error('Requires unchanged ordinary basic source, actor0/slot0 and no field/skill remapping');
}
/** Authored next request and local windows, selected by actual skill ID rather than attack count. */
export function nativeBasicAttackCycleStep(skillId: number, input: OrdinaryContext & {houYiCondition0?: boolean}) {
  context(input);
  const step = NATIVE_BASIC_ATTACK_CYCLE_STEPS.find(x => x.skillId === skillId);
  if (!step) throw new RangeError('Unsupported ordinary basic skill');
  if (step.heroId === 169 && typeof input.houYiCondition0 !== 'boolean') throw new Error('Requires actual Hou Yi track condition0');
  const animation = step.animations.find(x => !x.conditions.length || x.conditions.every(c => c.value === input.houYiCondition0));
  if (!animation) throw new Error('No admitted animation request');
  return {...step, animation, effectiveCanMoveOrCastAdmitted: false, automaticAttackCadenceAdmitted: false} as const;
}
export interface NativeBasicReplacement {
  heroId: number;
  selectedSkillId: number;
  recoverySkillId: number;
  remainingMs: number;
  active: boolean;
}
/** Caller admits successful event entry and config creation; this does not predict request acceptance. */
export function nativeBasicAttackAcceptReplacement(skillId: number, input: OrdinaryContext & {
  selectedChangeEventAccepted: boolean;
  slotChangeUnitEnabledAndNewConfigAvailable: boolean;
}) : NativeBasicReplacement {
  context(input);
  if (!input.selectedChangeEventAccepted || !input.slotChangeUnitEnabledAndNewConfigAvailable) throw new Error('Requires accepted source ChangeSkill event and enabled/configured slot change unit');
  const step = NATIVE_BASIC_ATTACK_CYCLE_STEPS.find(x => x.skillId === skillId);
  if (!step) throw new RangeError('Unsupported ordinary basic skill');
  return {heroId: step.heroId, selectedSkillId: step.nextSkillId, recoverySkillId: step.recoverySkillId, remainingMs: step.effectTimeMs, active: true};
}
/** Selected change-unit update only; caller owns logical delta, update ordering and external resets. */
export function nativeBasicAttackAdvanceReplacement(state: NativeBasicReplacement, deltaMs: number, input: {
  unchangedSelectedChangeUnitAndLiveSlotAdmitted: boolean;
  noExternalOverwriteResetOrRecoveryGuards: boolean;
  paused: boolean;
}) {
  if (!input.unchangedSelectedChangeUnitAndLiveSlotAdmitted || !input.noExternalOverwriteResetOrRecoveryGuards) throw new Error('Requires unchanged source change unit, live slot and ordinary recovery branch');
  if (!Number.isInteger(deltaMs) || deltaMs < 0 || deltaMs > 0x7fffffff || !Number.isInteger(state.remainingMs) || state.remainingMs < -0x80000000 || state.remainingMs > 0x7fffffff) throw new RangeError('Requires signed32 milliseconds and nonnegative delta');
  const valid = NATIVE_BASIC_ATTACK_CYCLE_STEPS.some(x => x.heroId === state.heroId && x.nextSkillId === state.selectedSkillId && x.recoverySkillId === state.recoverySkillId);
  if (!valid) throw new Error('Unproved replacement identity');
  if (input.paused || !state.active) return {...state, recoveryRequested: false};
  const remainingMs = (state.remainingMs - deltaMs) | 0;
  const recoveryRequested = remainingMs < 0;
  return {...state, remainingMs, active: !recoveryRequested, selectedSkillId: recoveryRequested ? state.recoverySkillId : state.selectedSkillId, recoveryRequested};
}
