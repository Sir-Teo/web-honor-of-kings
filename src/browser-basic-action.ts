import {nativeBasicAttackCycleStep} from './native-basic-attack-cycle';
import {nativePreparedBasicActionRate,nativeBasicAnimationSpeed} from './native-basic-attack-action-speed';

/** Explicit practice context: ordinary root, zero c8/slot120/property27/B4 and
 * auxiliary150, unchanged source event defaults. Actual current native writers,
 * controller installation, interruption and whole cadence remain separate. */
export function prepareBrowserBasicAction(skillId:number,effectiveProperty18:number,houYiCondition0=false){
  const step=nativeBasicAttackCycleStep(skillId,{ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,
    noDynamicChangeFieldOverridesOrAlternateSkillMapping:true,houYiCondition0});
  const rate=nativePreparedBasicActionRate({skillId,ordinaryConfigAndZeroContextC8:true,slotDurationOverrideMs:0,actionDurationMs:step.rootDeclaredMs,
    effectiveProperty18,effectiveProperty27:0,decodedPropertyB4:0,configCoefficient14:0,configBase18:0,noInfluenceAnimationByte:0,auxiliary150Return:0,
    minimumRate:{numerator:100n,denominator:1000n}});
  const clip=step.animation.retainedSourceClip;
  const animation={skillId,clipName:step.animation.clipName,clipSha256:clip.sha256,legacy:clip.legacy,clipStartSeconds:clip.start,clipEndSeconds:clip.stop,clipLengthSeconds:clip.stop-clip.start,
    speed:nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:true,installedRate:rate,playSpeed:1,speedRatio:1,
      legacy:clip.legacy,loop:false,clampedStartSeconds:clip.start,clampedEndSeconds:clip.stop,eventDurationMs:step.animation.durationMs})};
  return{rate,animation,rootDeclaredMs:step.rootDeclaredMs,forbidMove:step.forbidEvent};
}
export interface BrowserBasicAnimation {
  skillId:number;clipName:string;clipSha256:string;legacy:boolean;
  clipStartSeconds:number;clipEndSeconds:number;clipLengthSeconds:number;speed:number;
  loop?:boolean;
}
