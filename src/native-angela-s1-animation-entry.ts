import {nativeAngelaS1LegacyRequest} from './native-angela-s1-animation';

/** Conditional accepted-top legacy request; predecessor original nonqueued Idle is enabled at weight1 with no active fade. */
export function nativeAngelaS1QueuedLegacyEntry(input: {
  ordinaryLegacyControllerTopRequestAdmitted: boolean;
  onlyIdlePredecessorAdmitted: boolean;
  noDeferredStart: boolean;
  effectiveSkinKey: number;
  resolvedClipLengthSeconds: number;
  unchangedEventDurationMs: number;
  originalSpell1UnityLayer: number;
  previousIdleUnityLayer: number;
}) {
  if (!input.ordinaryLegacyControllerTopRequestAdmitted || !input.onlyIdlePredecessorAdmitted || !input.noDeferredStart) {
    throw new Error('Requires accepted ordinary controller request, only Idle predecessor and no deferred start');
  }
  for (const layer of [input.originalSpell1UnityLayer, input.previousIdleUnityLayer]) {
    if (!Number.isInteger(layer) || layer < -2147483648 || layer > 2147483647) throw new Error('Requires source state signed32 Unity layers');
  }
  const request = nativeAngelaS1LegacyRequest({
    ordinaryLegacyPathAdmitted: true,
    effectiveSkinKey: input.effectiveSkinKey,
    resolvedClipLengthSeconds: input.resolvedClipLengthSeconds,
    unchangedEventDurationMs: input.unchangedEventDurationMs,
  });
  const fade = Math.fround(request.crossFadeSeconds / request.calculatedLegacyPlaySpeed);
  const fadeVelocity = Math.fround(1 / fade);
  if (fade <= Math.fround(0.001) || !Number.isFinite(fadeVelocity) || fadeVelocity <= Math.fround(0.0001)) {
    throw new Error('Outside ordinary positive fade branch; native immediate/epsilon policies require separate admission');
  }
  const sameLayer = input.originalSpell1UnityLayer === input.previousIdleUnityLayer;
  return {
    request,
    controllerRequestPriority: request.requestedLayer,
    engineCall: 'CrossFadeQueued' as const,
    queueMode: 2,
    playMode: 0,
    engineFadeSeconds: fade,
    createsFreshQueuedState: true,
    reusesOriginalSpell1Clock: false,
    initialQueuedUnwrappedTimeSeconds: 0,
    queuedUnityLayer: input.originalSpell1UnityLayer,
    queuedWrapMode: 8,
    previousIdleFadesOut: sameLayer,
    initialQueuedWeight: 0,
    initialQueuedFadeTarget: 1,
    initialQueuedWeightVelocity: fadeVelocity,
    initialIdleWeightVelocity: sameLayer ? Math.fround(-1 / fade) : 0,
    blendUpdateClockAdmitted: false,
    actualNativeControllerChosen: false,
    returnToIdleAdmitted: false,
  } as const;
}
