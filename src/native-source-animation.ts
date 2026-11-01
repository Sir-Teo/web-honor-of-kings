/** Source scalar-channel evaluator. Does not apply poses, normalize quaternions, reflect axes, mix, or wrap time. */
export interface NativeSourceAnimationBinding {
  path: string | null;
  pathHash?: number | null;
  attribute: string;
  kind: 'transform' | 'property';
  width: number;
  scalarStart: number;
  targetClass: number;
}
export interface NativeSourceAnimationClip {
  schemaVersion: number;
  name: string;
  start: number;
  stop: number;
  legacy: boolean;
  selfClip: boolean;
  bindings: NativeSourceAnimationBinding[];
  streamCurves: {time: number; polynomial: number[]}[][];
  dense: {scalarStart: number; count: number; frameCount: number; begin: number; sampleRate: number; decodedEndpoints: number[]};
  constantScalarStart: number;
  constants: number[];
}
export interface NativeSourceAnimationSample {
  withinClip: boolean;
  clipTimeSeconds: number;
  channels: {bindingIndex: number; path: string | null; pathHash?: number | null; attribute: string; kind: 'transform' | 'property'; targetClass: number; values: number[]}[];
  unresolvedBindings: number[];
  unsupported: string[];
}
export const nativeSourceAnimationSemantics = {
  proofUrl: '/reference/native-hero-animation/curve-policy.json',
  quaternionOutput: 'Raw component curves; no SLerp, sign correction, normalization or pose application.',
  timeScope: 'Absolute retained clip time only. Native wrapping and live legacy/Mecanim mixing/application are separate.',
  precision: 'Float32 stages model retained scalar/FMLA evaluation; all-corner-case native FMA bit identity is not claimed.',
} as const;

export function sampleNativeSourceAnimation(clip: NativeSourceAnimationClip, absoluteClipTimeSeconds: number): NativeSourceAnimationSample {
  const time = Math.fround(absoluteClipTimeSeconds);
  const result: NativeSourceAnimationSample = {withinClip: false, clipTimeSeconds: time, channels: [], unresolvedBindings: [], unsupported: []};
  if (!Number.isFinite(absoluteClipTimeSeconds) || absoluteClipTimeSeconds < clip.start || absoluteClipTimeSeconds > clip.stop) {
    result.unsupported.push('Outside retained clip interval; wrap behavior is not supplied.');
    return result;
  }
  if (clip.schemaVersion !== 1 || clip.dense.scalarStart !== clip.streamCurves.length || clip.constantScalarStart !== clip.dense.scalarStart + clip.dense.count || clip.dense.decodedEndpoints.length !== clip.dense.frameCount * clip.dense.count) throw new Error('Native source channel extent mismatch');
  result.withinClip = true;
  const position = Math.fround(Math.fround(time - clip.dense.begin) * clip.dense.sampleRate);
  const integral = Math.trunc(position), fraction = Math.fround(position - integral);
  const lower = Math.min(Math.max(integral, 0), clip.dense.frameCount - 1);
  const upper = Math.min(Math.max(integral + 1, 0), clip.dense.frameCount - 1);
  const value = (scalar: number) => {
    if (scalar < clip.streamCurves.length) {
      const keys = clip.streamCurves[scalar];
      if (!keys?.length) throw new Error('Native streamed channel has no key');
      let index = 0;
      for (let next = 1; next < keys.length && keys[next].time <= time; next++) index = next;
      const key = keys[index], [a, b, c, d] = key.polynomial;
      if (key.time < -1e20) return d;
      const dt = Math.fround(time - key.time);
      return Math.fround(dt * Math.fround(dt * Math.fround(a * dt + b) + c) + d);
    }
    if (scalar >= clip.constantScalarStart) return clip.constants[scalar - clip.constantScalarStart];
    const local = scalar - clip.dense.scalarStart;
    const previous = clip.dense.decodedEndpoints[lower * clip.dense.count + local];
    const next = clip.dense.decodedEndpoints[upper * clip.dense.count + local];
    return Math.fround(previous + fraction * Math.fround(next - previous));
  };
  for (let index = 0; index < clip.bindings.length; index++) {
    const binding = clip.bindings[index];
    if (!Number.isInteger(binding.width) || binding.width < 1 || binding.width > 4 || binding.scalarStart < 0 || binding.scalarStart + binding.width > clip.constantScalarStart + clip.constants.length) throw new Error('Native source binding extent mismatch');
    const values:number[]=[];
    for(let component=0;component<binding.width;component++)values.push(value(binding.scalarStart+component));
    if (!values.every(Number.isFinite)) throw new Error('Nonfinite native source channel');
    result.channels.push({bindingIndex: index, path: binding.path, pathHash: binding.pathHash, attribute: binding.attribute, kind: binding.kind, targetClass: binding.targetClass, values});
    if (binding.path === null) result.unresolvedBindings.push(index);
  }
  return result;
}
