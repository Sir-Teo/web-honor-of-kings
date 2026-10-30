/** Conditional source request arithmetic, not an animation controller or scheduler. */
export function nativeAngelaS1LegacyRequest(input: {
  ordinaryLegacyPathAdmitted: boolean;
  effectiveSkinKey: number;
  resolvedClipLengthSeconds: number;
  unchangedEventDurationMs: number;
}) {
  if (!input.ordinaryLegacyPathAdmitted || input.effectiveSkinKey !== 14200 || input.unchangedEventDurationMs !== 1066) {
    throw new Error('Requires caller-admitted ordinary skin14200 legacy path and unchanged S1 event');
  }
  const clipLength = Math.fround(input.resolvedClipLengthSeconds);
  if (!Number.isFinite(clipLength) || clipLength <= 0 || clipLength > 99999) {
    throw new Error('Requires a positive finite resolved clip length within the source end-time default');
  }
  const eventSeconds = Math.fround(Math.fround(1066) * Math.fround(0.001));
  return {
    clipName: 'Spell1' as const,
    sourceTrackIndex: 5,
    targetActionActorIndex: 0,
    startActionMs: 0,
    durationActionMs: 1066,
    requestedLayer: 1,
    crossFadeSeconds: Math.fround(0.15),
    sourceStartTimeDefaultSeconds: 0,
    sourceEndTimeDefaultSeconds: 99999,
    resolvedClipLengthSecondsFloat32: clipLength,
    clipWindowStartSeconds: 0,
    clampedClipWindowEndSeconds: clipLength,
    nativeEventLengthSeconds: eventSeconds,
    calculatedLegacyPlaySpeed: Math.fround(clipLength / eventSeconds),
    loop: false,
    applyActionSpeed: false,
    setNormalizeTime: false,
    playNextAnim: false,
    recoverAfterBreak: false,
    recoverPlayingTime: false,
    autoEnd: false,
    disableAutoSwitchIdleRun: false,
    actualStateClockAdmitted: false,
    returnToIdleAdmitted: false,
  } as const;
}
