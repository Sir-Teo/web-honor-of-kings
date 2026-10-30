import {sampleNativeSourceAnimation} from './native-source-animation';
import {normalizeNativeOrdinaryQuaternion, type NativeLegacyPoseClip, type NativeLegacyPoseTarget, type NativeLegacyStateSummary} from './native-legacy-pose';
import {nativeLegacyPoseProfile} from './native-legacy-pose-profile';

const bits = new DataView(new ArrayBuffer(4));
const fromBits = (n: number) => {bits.setUint32(0, n >>> 0, true); return bits.getFloat32(0, true);};
const toBits = (n: number) => {bits.setFloat32(0, n, true); return bits.getUint32(0, true);};
const selectedEpsilon = fromBits(0x38d1b717);

/** Exact finite binary32 FMADD/FMLA rounding, including cancellation and subnormals. */
export function fusedNativeAnimationFloat32(a: number, b: number, c: number): number {
  const values = [a, b, c].map(Math.fround);
  if (!values.every(Number.isFinite)) throw new RangeError('Finite float32 FMA operands required');
  const parts = values.map(value => {
    const raw = toBits(value), exponent = (raw >>> 23) & 255;
    return {sign: raw >>> 31, mantissa: BigInt((raw & 0x7fffff) | (exponent ? 0x800000 : 0)), exponent: exponent ? exponent - 150 : -149};
  });
  const productSign = parts[0].sign ^ parts[1].sign;
  const exponent = Math.min(parts[0].exponent + parts[1].exponent, parts[2].exponent);
  let total = (parts[0].mantissa * parts[1].mantissa << BigInt(parts[0].exponent + parts[1].exponent - exponent)) * (productSign ? -1n : 1n);
  total += (parts[2].mantissa << BigInt(parts[2].exponent - exponent)) * (parts[2].sign ? -1n : 1n);
  if (total === 0n) return productSign && parts[2].sign && parts[0].mantissa * parts[1].mantissa === 0n && parts[2].mantissa === 0n ? -0 : 0;
  const negative = total < 0n;
  if (negative) total = -total;
  let leading = total.toString(2).length - 1, power = exponent + leading;
  const rounded = (shift: number) => {
    if (shift <= 0) return total << BigInt(-shift);
    const n = BigInt(shift), integer = total >> n, remainder = total - (integer << n), half = 1n << (n - 1n);
    return integer + (remainder > half || (remainder === half && (integer & 1n) !== 0n) ? 1n : 0n);
  };
  let raw: number;
  if (power < -126) raw = Number(rounded(-149 - exponent));
  else {
    let mantissa = rounded(leading - 23);
    if (mantissa === 0x1000000n) {mantissa >>= 1n; power++;}
    raw = power > 127 ? 0x7f800000 : ((power + 127) << 23) | (Number(mantissa) & 0x7fffff);
  }
  return fromBits(raw | (negative ? 0x80000000 : 0));
}

export interface NativeLegacyFadeWeightState {
  enabled: boolean;
  weight: number;
  fading: boolean;
  targetWeight: 0 | 1;
  velocity: number;
  disableOnStrictOvershoot: boolean;
}
/** Weight-only branch; caller owns each state's absolute double sample-clock history and clip wrapping. */
export function stepNativeLegacyFadeWeight(state: NativeLegacyFadeWeightState, previousSampleClock: number, currentSampleClock: number) {
  const weight = Math.fround(state.weight), velocity = Math.fround(state.velocity);
  if (![weight, velocity, previousSampleClock, currentSampleClock].every(Number.isFinite) || weight < 0 || weight > 1 || currentSampleClock < previousSampleClock) throw new RangeError('Finite ordinary weight and monotonic clocks required');
  if ((state.targetWeight === 0 ? velocity >= 0 : velocity <= 0) || (state.disableOnStrictOvershoot && state.targetWeight !== 0)) throw new RangeError('Selected ordinary fade direction/disable policy required');
  const delta = Math.fround(currentSampleClock - previousSampleClock);
  if (!Number.isFinite(delta)) throw new RangeError('Finite native delta required');
  let next = weight, fading = state.fading, enabled = state.enabled, resetClipClock = false;
  if (enabled && fading) {
    next = fusedNativeAnimationFloat32(delta, velocity, weight);
    const over = velocity > 0 ? next > state.targetWeight : next < state.targetWeight;
    if (over) {
      next = state.targetWeight;
      fading = false;
      if (state.disableOnStrictOvershoot) {enabled = false; resetClipClock = true;}
    }
  }
  return {...state, weight: next, enabled, fading, nativeDeltaSeconds: delta, resetClipClock,
    ordinaryContributionSelected: enabled && next > selectedEpsilon};
}

export function blendNativeLegacyLocalChannel(attribute: 'position' | 'rotation' | 'scale', contributions: readonly {enabled: boolean; weight: number; values: readonly number[]}[]) {
  if (contributions.length > 2) throw new RangeError('Only ordered Idle/queued Spell1 contributions are admitted');
  const width = attribute === 'rotation' ? 4 : 3;
  for (const entry of contributions) if (entry.values.length !== width || !entry.values.every(value => Number.isFinite(Math.fround(value))) || !Number.isFinite(Math.fround(entry.weight)) || entry.weight < 0 || entry.weight > 1) throw new RangeError('Finite ordinary channel/weight required');
  const selected = contributions.filter(entry => entry.enabled && Math.fround(entry.weight) > selectedEpsilon);
  if (!selected.length) return null;
  let total = 0;
  for (const entry of selected) total = Math.fround(total + Math.fround(entry.weight));
  const inverse = total > selectedEpsilon ? Math.fround(1 / total) : 0;
  let accumulator = Array<number>(width).fill(0);
  for (const entry of selected) {
    let weight = Math.fround(Math.fround(entry.weight) * inverse);
    const values = entry.values.map(Math.fround);
    if (attribute === 'rotation') {
      const products = values.map((value, i) => Math.fround(value * accumulator[i]));
      const dot = Math.fround(Math.fround(products[0] + products[1]) + Math.fround(products[2] + products[3]));
      if (dot < 0) weight = -weight;
    }
    accumulator = accumulator.map((value, i) => fusedNativeAnimationFloat32(values[i], weight, value));
  }
  if (!accumulator.every(Number.isFinite)) throw new RangeError('Nonfinite native accumulation is outside this subset');
  return attribute === 'rotation' ? normalizeNativeOrdinaryQuaternion(accumulator) : accumulator;
}

export function sampleNativeAngelaIdleSpell1Crossfade(
  idle: NativeLegacyPoseClip, spell1: NativeLegacyPoseClip,
  idleAbsoluteWrappedTime: number, spell1AbsoluteWrappedTime: number,
  target: NativeLegacyPoseTarget,
  admission: {completeStateList: boolean; states: readonly NativeLegacyStateSummary[]; alreadyWrappedAbsoluteClipTimes: boolean;
    conditionalSameLayerControllerPathAdmitted: boolean; verifiedIdleCurveSha256: string; verifiedSpell1CurveSha256: string},
) {
  const profile = nativeLegacyPoseProfile.heroes.angela;
  const same = (a: {fileKey: string; pathId: string}, b: {fileKey: string; pathId: string}) => a.fileKey === b.fileKey && a.pathId === b.pathId;
  if (!admission.completeStateList || !admission.alreadyWrappedAbsoluteClipTimes || !admission.conditionalSameLayerControllerPathAdmitted || !same(target.rootTransform, profile.rootTransform)) throw new Error('Complete same-layer ordinary source/component/time admission required');
  const validateClip = (clip: NativeLegacyPoseClip, name: string, hash: string) => {
    const expected = profile.clips.find(entry => entry.name === name);
    if (!expected || clip.name !== name || !clip.legacy || !clip.selfClip || !same(clip.source, expected.source) || clip.source.sha256 !== expected.source.sha256 || hash !== expected.sourceCurveSha256 || clip.bindings.length !== expected.bindingCount) throw new Error('Unverified selected Angela source clip');
  };
  validateClip(idle, 'Idle', admission.verifiedIdleCurveSha256); validateClip(spell1, 'Spell1', admission.verifiedSpell1CurveSha256);
  const idleStates = admission.states.filter(state => same(state.clip, idle.source));
  const spells = admission.states.filter(state => state.enabled && same(state.clip, spell1.source));
  if (idleStates.length !== 1 || spells.length !== 1) throw new Error('Exactly one original Idle and one enabled queued Spell1 state required');
  const idleState = idleStates[0], spellState = spells[0];
  for (const state of [idleState, spellState]) if (!Number.isFinite(Math.fround(state.weight)) || state.weight < 0 || state.weight > 1 || state.layer !== spellState.layer) throw new Error('Finite ordinary same-layer weights required');
  for (const state of admission.states.filter(state => state.enabled)) {
    if (state !== idleState && state !== spellState) throw new Error('Other enabled states are outside this two-state subset');
    if (state.blendMode !== 0 || state.mixingTransformCount !== 0 || state.layer !== spellState.layer) throw new Error('Ordinary same-layer states without mixing transforms required');
  }
  const nodes = new Map(target.nodes.map(node => [node.path, node.source]));
  if (nodes.size !== target.nodes.length || !nodes.has('')) throw new Error('Exact unique target nodes required');
  for (const [path, identity] of nodes) {
    const expected = (profile.nodes as Record<string, {fileKey: string; pathId: string}>)[path];
    if (!expected || !same(identity, expected)) throw new Error('Target path/source identity mismatch');
  }
  const keys = new Map<string, {path: string; attribute: 'position' | 'rotation' | 'scale'; width: number}>();
  const samples = [idle, spell1].map((clip, index) => {
    const state = index ? spellState : idleState;
    const map = new Map<string, number[]>();
    for (const binding of clip.bindings) {
      if (binding.path === null || binding.kind !== 'transform' || !['position', 'rotation', 'scale'].includes(binding.attribute) || binding.width !== (binding.attribute === 'rotation' ? 4 : 3)) throw new Error('Unresolved source binding');
      const attribute = binding.attribute as 'position' | 'rotation' | 'scale', key = binding.path + '\0' + attribute;
      if (map.has(key)) throw new Error('Duplicate source channel');
      map.set(key, []); keys.set(key, {path: binding.path, attribute, width: binding.width});
      if ((profile.nodes as Record<string, unknown>)[binding.path] && !nodes.has(binding.path)) throw new Error('Target omits source-present binding path');
    }
    if (state.enabled && Math.fround(state.weight) > selectedEpsilon) {
      const sample = sampleNativeSourceAnimation(clip, index ? spell1AbsoluteWrappedTime : idleAbsoluteWrappedTime);
      if (!sample.withinClip || sample.unsupported.length) throw new Error('Source sample unsupported/outside clip');
      for (const channel of sample.channels) map.set(channel.path + '\0' + channel.attribute, channel.values);
    }
    return map;
  });
  const poses: {path: string; attribute: 'position' | 'rotation' | 'scale'; transform: {fileKey: string; pathId: string}; values: number[]}[] = [];
  const preserved: {path: string; attribute: string; reason: string}[] = [], skipped: {path: string; attribute: string}[] = [];
  for (const [key, channel] of keys) {
    const identity = (profile.nodes as Record<string, {fileKey: string; pathId: string}>)[channel.path];
    if (!identity) {skipped.push({path: channel.path, attribute: channel.attribute}); continue;}
    const contributions = [idleState, spellState].flatMap((state, index) => {
      const values = samples[index].get(key);
      return values?.length ? [{enabled: state.enabled, weight: state.weight, values}] : [];
    });
    const values = blendNativeLegacyLocalChannel(channel.attribute, contributions);
    if (values) poses.push({path: channel.path, attribute: channel.attribute, transform: identity, values});
    else preserved.push({path: channel.path, attribute: channel.attribute, reason: 'No selected contributing state: native no-write; preserve caller previous local value.'});
  }
  return {poses, preserved, skipped, coordinates: 'Unity source local channels; reflect once outside helper.', actualNativeControllerChosen: false, ageLeaveOrIdleRecoveryAdmitted: false} as const;
}
