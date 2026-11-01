/** Prepared kind-3 predicate only; this does not admit a complete Buff or damage query. */
export { NATIVE_SUPERARMOR_CONTROL_SOURCE } from './native-superarmor-control-profile';

export interface NativeSuperArmorControlInput {
  readonly candidateContextValid: boolean;
  readonly useContextValid: boolean;
  readonly rowPresent: boolean;
  readonly holderValid: boolean;
  readonly kind3Count: number;
  readonly effectType: number;
  readonly ignoreImmuneMask: number;
  readonly sourceExemptionApplies: boolean;
  readonly otherImmunityPoliciesNeutral: boolean;
}

/** Returns null outside the declared ordinary numeric/provider admission. */
export function nativeSuperArmorControlPrepared(input: NativeSuperArmorControlInput):
  { readonly blockedByKind3: boolean; readonly damageImmunityEstablished: false } | null {
  if (input === null || typeof input !== 'object') return null;
  const booleans = [input.candidateContextValid, input.useContextValid, input.rowPresent,
    input.holderValid, input.sourceExemptionApplies, input.otherImmunityPoliciesNeutral];
  if (!booleans.every(value => typeof value === 'boolean') || !input.otherImmunityPoliciesNeutral ||
      !Number.isInteger(input.kind3Count) || input.kind3Count < 0 || input.kind3Count > 0x7fffffff ||
      !Number.isInteger(input.effectType) || input.effectType < 0 || input.effectType > 255 ||
      !Number.isInteger(input.ignoreImmuneMask) || input.ignoreImmuneMask < 0 || input.ignoreImmuneMask > 0xffffffff) return null;
  return {
    blockedByKind3: input.candidateContextValid && input.useContextValid && input.rowPresent &&
      input.holderValid && input.kind3Count !== 0 && (input.ignoreImmuneMask & 8) === 0 &&
      !input.sourceExemptionApplies && input.effectType === 2,
    damageImmunityEstablished: false,
  };
}
