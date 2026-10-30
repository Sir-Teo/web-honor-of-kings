/** Historical paused frame428 installed defaults; does not certify payouts or future frames. */
export const NATIVE_INCOME_CURRENT_ALLOCATION_SOURCE = Object.freeze({
  path: 'public/reference/native-entities/income-current-allocation.json',
  sha256: '78201e5c44654ad6e7b1ef72ac01dd9190a8304153b63427f6b72f26bd14efa7',
});
export const NATIVE_INCOME_OBSERVED_DEFAULTS = Object.freeze({
  frame: 428,
  logicalMs: 28248,
  managerSelector570: 0,
  alternateMapCount: 0,
  observedSoulId: 4,
  expAllocIdSupplierObserved: false,
  finalPayoutObserved: false,
  rows: Object.freeze([
    Object.freeze({ rowId: 402, targetType: 2, incomeType: 1, gridOffset: 0x200 }),
    Object.freeze({ rowId: 404, targetType: 4, incomeType: 1, gridOffset: 0x240 }),
    Object.freeze({ rowId: 419, targetType: 2, incomeType: 2, gridOffset: 0x3c0 }),
    Object.freeze({ rowId: 421, targetType: 4, incomeType: 2, gridOffset: 0x400 }),
  ]),
});
export function nativeIncomeObservedDefaultRow(targetType: 2 | 4, incomeType: 1 | 2) {
  const r = NATIVE_INCOME_OBSERVED_DEFAULTS.rows.find(r => r.targetType === targetType && r.incomeType === incomeType);
  if (!r) throw new RangeError('outside four observed default cells');
  return r;
}
