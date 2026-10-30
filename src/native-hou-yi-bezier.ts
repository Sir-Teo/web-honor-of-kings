export const NATIVE_HOU_YI_BEZIER_SOURCE = { url: '/reference/native-combat/hou-yi-s1-bezier.json', sha256: '20dd4d656cc8bacd9f226f7677f5c0c9a909f6a2acef9526d564b378fa87a384' } as const;
import { nativeDirectionDisplacementRaw } from './native-movement';
/** Prepared native CBezier cubic kernel. This does not infer native control points or actor identity. */
export type NativeBezierPoint = readonly [number, number, number];
export type NativeBezierCubic = { start: NativeBezierPoint; end: NativeBezierPoint; x: readonly [number, number, number]; z: readonly [number, number, number] };
const i32 = (v: bigint) => Number(BigInt.asIntN(32, v));
const i64 = (v: bigint) => BigInt.asIntN(64, v);
function integer(v: number, label: string): bigint {
  if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError(label + ' must be int32');
  return BigInt(v);
}
function point(p: NativeBezierPoint): NativeBezierPoint { return p.map(v => Number(integer(v, 'coordinate'))) as unknown as NativeBezierPoint; }
function rounded(product: bigint, denominator: bigint): bigint {
  const p = i64(product); if (denominator === 0n) return 0n;
  const half = denominator / 2n;
  const sign = (p ^ denominator) < 0n ? -1n : 1n;
  return i64(p + sign * half) / denominator;
}
function gcd(a: bigint, b: bigint): bigint { while (b) [a, b] = [b, a % b]; return a; }
/** Source coefficient stage 223a098..223a0ec; all coordinates must already share the native cell. */
export function prepareNativeBezierCubic(start: NativeBezierPoint, control1: NativeBezierPoint, control2: NativeBezierPoint, end: NativeBezierPoint): NativeBezierCubic {
  start = point(start); end = point(end); control1 = point(control1); control2 = point(control2);
  const coefficients = (axis: 0 | 2): readonly [number, number, number] => {
    const s = BigInt(start[axis]), p = BigInt(control1[axis]), q = BigInt(control2[axis]), e = BigInt(end[axis]);
    return [i32(e - s - 3n * (q - p)), i32(3n * (q - p) - 3n * (p - s)), i32(3n * (p - s))];
  };
  return { start, end, x: coefficients(0), z: coefficients(2) };
}
/** Ordinary flags: no parabola, no fourth control, no path rotation, common coordinate cell. */
export function sampleNativeBezierCubic(curve: NativeBezierCubic, numerator: number, denominator: number): NativeBezierPoint {
  const n = integer(numerator, 'numerator'), d = integer(denominator, 'denominator');
  if (n < 0n || d <= 0n || n > d) throw new RangeError('sample requires 0 <= numerator <= positive denominator');
  point(curve.start); point(curve.end);
  let n2 = n * n, d2 = d * d; const divisor = gcd(n2, d2); if (divisor) { n2 /= divisor; d2 /= divisor; }
  const axis = (coefficients: readonly [number, number, number], start: number) => {
    const [a, b, c] = coefficients.map(v => integer(v, 'coefficient'));
    const first = BigInt(i32(rounded(n * a, d)));
    return i32(BigInt(start) + rounded(i64(first * n2), d2) + rounded(i64(n2 * b), d2) + rounded(i64(n * c), d));
  };
  const yDifference = BigInt(i32(BigInt(curve.start[1]) - BigInt(curve.end[1])));
  return [axis(curve.x, curve.start[0]), i32(BigInt(curve.start[1]) - rounded(n * yDifference, d)), axis(curve.z, curve.start[2])];
}
/** Source 2f00d38..d58 / 2f019b8: XZ chord duration, not arc length. */
export function nativeBezierNoAccelerationClock(initialHorizontalDistance: number, speed: number, requestedLocalMs: number): { durationMs: number; numerator: number; denominator: number; arrived: boolean } {
  const distance = integer(initialHorizontalDistance, 'distance'), velocity = integer(speed, 'speed'); integer(requestedLocalMs, 'time');
  if (distance < 0n || velocity <= 0n || requestedLocalMs < 0) throw new RangeError('nonnegative distance/time and positive speed required');
  const durationMs = i32(distance * 1000n / velocity);
  if (durationMs < 0) throw new RangeError('duration exceeds admitted positive int32 branch');
  return { durationMs, numerator: Math.min(requestedLocalMs, durationMs), denominator: durationMs, arrived: durationMs === 0 || requestedLocalMs > durationMs };
}

/** Selected default control producer. Caller must supply already-resolved/common-cell
 * start and destination. The observed initialized native90 table is exactly sin1/cos0;
 * the second normalization and signed32 multiply/divide stages still matter. */
export function prepareNativeHouYiExtraBezier(start: NativeBezierPoint, end: NativeBezierPoint, controlX: number): NativeBezierCubic {
  start = point(start); end = point(end); integer(controlX, 'controlX');
  if (![3000,2000,1000,-3000,-2000,-1000].includes(controlX)) throw new RangeError('not a selected Hou Yi extra control');
  const initial = nativeDirectionDisplacementRaw({x:(end[0]-start[0])|0,y:0,z:(end[2]-start[2])|0},1000);
  const lateral = nativeDirectionDisplacementRaw({x:initial.z,y:0,z:(-initial.x)|0},1000);
  const offset = (component:number):number => {
    const product = Math.imul(controlX,component);
    return Math.trunc(((product + (product < 0 ? -500 : 500))|0)/1000);
  };
  const control:NativeBezierPoint = [(start[0]+offset(lateral.x))|0,start[1],(start[2]+offset(lateral.z))|0];
  return prepareNativeBezierCubic(start,control,end,end);
}
