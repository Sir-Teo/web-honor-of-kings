/** Conditional source startup pass, separate from an input, render or wall-clock scheduler. */
export function nativeChildActionSchedule(input: {
  contextInitializerMode: 0 | 1 | 2 | 4;
  supportedContextInitializerAndNoLaterOverwriteAdmitted: boolean;
  freshChildActionCreatedInsideCurrentManagerSnapshot: boolean;
  noReentrantOrExtraManagerPassAdmitted: boolean;
  spawnImmediateFlag: boolean;
  frameDeltaMs: number;
}) {
  if (![0, 1, 2, 4].includes(input.contextInitializerMode) || !input.supportedContextInitializerAndNoLaterOverwriteAdmitted) throw new Error('Requires supported source context initializer and no later overwrite');
  if (!input.freshChildActionCreatedInsideCurrentManagerSnapshot || !input.noReentrantOrExtraManagerPassAdmitted) throw new Error('Requires fresh child inside a non-reentrant fixed ActionManager snapshot');
  if (!Number.isInteger(input.frameDeltaMs) || input.frameDeltaMs < 0 || input.frameDeltaMs > 0x7fffffff || typeof input.spawnImmediateFlag !== 'boolean') throw new RangeError('Requires source Boolean flag and nonnegative signed32 frame delta');
  return {
    contextImmediateOverride: false,
    initializationUpdateRequested: input.spawnImmediateFlag,
    initializationUpdateDeltaMs: input.spawnImmediateFlag ? input.frameDeltaMs : 0,
    normalUpdateInCurrentManagerSnapshot: false,
    earliestNormalUpdate: 'next-manager-pass',
    nextPassEqualsNextRenderedFrameAdmitted: false,
    absoluteInputToImpactMs: null,
  } as const;
}
