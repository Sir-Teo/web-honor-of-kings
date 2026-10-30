import {sampleNativeSourceAnimation} from './native-source-animation';
import {type NativeLegacyPoseClip, type NativeLegacyPoseTarget, type NativeLegacyStateSummary} from './native-legacy-pose';
import {nativeLegacyPoseProfile} from './native-legacy-pose-profile';
import {blendNativeLegacyLocalChannel} from './native-legacy-crossfade';
import {nativeAngelaS1LegacyRequest} from './native-angela-s1-animation';

const selectedEpsilon = Math.fround(0.0001);

/** Post-earlier-track boundary only: browser movement before cast does not establish this admission. */
export function nativeAngelaS1RunQueuedLegacyEntry(input: {
  ordinaryLegacyControllerTopRequestAdmitted: boolean;
  originalRunSurvivesEarlierMovementTracksAdmitted: boolean;
  onlyOriginalRunPredecessorAdmitted: boolean;
  noDeferredStart: boolean;
  effectiveSkinKey: number;
  resolvedClipLengthSeconds: number;
  unchangedEventDurationMs: number;
  originalSpell1UnityLayer: number;
  previousRunUnityLayer: number;
}) {
  if (!input.ordinaryLegacyControllerTopRequestAdmitted || !input.originalRunSurvivesEarlierMovementTracksAdmitted || !input.onlyOriginalRunPredecessorAdmitted || !input.noDeferredStart) {
    throw new Error('Requires accepted top request and original nonqueued Run still enabled weight1 without fade after earlier movement tracks');
  }
  for (const layer of [input.originalSpell1UnityLayer, input.previousRunUnityLayer]) {
    if (!Number.isInteger(layer) || layer < -2147483648 || layer > 2147483647) throw new Error('Signed32 Unity state layers required');
  }
  if (input.originalSpell1UnityLayer !== input.previousRunUnityLayer) throw new Error('Only same-layer Run/Spell1 source subset admitted');
  const request = nativeAngelaS1LegacyRequest({ordinaryLegacyPathAdmitted: true, effectiveSkinKey: input.effectiveSkinKey,
    resolvedClipLengthSeconds: input.resolvedClipLengthSeconds, unchangedEventDurationMs: input.unchangedEventDurationMs});
  const fade = Math.fround(request.crossFadeSeconds / request.calculatedLegacyPlaySpeed), velocity = Math.fround(1 / fade);
  if (fade <= Math.fround(.001) || !Number.isFinite(velocity) || velocity <= selectedEpsilon) throw new Error('Outside ordinary positive fade branch');
  return {request, controllerRequestPriority: 1, ordinaryRunRequestPriority: 0,
    engineCall: 'CrossFadeQueued' as const, queueMode: 2, playMode: 0, engineFadeSeconds: fade,
    createsFreshQueuedState: true, initialQueuedUnwrappedTimeSeconds: 0, queuedWrapMode: 8,
    queuedUnityLayer: input.originalSpell1UnityLayer, initialQueuedWeight: 0, initialRunWeight: 1,
    initialQueuedFadeTarget: 1, initialRunFadeTarget: 0,
    initialQueuedWeightVelocity: velocity, initialRunWeightVelocity: Math.fround(-1 / fade),
    earlierMovementCallbackEffectsAdmitted: false, actualNativeControllerChosen: false, returnToIdleAdmitted: false} as const;
}

/** Exact raw-source blend only after caller establishes the retained original Run at PlayAnim entry. */
export function sampleNativeAngelaRunSpell1Crossfade(
  run: NativeLegacyPoseClip, spell1: NativeLegacyPoseClip,
  runAbsoluteWrappedTime: number, spell1AbsoluteWrappedTime: number,
  target: NativeLegacyPoseTarget,
  admission: {completeStateList: boolean; states: readonly NativeLegacyStateSummary[]; alreadyWrappedAbsoluteClipTimes: boolean;
    conditionalSameLayerControllerPathAdmitted: boolean; originalRunSurvivesEarlierMovementTracksAdmitted: boolean; verifiedRunCurveSha256: string; verifiedSpell1CurveSha256: string},
) {
  const profile = nativeLegacyPoseProfile.heroes.angela;
  const same = (a: {fileKey: string; pathId: string}, b: {fileKey: string; pathId: string}) => a.fileKey === b.fileKey && a.pathId === b.pathId;
  if (!admission.originalRunSurvivesEarlierMovementTracksAdmitted || !admission.completeStateList || !admission.alreadyWrappedAbsoluteClipTimes || !admission.conditionalSameLayerControllerPathAdmitted || !same(target.rootTransform, profile.rootTransform)) throw new Error('Complete same-layer ordinary source/component/time admission required');
  const validateClip = (clip: NativeLegacyPoseClip, name: string, hash: string) => {
    const expected = profile.clips.find(entry => entry.name === name);
    if (!expected || clip.name !== name || !clip.legacy || !clip.selfClip || !same(clip.source, expected.source) || clip.source.sha256 !== expected.source.sha256 || hash !== expected.sourceCurveSha256 || clip.bindings.length !== expected.bindingCount) throw new Error('Unverified selected Angela source clip');
  };
  validateClip(run, 'Run', admission.verifiedRunCurveSha256); validateClip(spell1, 'Spell1', admission.verifiedSpell1CurveSha256);
  const runStates = admission.states.filter(state => same(state.clip, run.source));
  const spells = admission.states.filter(state => state.enabled && same(state.clip, spell1.source));
  if (runStates.length !== 1 || spells.length !== 1) throw new Error('Exactly one original Run and one enabled queued Spell1 state required');
  const runState = runStates[0], spellState = spells[0];
  for (const state of [runState, spellState]) if (!Number.isFinite(Math.fround(state.weight)) || state.weight < 0 || state.weight > 1 || state.layer !== spellState.layer) throw new Error('Finite ordinary same-layer weights required');
  for (const state of admission.states.filter(state => state.enabled)) {
    if (state !== runState && state !== spellState) throw new Error('Other enabled states are outside this two-state subset');
    if (state.blendMode !== 0 || state.mixingTransformCount !== 0 || state.layer !== spellState.layer) throw new Error('Ordinary same-layer states without mixing transforms required');
  }
  const nodes = new Map(target.nodes.map(node => [node.path, node.source]));
  if (nodes.size !== target.nodes.length || !nodes.has('')) throw new Error('Exact unique target nodes required');
  for (const [path, identity] of nodes) {
    const expected = (profile.nodes as Record<string, {fileKey: string; pathId: string}>)[path];
    if (!expected || !same(identity, expected)) throw new Error('Target path/source identity mismatch');
  }
  const keys = new Map<string, {path: string; attribute: 'position' | 'rotation' | 'scale'; width: number}>();
  const samples = [run, spell1].map((clip, index) => {
    const state = index ? spellState : runState;
    const map = new Map<string, number[]>();
    for (const binding of clip.bindings) {
      if (binding.path === null || binding.kind !== 'transform' || !['position', 'rotation', 'scale'].includes(binding.attribute) || binding.width !== (binding.attribute === 'rotation' ? 4 : 3)) throw new Error('Unresolved source binding');
      const attribute = binding.attribute as 'position' | 'rotation' | 'scale', key = binding.path + '\0' + attribute;
      if (map.has(key)) throw new Error('Duplicate source channel');
      map.set(key, []); keys.set(key, {path: binding.path, attribute, width: binding.width});
      if ((profile.nodes as Record<string, unknown>)[binding.path] && !nodes.has(binding.path)) throw new Error('Target omits source-present binding path');
    }
    if (state.enabled && Math.fround(state.weight) > selectedEpsilon) {
      const sample = sampleNativeSourceAnimation(clip, index ? spell1AbsoluteWrappedTime : runAbsoluteWrappedTime);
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
    const contributions = [runState, spellState].flatMap((state, index) => {
      const values = samples[index].get(key);
      return values?.length ? [{enabled: state.enabled, weight: state.weight, values}] : [];
    });
    const values = blendNativeLegacyLocalChannel(channel.attribute, contributions);
    if (values) poses.push({path: channel.path, attribute: channel.attribute, transform: identity, values});
    else preserved.push({path: channel.path, attribute: channel.attribute, reason: 'No selected contributing state: native no-write; preserve caller previous local value.'});
  }
  return {poses, preserved, skipped, coordinates: 'Unity source local channels; reflect once outside helper.', actualNativeControllerChosen: false, ageLeaveOrRunRecoveryAdmitted: false} as const;
}
