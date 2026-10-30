import { NATIVE_BOOT_MOVEMENT } from './native-boot-movement-profile';
import { nativeMovementBaseSpeed } from './native-movement';

type NativeBootKey = keyof typeof NATIVE_BOOT_MOVEMENT;
export type NativeBootId = NativeBootKey extends `${infer Id extends number}` ? Id : never;
/** key is caller identity only. sequence is the source uint32 effect counter,
 * not an inventory index. Entries describe one dirty native group before reconcile. */
export interface NativeBootMovementEntry {
  readonly key: string; readonly itemId: NativeBootId; readonly sequence: number;
  readonly active: boolean; readonly pendingRemoval: boolean;
}
const int32 = (v: number) => {
  if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError('Expected signed int32');
  return v;
};
const sequence = (v: number) => {
  if (!Number.isInteger(v) || v < 0 || v > 4294967295) throw new RangeError('Expected uint32 insertion sequence');
  return v;
};
export function nativeNextBootEffectSequence(current: number): number { return (sequence(current) + 1) >>> 0; }
export function nativeBootMovementDefinition(itemId: number) {
  return (NATIVE_BOOT_MOVEMENT as Readonly<Record<number, typeof NATIVE_BOOT_MOVEMENT[NativeBootKey]>>)[itemId];
}
/** Source boolean less-than, including the same-combine active preference. */
export function nativeBootEffectLess(a: NativeBootMovementEntry, b: NativeBootMovementEntry): boolean {
  const left = nativeBootMovementDefinition(a.itemId), right = nativeBootMovementDefinition(b.itemId);
  if (!left || !right) throw new RangeError('Unproven boot movement effect');
  sequence(a.sequence); sequence(b.sequence);
  if (left.effectCombineId === right.effectCombineId && a.active !== b.active) return !a.active;
  return left.buyPriceRaw !== right.buyPriceRaw ? left.buyPriceRaw < right.buyPriceRaw : a.sequence < b.sequence;
}
/** Native dirty-group reconciliation, normal inventory branch (≤32 entries).
 * Explicit insertion sort retains source first-element fast path and ties;
 * generic Array.sort/max would not express all comparator behavior. */
export function reconcileNativeBootMovement(input: readonly NativeBootMovementEntry[]) {
  if (input.length > 32) throw new RangeError('Native large-group sort branch is outside this helper');
  const keys = new Set<string>();
  for (const entry of input) {
    if (keys.has(entry.key)) throw new Error('Boot effect identities must be unique');
    keys.add(entry.key); sequence(entry.sequence);
    if (!nativeBootMovementDefinition(entry.itemId)) throw new RangeError('Unproven boot movement effect');
  }
  const transitions: { key: string; active: boolean }[] = [];
  for (const entry of input) if (entry.pendingRemoval && entry.active) transitions.push({ key: entry.key, active: false });
  const entries = input.filter(entry => !entry.pendingRemoval).map(entry => ({ ...entry }));
  for (let i = 1; i < entries.length; i++) {
    const value = entries[i];
    let position = i;
    if (nativeBootEffectLess(value, entries[0])) position = 0;
    else while (position > 0 && nativeBootEffectLess(value, entries[position - 1])) position--;
    for (let j = i; j > position; j--) entries[j] = entries[j - 1];
    entries[position] = value;
  }
  const last = entries.length - 1;
  for (let i = 0; i < entries.length; i++) {
    const active = i === last;
    if (entries[i].active !== active) transitions.push({ key: entries[i].key, active });
    entries[i] = { ...entries[i], active };
  }
  const selected = entries[last] ?? null;
  const definition = selected ? nativeBootMovementDefinition(selected.itemId) : undefined;
  return { entries, selected, flatMovementRaw: definition?.flatMovementRaw ?? 0, transitions };
}

/** Exact ordinary no-override SUBSET: base48 + boots flat58 before percent64,
 * then the normal controller floor. No other accumulator/cap is inferred. */
export function nativeBootMovementBaselineRaw(baseRaw: number, selectedFlatRaw: number, equipmentPercentBasis = 0) {
  const subtotalRaw = (int32(baseRaw) + int32(selectedFlatRaw)) | 0;
  const factor = (10000 + int32(equipmentPercentBasis)) | 0;
  const afterPercentRaw = Number(BigInt.asIntN(32, BigInt(subtotalRaw) * BigInt(factor) / 10000n));
  return { subtotalRaw, afterPercentRaw, controllerSpeedRaw: nativeMovementBaseSpeed(afterPercentRaw) };
}
