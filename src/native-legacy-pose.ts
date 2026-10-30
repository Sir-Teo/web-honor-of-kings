import {sampleNativeSourceAnimation, type NativeSourceAnimationClip} from './native-source-animation';
import {nativeLegacyPoseProfile} from './native-legacy-pose-profile';

export interface NativeLegacySourceIdentity { fileKey: string; pathId: string; sha256?: string }
export interface NativeLegacyPoseClip extends NativeSourceAnimationClip { source: NativeLegacySourceIdentity & {sha256: string} }
export interface NativeLegacyPoseTarget {
  rootTransform: NativeLegacySourceIdentity;
  /** Exact paths relative to the source Animation component root, including empty root path. */
  nodes: readonly {path: string; source: NativeLegacySourceIdentity}[];
}
export interface NativeLegacyStateSummary {
  enabled: boolean;
  weight: number;
  layer: number;
  blendMode: number;
  mixingTransformCount: number;
  clip: NativeLegacySourceIdentity;
}
export interface NativeLegacySingleClipAdmission {
  /** SHA256 of the curve JSON bytes already verified by the caller's loader. */
  verifiedSourceCurveSha256: string;
  /** Caller must supply the whole current component state list, not just the selected state. */
  completeStateList: boolean;
  states: readonly NativeLegacyStateSummary[];
  /** Caller owns native time wrapping, speed and repeat/stop policy. */
  alreadyWrappedAbsoluteClipTime: boolean;
  sourceAbsentPathPolicy: 'reject' | 'report-native-skips';
}
export interface NativeLegacyPoseOverride {
  bindingIndex: number;
  path: string;
  transform: {fileKey: string; pathId: string};
  attribute: 'position' | 'rotation' | 'scale';
  values: number[];
}
interface Profile {
  rootTransform: NativeLegacySourceIdentity;
  nodes: Record<string, NativeLegacySourceIdentity>;
  clips: readonly {name: string; source: NativeLegacySourceIdentity; bindingCount: number; sourceCurveSha256: string}[];
}
export const nativeLegacyPoseEvidence = {url: nativeLegacyPoseProfile.proofUrl, sha256: nativeLegacyPoseProfile.proofSha256} as const;
const profiles = nativeLegacyPoseProfile.heroes as unknown as Record<string, Profile>;
const sameIdentity = (a: NativeLegacySourceIdentity, b: NativeLegacySourceIdentity) => a.fileKey === b.fileKey && a.pathId === b.pathId;

/** Native ordinary kind2 branch: pairwise float32 squared sum, strict threshold, identity fallback. */
export function normalizeNativeOrdinaryQuaternion(values: readonly number[]): number[] {
  if (values.length !== 4 || !values.every(Number.isFinite)) throw new RangeError('Finite four-component native quaternion required');
  const q = values.map(Math.fround);
  if (!q.every(Number.isFinite)) throw new RangeError('Finite float32 native quaternion required');
  const squares = q.map(value => Math.fround(value * value));
  const squared = Math.fround(Math.fround(squares[0] + squares[1]) + Math.fround(squares[2] + squares[3]));
  if (!(squared > nativeLegacyPoseProfile.squaredEpsilon)) return [...nativeLegacyPoseProfile.identity];
  const length = Math.fround(Math.sqrt(squared));
  return q.map(value => Math.fround(value / length));
}

/** Pure local channel overrides under a deliberately narrow ordinary legacy state contract.
 * No app mutation, blending, time wrapping, reflection, root motion or missing-path substitution. */
export function sampleNativeLegacySingleClipPose(
  hero: string, clip: NativeLegacyPoseClip, absoluteClipTimeSeconds: number,
  target: NativeLegacyPoseTarget, admission: NativeLegacySingleClipAdmission,
) {
  const reasons: string[] = [], profile = profiles[hero];
  const rejected = () => ({admitted: false as const, reasons, poses: [] as NativeLegacyPoseOverride[], skipped: [] as {bindingIndex: number; path: string | null; attribute: string; reason: string}[]});
  if (!profile) {reasons.push('Only selected Angela/Hou Yi legacy source roots are admitted; Arthur/Mecanim is separate.'); return rejected();}
  if (!clip.legacy || !clip.selfClip) reasons.push('Clip must use retained legacy self-clip storage.');
  const sourceClip = profile.clips.find(entry => entry.name === clip.name && sameIdentity(entry.source, clip.source) && entry.source.sha256 === clip.source.sha256);
  if (!sourceClip || sourceClip.bindingCount !== clip.bindings.length) reasons.push('Source clip identity/extent is not a member of this exact prefab Animation component.');
  if (!sourceClip || admission.verifiedSourceCurveSha256 !== sourceClip.sourceCurveSha256) reasons.push('Caller must authenticate the exact source curve JSON bytes against the retained SHA256.');
  if (!sameIdentity(target.rootTransform, profile.rootTransform)) reasons.push('Animation component root source identity differs.');
  if (!admission.completeStateList) reasons.push('Complete current Animation state list is required.');
  const enabled = admission.states.filter(state => state.enabled);
  if (enabled.length !== 1) reasons.push('Exactly one enabled clip state is required.');
  const state = enabled[0];
  if (state && (state.weight !== 1 || state.layer !== 0 || state.blendMode !== 0 || state.mixingTransformCount !== 0 || !sameIdentity(state.clip, clip.source))) reasons.push('Enabled state must match selected clip at weight1/layer0/ordinary mode0/no mixing transforms.');
  if (!admission.alreadyWrappedAbsoluteClipTime) reasons.push('Caller must provide already-wrapped absolute clip time.');
  if (!['reject', 'report-native-skips'].includes(admission.sourceAbsentPathPolicy)) reasons.push('Explicit source-absent-path policy is required.');
  const targetNodes = new Map<string, NativeLegacySourceIdentity>();
  for (const node of target.nodes) {
    if (targetNodes.has(node.path)) reasons.push(`Ambiguous target path: ${node.path}`);
    targetNodes.set(node.path, node.source);
    if (!profile.nodes[node.path] || !sameIdentity(node.source, profile.nodes[node.path])) reasons.push(`Target node lacks exact source path/identity: ${node.path}`);
  }
  if (!targetNodes.has('') || !sameIdentity(targetNodes.get('')!, profile.rootTransform)) reasons.push('Target empty path does not bind the exact source root.');
  for (const binding of clip.bindings) {
    if (binding.path === null || binding.kind !== 'transform' || !['position', 'rotation', 'scale'].includes(binding.attribute) || binding.width !== (binding.attribute === 'rotation' ? 4 : 3)) reasons.push('Unresolved or unsupported source binding is not admitted.');
    else if (profile.nodes[binding.path] && !targetNodes.has(binding.path)) reasons.push(`Target omits a source-present binding path: ${binding.path}`);
    else if (!profile.nodes[binding.path] && admission.sourceAbsentPathPolicy !== 'report-native-skips') reasons.push(`Source prefab has no binding path: ${binding.path}`);
  }
  if (reasons.length) return rejected();
  const sample = sampleNativeSourceAnimation(clip, absoluteClipTimeSeconds);
  if (!sample.withinClip || sample.unsupported.length) {reasons.push(...sample.unsupported); return rejected();}
  const poses: NativeLegacyPoseOverride[] = [], skipped: {bindingIndex: number; path: string | null; attribute: string; reason: string}[] = [];
  for (const channel of sample.channels) {
    const path = channel.path!;
    const source = profile.nodes[path];
    if (!source) {skipped.push({bindingIndex: channel.bindingIndex, path, attribute: channel.attribute, reason: 'Absent from selected source prefab; reported native null-target behavior, no retargeting.'}); continue;}
    poses.push({bindingIndex: channel.bindingIndex, path, transform: {fileKey: source.fileKey, pathId: source.pathId}, attribute: channel.attribute as NativeLegacyPoseOverride['attribute'],
      values: channel.attribute === 'rotation' ? normalizeNativeOrdinaryQuaternion(channel.values) : [...channel.values]});
  }
  return {admitted: true as const, reasons, poses, skipped,
    coverage: {sourceBindings: sample.channels.length, appliedBindings: poses.length, skippedBindings: skipped.length, allSourceBindingsPresent: skipped.length === 0},
    coordinates: 'Unity source local channels; no reflection or world/root transform applied.' as const};
}
