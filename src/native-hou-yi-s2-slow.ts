/** Original Afterglow slow arithmetic only. Caller owns immunity, activation and expiry. */
export const NATIVE_HOU_YI_S2_SLOW_PROOF = {
  url: '/reference/native-combat/hou-yi-s2-slow.json',
  sha256: 'fac2ee28b8ebbc0ab80b6e3e70ac9aabba84820e4e5890ad486ef639dd386b5e',
  completeSlowLifecycleAdmitted: false,
} as const;

export function nativeHouYiS2PreparedSlowPercent(input: {
  resolvedOrdinarySlotLevel: number;
  resistanceProperty44: number;
  previousPercent64: number;
  sourceOverlayOne: true;
  ordinaryPercentMode: true;
  controllerAllowsMutation: true;
}) {
  const {resolvedOrdinarySlotLevel: level, resistanceProperty44: resistance, previousPercent64: previous} = input;
  if (!Number.isInteger(level) || level < 1 || level > 65535)
    throw new RangeError('Requires positive bounded resolved source level; this is not a native rank cap.');
  if (!Number.isInteger(resistance) || resistance < 0 || resistance > 10000)
    throw new RangeError('Prepared resistance must be within the admitted 0..10000 subset.');
  if (!Number.isInteger(previous) || previous < -2147483648 || previous > 2147483647)
    throw new RangeError('Previous percent accumulator must be signed32.');
  if (input.sourceOverlayOne !== true || input.ordinaryPercentMode !== true || input.controllerAllowsMutation !== true)
    throw new Error('Requires explicit unchanged overlay1, ordinary byte94 and controller admission.');
  const sourceAmount = (1250 + Math.imul(level - 1, 250)) | 0;
  const removedAmount = resistance > 0 ? Math.trunc(Math.imul(sourceAmount, (10000 - resistance) | 0) / 10000) : sourceAmount;
  return {
    sourceAmount,
    removedAmount,
    nextPercent64: (previous - removedAmount) | 0,
    completeSlowLifecycleAdmitted: false as const,
  };
}
