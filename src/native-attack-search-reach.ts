/** Search-center arithmetic only. Attack-start, hit geometry and surrounding target eligibility remain separate. */
export const NATIVE_ATTACK_SEARCH_REACH_PROOF = {
  url: '/reference/native-combat/attack-search-reach.json',
  sha256: '0c07aae6b169d6194dc68d05f4787d31f3aae1534fb9d9cc457b889456048746',
} as const;
export type NativeAttackSearchReachInput = {
  originRaw: readonly [number,number,number];
  candidateRaw: readonly [number,number,number];
  effectiveSlotRangeRaw: number;
  commonNativeFrame: true;
};
const isS32 = (n:number) => Number.isInteger(n) && n >= -2147483648 && n <= 2147483647;
function validate(input:NativeAttackSearchReachInput) {
  if (input.commonNativeFrame !== true) throw new Error('Requires caller-admitted common native position frame.');
  if (!isS32(input.effectiveSlotRangeRaw)) throw new RangeError('Effective slot range must be signed32.');
  for (const p of [input.originRaw,input.candidateRaw]) if (p.length !== 3 || !p.every(isS32)) throw new RangeError('Native position requires three signed32 coordinates.');
}
/** Full source integer domain, including signed32 subtraction wrap and negative-range squaring. */
export function nativeAttackSearchCenterPredicateS32(input:NativeAttackSearchReachInput):boolean {
  validate(input);
  const dx=BigInt((input.originRaw[0]-input.candidateRaw[0])|0);
  const dz=BigInt((input.originRaw[2]-input.candidateRaw[2])|0);
  const range=BigInt(input.effectiveSlotRangeRaw);
  return range*range >= dx*dx+dz*dz;
}
/** Ordinary positive-range common-frame subset; rejects coordinate aliases caused by native delta wrapping. */
export function nativeAttackSearchReachRaw(input:NativeAttackSearchReachInput):boolean {
  validate(input);
  if (input.effectiveSlotRangeRaw < 0) throw new RangeError('Ordinary search range must be nonnegative.');
  if (!isS32(input.originRaw[0]-input.candidateRaw[0]) || !isS32(input.originRaw[2]-input.candidateRaw[2]))
    throw new RangeError('Ordinary search subset rejects signed32 coordinate-delta wrap.');
  return nativeAttackSearchCenterPredicateS32(input);
}
