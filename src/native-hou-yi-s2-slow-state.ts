/** Prepared source-state arithmetic; native actor/unit installation and effect lifecycle are separate. */
export const NATIVE_HOU_YI_S2_SLOW_STATE_PROOF = {
  url: '/reference/native-combat/hou-yi-s2-slow-state.json',
  sha256: '6aa8d1345c0a5e7decf38dc8adda16112b0727e5aeb2601fd5d417274e465d0a',
  completeSlowLifecycleAdmitted: false,
} as const;
const signed32 = (value: number) => Number.isInteger(value) && value >= -2147483648 && value <= 2147483647;
export function nativeHouYiS2PreparedSlowSuppressed(counter10c: number, contextBypass: boolean) {
  if (!signed32(counter10c) || typeof contextBypass !== 'boolean') throw new RangeError('Requires prepared signed32 state7 counter and resolved bypass predicate.');
  return !contextBypass && counter10c !== 0;
}
export function nativeHouYiS2PreparedSlowExit(input: {
  previousPercent64: number;
  recordedAppliedAmount114: number;
  ordinaryPercentMode: true;
  admittedSingleEffectExit: true;
}) {
  if (!signed32(input.previousPercent64) || !signed32(input.recordedAppliedAmount114)) throw new RangeError('Requires signed32 percent and saved applied amount.');
  if (input.ordinaryPercentMode !== true || input.admittedSingleEffectExit !== true) throw new Error('Requires ordinary percentage mode and one admitted exit for this exact effect instance.');
  return (input.previousPercent64 + input.recordedAppliedAmount114) | 0;
}
