/** Native uniform point step before navigation/collision, APK12.1.1.6.
 * ARM64 ranges and executable-byte fixtures: native-combat/movement-arithmetic.json.
 * This preserves source overflow behavior, including nonphysical extreme inputs.
 * Packed cells, transforms, navigation and special movement modes are separate. */
export interface NativeRawPoint { readonly x: number; readonly y: number; readonly z: number }
export const NATIVE_MOVEMENT_SPEED_FLOOR_RAW = 1200;
export const NATIVE_POSITION_DISPLAY_SCALE = Math.fround(0.001);
const i64 = (v: bigint) => BigInt.asIntN(64, v);
const i32 = (v: bigint) => Number(BigInt.asIntN(32, v));
function checked(v: number): number {
  if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError('Native movement inputs must be signed int32 integers');
  return v;
}
function point(p: NativeRawPoint): NativeRawPoint { return { x: checked(p.x), y: checked(p.y), z: checked(p.z) }; }
/** Normal controller callback3596070; input is effective property15, not necessarily its raw table base. */
export function nativeMovementBaseSpeed(property15: number): number { return Math.max(checked(property15), NATIVE_MOVEMENT_SPEED_FLOOR_RAW); }
/** MUL W (wrap32), then signed truncation toward zero /1000, at26a1968..198c. */
export function nativeUniformTravelRaw(speedRaw: number, deltaMs: number): number {
  const n = Math.trunc(Math.imul(checked(speedRaw), checked(deltaMs)) / 1000);
  return n === 0 ? 0 : n;
}
/** 434f9f0: signed64 input below1 returns0; otherwise exact floor square root. */
export function nativeFloorSquareRoot64(value: bigint): bigint {
  const n = i64(value);
  if (n < 1n) return 0n;
  let result = 0n;
  for (let bit = 1n << 31n; bit !== 0n; bit >>= 1n) {
    const candidate = result | bit;
    if (candidate * candidate <= n) result = candidate;
  }
  return result;
}
/** 4334f84: scale by integer norm with signed nearest rounding (half away from zero
 * in the ordinary positive-denominator domain), preserving64-bit multiply/add wrap. */
function rescale(delta: NativeRawPoint, length: number): NativeRawPoint {
  const scaled = [BigInt(delta.x) << 7n, BigInt(delta.y) << 7n, BigInt(delta.z) << 7n];
  const squared = i64(scaled.reduce((sum, v) => sum + v * v, 0n));
  // Source's zero sum branch returns the original vector, even on wrapped inputs.
  if (squared === 0n) return delta;
  const denominator = BigInt(i32(nativeFloorSquareRoot64(squared)));
  if (denominator === 0n) return { x: 0, y: 0, z: 0 };
  const half = denominator / 2n;
  const component = (v: bigint): number => {
    const product = i64(v * BigInt(length));
    const sign = ((product < 0n) !== (denominator < 0n)) ? -1n : 1n;
    return i32(i64(i64(product + sign * half) / denominator));
  };
  return { x: component(scaled[0]), y: component(scaled[1]), z: component(scaled[2]) };
}
/** Shared native4334f84 direction-to-distance consumer, also independently
 * bound by projectile-integration.json. No movement cap or arrival policy. */
export function nativeDirectionDisplacementRaw(direction:NativeRawPoint,lengthRaw:number):NativeRawPoint {
  return rescale(point(direction),checked(lengthRaw));
}
/** Exact43514c8 point step. The cap compares signed64 squared distance against
 * SIGNED32(maxDistanceRaw²), so extreme travel values deliberately retain overflow. */
export function nativeMoveTowardsRaw(currentInput: NativeRawPoint, targetInput: NativeRawPoint, maxDistanceRaw: number): NativeRawPoint {
  const current = point(currentInput), target = point(targetInput), travel = checked(maxDistanceRaw);
  const delta = { x: (target.x - current.x) | 0, y: (target.y - current.y) | 0, z: (target.z - current.z) | 0 };
  const distanceSquared = i64(BigInt(delta.x) ** 2n + BigInt(delta.y) ** 2n + BigInt(delta.z) ** 2n);
  if (distanceSquared <= BigInt(Math.imul(travel, travel))) return target;
  const step = rescale(delta, travel);
  return { x: (current.x + step.x) | 0, y: (current.y + step.y) | 0, z: (current.z + step.z) | 0 };
}
export function nativeUniformMovementRaw(current: NativeRawPoint, target: NativeRawPoint, speedRaw: number, deltaMs: number): NativeRawPoint {
  return nativeMoveTowardsRaw(current, target, nativeUniformTravelRaw(speedRaw, deltaMs));
}
/** Shared-frame producer3f3995c..984: SCVTF S,W then FMUL S,S,.001f.
 * Input is a normalized native coordinate; output remains local, not assumed world. */
export function nativeDisplayLocalComponent(raw: number): number {
  return Math.fround(Math.fround(checked(raw)) * NATIVE_POSITION_DISPLAY_SCALE);
}
export function nativeDisplayLocalPoint(raw: NativeRawPoint): NativeRawPoint {
  return { x: nativeDisplayLocalComponent(raw.x), y: nativeDisplayLocalComponent(raw.y), z: nativeDisplayLocalComponent(raw.z) };
}
