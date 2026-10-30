/** Authored16600 control contributions. Effective actor movement/cast arbitration belongs to the caller. */
export function nativeArthurS2Lifecycle(input: {
  ordinary16600SourceContextAdmitted: boolean;
  unchangedRootAndChildProgramsAdmitted: boolean;
  registeredMecanimWrapperRouteAdmitted: boolean;
}) {
  if (!input.ordinary16600SourceContextAdmitted || !input.unchangedRootAndChildProgramsAdmitted) throw new Error('Requires unchanged ordinary16600 S2 source/context');
  return {
    rootActionDeclaredMs: 30,
    childActionDeclaredMs: 1000,
    childControlEvent: {startMs: 0, durationMs: 200, forbidSkillAbort: true, delaySkillAbort: true,
      forbidMove: false, forbidMoveButCanRotate: false, forbidBTMoveOnly: false, forbidMoveRotate: false,
      abortMove: false, forbidSkill: false, forbidFilterSkill0: false, forbidContinueCommonAttack: false},
    heroAnimationEvent: {startMs: 0, durationMs: 950, clipName: 'Spell2', loop: true,
      requestedLayer: 1, crossFadeSeconds: Math.fround(.1), startTimeArgument: 0,
      applyActionSpeed: false, playNextAnim: true, recoverAfterBreak: false, recoverPlayingTime: false,
      conditionalMecanimRequestSpeed: input.registeredMecanimWrapperRouteAdmitted ? 1 : null},
    independentSelfEffectDeclaredMs: 5000,
    sourceContributesMovementForbid: false,
    sourceContributesBasicAttackSkillForbid: false,
    effectiveCanMoveAdmitted: false,
    effectiveCanBasicAttackAdmitted: false,
    effectiveCanCastOtherSkillAdmitted: false,
    childStartRelativeToRootClockAdmitted: false,
    currentMecanimSubtypeOrAnimatorLayerAdmitted: false,
    animationClockResetOrCrossfadeKernelAdmitted: false,
    interruptionAndReturnToIdleAdmitted: false,
  } as const;
}
