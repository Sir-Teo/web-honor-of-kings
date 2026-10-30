export const NATIVE_S2_INITIAL_CONTROL_SOURCE={proofUrl:'/reference/native-combat/angela-s2-initial-control.json',proofSha256:'76f07ce3d763d4816956ad87a036105723e9bda87d58b9c22606c39d317b393c',combineId:142291,controlledActionActor:1,nominalActionDurationMs:1000,authoredActionDurationMs:1500,initialDirectHurt:false,separatePoolSecondaryCombineId:142290} as const;
export interface NativeS2InitialControlAdmission {
 ordinaryUnchanged142291TargetPath:true; validCandidateAndController:true;
 actionEnteredAndEnabled:true; noExplicitOrPropertyDurationOverride:true;
 noSourceDurationModifier:true; noTargetControlDurationAdjustment:true;
 noActionTimeScalingOrExternalStop:true; noForbidTemplateOrSkillFilterOverride:true;
}
/** This effect's contribution only, sampled on its own native action-local clock.
 * Duration is supplied by row142291 (1000) rather than pool142290 (1500).
 * Exact equality still runs; ordinary crossing stops/leaves this effect. Other
 * stacked contributions can keep the actor blocked after this one is removed.
 */
export function sampleNativeS2InitialControl(actionRelativeMs:number,admission:NativeS2InitialControlAdmission){
 for(const k of ['ordinaryUnchanged142291TargetPath','validCandidateAndController','actionEnteredAndEnabled','noExplicitOrPropertyDurationOverride','noSourceDurationModifier','noTargetControlDurationAdjustment','noActionTimeScalingOrExternalStop','noForbidTemplateOrSkillFilterOverride'] as const)if(admission[k]!==true)throw new RangeError(`Unproved control branch: ${k}`);
 if(!Number.isSafeInteger(actionRelativeMs)||actionRelativeMs<0)throw new RangeError('Nonnegative effect action-local integer clock required');
 const effectActive=actionRelativeMs<=1000;
 return {effectActive,moveContribution:effectActive,skillContribution:effectActive,moveRotateContribution:effectActive,initialDirectHurt:false} as const;
}
