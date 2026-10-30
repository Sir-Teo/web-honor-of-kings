export {NATIVE_STRUCTURE_BRANCH_SOURCE} from './native-structure-branch-profile';
function integer(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 source integer required');return n;}
/** Source TowerAttackCount writes only after valid structure/key admission.
 * Its default1 applies unless target+60 is a valid type0 actor/controller.
 * Source failure to publish is NOT synthesized as1 by this helper. */
export function nativeTowerPublishedCount(input:{validSourceOrganAndCountKeyAdmitted:true;validCurrentType0TargetController:boolean;organControllerCount654:number}){
 if(input.validSourceOrganAndCountKeyAdmitted!==true)throw new RangeError('Source organ and count key write admission required');
 return input.validCurrentType0TargetController?integer(input.organControllerCount654):1;
}
/** Source NewCheck equality tracks3/4/6/7 feed OR track13. Check10 uses>=5
 * for track14. Caller supplies an actual published/read native count. */
export function nativeTowerMovementTrack(publishedCount:number):13|14|undefined{
 const count=integer(publishedCount);return count>=1&&count<=4?13:count>=5?14:undefined;
}
/** Source conditional Start clears68/6c; SAME Action pass then adds its actual
 * effective/clamped delta108. First update therefore receives that delta,
 * not automatically0 or time since the end of an activation update.
 * This does not choose child startup, rate, frameperiod or actor scheduling. */
export function nativeStructureConditionalTrackClock(previousTrackMs:number,effectiveActionDeltaMs:number,freshlyActivated:boolean,sourceActionForwardUpdateAdmitted:true){
 if(sourceActionForwardUpdateAdmitted!==true)throw new RangeError('Actual source Action forward update required');
 const previous=integer(previousTrackMs),delta=integer(effectiveActionDeltaMs);
 if(previous<0||delta<0)throw new RangeError('Ordinary nonnegative clock subset required');
 const next=((freshlyActivated?0:previous)+delta)|0;if(next<0)throw new RangeError('Wrapped negative clock outside ordinary subset');return next;
}
