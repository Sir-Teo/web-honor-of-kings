/** Prepared ordinary AGE stages. Source/profile admission is separate from live selection. */
export type NativeActionRate = Readonly<{ numerator: bigint; denominator: bigint }>;
const ROOTS = [14200, 14201, 14202, 16600, 16601, 16900, 16901];
function i32(x: number, name: string): number {
  if (!Number.isInteger(x) || x < -2147483648 || x > 2147483647) throw new RangeError(`${name}: signed32 required`);
  return x;
}
function rate(x: NativeActionRate): void {
  if (x.numerator <= 0n || x.denominator <= 0n || x.numerator > 0x7fffffffffffffffn || x.denominator > 0x7fffffffffffffffn) throw new RangeError('Positive signed64 ordinary rate required');
}
/** Values are effective getter/stage returns, never raw hero baselines or CD ratios.
 * Requires source ordinary config, executionContext+c8=0, no later rate mutation.
 * minimumRate is the admitted initialized Action setter global, not an invented cap. */
export function nativePreparedBasicActionRate(input: {
  skillId: number; ordinaryConfigAndZeroContextC8: true;
  slotDurationOverrideMs: number; actionDurationMs: number;
  effectiveProperty18: number; effectiveProperty27: number;
  decodedPropertyB4: number; configCoefficient14: number; configBase18: number;
  noInfluenceAnimationByte: number; auxiliary150Return: number;
  minimumRate: NativeActionRate;
}): NativeActionRate {
  if (!ROOTS.includes(input.skillId) || input.ordinaryConfigAndZeroContextC8 !== true) throw new RangeError('Unadmitted basic context');
  const override = i32(input.slotDurationOverrideMs, 'slot120');
  rate(input.minimumRate);
  let candidate: NativeActionRate;
  if (override !== 0) {
    candidate = { numerator: BigInt(i32(input.actionDurationMs, 'action120')), denominator: BigInt(override) };
  } else {
    const p18 = i32(input.effectiveProperty18, 'property18');
    const p27 = i32(input.effectiveProperty27, 'property27');
    const b4 = i32(input.decodedPropertyB4, 'propertyB4');
    const coefficient = i32(input.configCoefficient14, 'config14');
    const base = i32(input.configBase18, 'config18');
    const denom = ((Math.imul(coefficient, b4) + p27) + base) | 0;
    const normalized27 = denom === 0 ? 0 : Math.trunc(Math.imul(p27, 10000) / denom) | 0;
    if (!Number.isInteger(input.noInfluenceAnimationByte) || input.noInfluenceAnimationByte < 0 || input.noInfluenceAnimationByte > 255) throw new RangeError('Native animation influence byte required');
    const stats = input.noInfluenceAnimationByte === 1 ? 0 : (p18 + normalized27) | 0;
    const numerator = ((stats + i32(input.auxiliary150Return, 'auxiliary150')) + 10000) | 0;
    candidate = { numerator: BigInt(numerator), denominator: 10000n };
  }
  // Native numerator0 takes a separate absolute-evaluation/pause branch.
  rate(candidate);
  const left = BigInt.asIntN(64, candidate.numerator * input.minimumRate.denominator);
  const right = BigInt.asIntN(64, input.minimumRate.numerator * candidate.denominator);
  return left < right ? { ...input.minimumRate } : candidate;
}
/** One Action.Update increment; signed64 MUL/SDIV, signed32 local-time addition.
 * Integer fractional milliseconds are discarded each call; no fraction accumulator. */
export function nativeBasicActionClockStep(currentMs: number, deltaMs: number, installedRate: NativeActionRate): number {
  i32(currentMs, 'currentMs'); i32(deltaMs, 'deltaMs'); rate(installedRate);
  const step = installedRate.numerator === installedRate.denominator ? BigInt(deltaMs)
    : BigInt.asIntN(64, installedRate.numerator * BigInt(deltaMs)) / installedRate.denominator;
  return Number(BigInt.asIntN(32, BigInt(currentMs) + BigInt.asIntN(32, step)));
}
/** Native PlayAnimDuration enter packet: signed64→double division→Float32,
 * then Float32 multiplication by playSpeed. Managed/controller branch owns use. */
export function nativeBasicAnimationRateCandidate(installedRate: NativeActionRate, playSpeed: number): number {
  rate(installedRate);
  if (!Number.isFinite(playSpeed)) throw new RangeError('Finite playSpeed required');
  return Math.fround(Math.fround(Number(installedRate.numerator) / Number(installedRate.denominator)) * Math.fround(playSpeed));
}
/** Conditional named managed speedType0 consumer, after native packet delivery.
 * The caller admits the installed path and clamped clip window; no state entry,
 * crossfade, interruption or animation-clock selection is inferred. */
export function nativeBasicAnimationSpeed(input: {
  installedOrdinaryManagedPathAdmitted: true; installedRate: NativeActionRate;
  playSpeed: number; speedRatio: number; legacy: boolean; loop: boolean;
  clampedStartSeconds: number; clampedEndSeconds: number; eventDurationMs: number;
}): number {
  if (input.installedOrdinaryManagedPathAdmitted !== true) throw new RangeError('Installed managed path must be admitted');
  for (const value of [input.speedRatio, input.clampedStartSeconds, input.clampedEndSeconds]) if (!Number.isFinite(value)) throw new RangeError('Finite native Float32 fields required');
  i32(input.eventDurationMs, 'eventDurationMs');
  const candidate = nativeBasicAnimationRateCandidate(input.installedRate, input.playSpeed);
  let speed = Math.fround(candidate * Math.fround(input.speedRatio));
  const eventSeconds = Math.fround(Math.fround(input.eventDurationMs) * Math.fround(.001));
  if (!input.loop && input.legacy && eventSeconds > 0) {
    const window = Math.fround(Math.fround(input.clampedEndSeconds) - Math.fround(input.clampedStartSeconds));
    speed = Math.fround(speed * Math.fround(window / eventSeconds));
  }
  return speed;
}
