/** Source arithmetic prefix only. Recipient selection and later award policy are external. */
export const NATIVE_INCOME_SHARE_KERNEL_SOURCE = Object.freeze({
  path: 'public/reference/native-entities/income-share-kernel.json',
  sha256: 'd2aaa5757737ae63ee649cc3dab6f81b66ce7d98dd63fb75e70304626b6e8ff6',
});
export type NativeIncomeSharePrepared = {
  baseAmountRaw: number;
  recipientCount: number;
  divideType: 1 | 2 | 3;
  incomeChangeRatesRaw: readonly [number, number, number, number, number];
  incomeRateRaw: number;
  /** Both prefix observers preserve the supplied word; later recipient override is disabled. */
  observersPreserveWordsAndRecipientOverrideDisabled: true;
};
function integer(n: number, max: number, label: string): void {
  if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError(label);
}
export function nativeIncomeSharePrepared(p: NativeIncomeSharePrepared) {
  if (p.observersPreserveWordsAndRecipientOverrideDisabled !== true) throw new RangeError('prepared observer/override contract');
  integer(p.baseAmountRaw, 0xffffffff, 'uint32 reward');
  integer(p.recipientCount, 0x7fffffff, 'recipient count');
  if (![1, 2, 3].includes(p.divideType)) throw new RangeError('unsupported divide type');
  integer(p.incomeRateRaw, 0x7fffffff, 'authored nonnegative int32 rate');
  if (p.incomeChangeRatesRaw.length !== 5) throw new RangeError('five count rates');
  for (const r of p.incomeChangeRatesRaw) integer(r, 0x7fffffff, 'authored nonnegative int32 count rate');
  if (p.recipientCount === 0) return { changeRateRaw: null, afterCountRateRaw: 0, afterIncomeRateRaw: 0, shareRaw: 0 };
  const changeRateRaw = p.divideType === 3 ? 10000 : p.incomeChangeRatesRaw[Math.min(p.recipientCount, 5) - 1]!;
  // ARM MUL W wraps each product BEFORE its unsigned reciprocal division by10000.
  const afterCountRateRaw = Math.floor((Math.imul(p.baseAmountRaw, changeRateRaw) >>> 0) / 10000);
  const afterIncomeRateRaw = Math.floor((Math.imul(afterCountRateRaw, p.incomeRateRaw) >>> 0) / 10000);
  const shareRaw = p.divideType === 1 ? Math.floor(afterIncomeRateRaw / p.recipientCount) : afterIncomeRateRaw;
  return { changeRateRaw, afterCountRateRaw, afterIncomeRateRaw, shareRaw };
}

/** Explicit browser-selected rule4 ordinary lane row0 / jungle authored attackerType2/3/4 row1/2/3, first two members only. */
export function nativeRule4OrdinaryIncomeSharePrepared(p: {
  ruleId: 402 | 404 | 419 | 421;
  attackerType: 2 | 3 | 4;
  memberIndex: 0 | 1;
  baseAmountRaw: number;
  recipientCount: number;
  observersPreserveWordsAndRecipientOverrideDisabled: true;
}) {
  if (![402, 404, 419, 421].includes(p.ruleId) || ![2, 3, 4].includes(p.attackerType) || ![0, 1].includes(p.memberIndex)) throw new RangeError('ordinary rule4 member');
  const gold = p.ruleId === 419 || p.ruleId === 421;
  const memberChooseType = p.memberIndex === 0 ? 2 : 3;
  const divideType = p.memberIndex === 0 && !gold ? 1 : 2;
  const incomeRateRaw = p.ruleId === 404 && p.attackerType === 2 ? 0 : p.memberIndex === 0 ? 10000 : gold ? 5000 : 2000;
  return {
    ...nativeIncomeSharePrepared({ ...p, divideType, incomeRateRaw,
      incomeChangeRatesRaw: gold ? [10000, 8000, 5500, 4300, 3700] : [10000, 10000, 10000, 10000, 10000] }),
    attackerType: p.attackerType,
    attackRuleIndex: p.ruleId === 404 || p.ruleId === 421 ? p.attackerType - 1 : 0,
    memberChooseType, divideType, incomeRateRaw,
  };
}

/** Separate member6 branch arithmetic; caller supplies the actual getter result and prefix.
 * It is not used by the ordinary RANGE2/LAST3 source caller. */
export function nativeIncomeRecipientOverridePrepared(p: {
  baseAmountRaw: number; recipientCount: number; divideType: 1 | 2 | 3;
  changeRateRaw: number; incomeRateRaw: number; getterRaw: number; prefixShareRaw: number;
}) {
  integer(p.baseAmountRaw, 0xffffffff, 'uint32 base');
  integer(p.recipientCount, 0x7fffffff, 'count');
  integer(p.changeRateRaw, 0x7fffffff, 'count rate');
  integer(p.incomeRateRaw, 0x7fffffff, 'income rate');
  integer(p.prefixShareRaw, 0xffffffff, 'uint32 prefix');
  if (!Number.isInteger(p.getterRaw) || p.getterRaw < -0x80000000 || p.getterRaw > 0x7fffffff || p.recipientCount === 0 || ![1,2,3].includes(p.divideType)) throw new RangeError('prepared override');
  if (p.getterRaw < 1) return p.prefixShareRaw;
  const numerator = BigInt.asIntN(64, BigInt(p.changeRateRaw) * BigInt(p.baseAmountRaw) * BigInt(p.incomeRateRaw) * BigInt(p.getterRaw));
  const denominator = BigInt.asIntN(64, 1000000000000n * BigInt(p.divideType === 1 ? p.recipientCount : 1));
  return Number(BigInt.asUintN(32, denominator === 0n ? 0n : numerator / denominator));
}
