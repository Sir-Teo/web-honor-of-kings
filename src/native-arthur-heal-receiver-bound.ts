/** Original 2fe87f0 only. Inputs are supplied source-stage values, not HP. */
export function nativeArthurHealReceiverRatioBound(amount: number, ratioRaw: number, downstreamBound: number): number {
  for (const v of [amount, ratioRaw, downstreamBound]) {
    if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError('Source int32 input required');
  }
  const product = Math.imul(amount, ratioRaw);
  return Math.max(Math.trunc(product / 10000), downstreamBound);
}
