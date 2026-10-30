import {NATIVE_STRUCTURE_RELEASE_SCHEDULE} from './native-structure-release-schedule-profile';
import type {NativeStructureProjectileSkillId} from './native-structure-projectile-profile';
export {NATIVE_STRUCTURE_RELEASE_SCHEDULE,NATIVE_STRUCTURE_RELEASE_SCHEDULE_SOURCE} from './native-structure-release-schedule-profile';
function time(n:number){if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative int32 effective action/track time required');return n;}
export interface NativeStructureMovementClockState {entered:boolean;left:boolean;previousRelativeMs:number}
/** Stateful correction to the historical stateless movement helper's zero-entry
 * behavior. Supplied track time already includes SAME-pass conditional activation
 * delta. No child-start/rate/manager-pass or absolute time is manufactured here. */
export function nativeStructureMovementTrackClockPrepared(skillId:NativeStructureProjectileSkillId,trackId:number,state:NativeStructureMovementClockState,currentTrackMs:number,actualActionForwardPassAdmitted:true){
 if(actualActionForwardPassAdmitted!==true)throw new RangeError('Actual source Action forward pass required');
 const profile=NATIVE_STRUCTURE_RELEASE_SCHEDULE[skillId];if(!profile)throw new RangeError('Pinned structure skill required');
 const track=profile.movement.find(t=>t.trackId===trackId);if(!track)throw new RangeError('Pinned movement track required');
 const current=time(currentTrackMs),previous=time(state.previousRelativeMs);if(typeof state.entered!=='boolean'||typeof state.left!=='boolean')throw new RangeError('Explicit event state required');
 if(!state.entered&&previous!==0)throw new RangeError('Fresh movement relative clock must be0');
 if(state.left)return{kind:'inactive' as const,state:{...state},deltaActionMs:0};
 if(!state.entered&&current<=track.startMs)return{kind:'waiting' as const,state:{...state},deltaActionMs:0};
 if(current>track.endMs){if(!state.entered)throw new RangeError('First sample skipping entire Duration window is outside admitted subset');return{kind:'leave' as const,state:{...state,left:true},deltaActionMs:0};}
 const relative=current-track.startMs;if(relative<previous)throw new RangeError('Native increasing relative clock required');
 return{kind:'update' as const,state:{entered:true,left:false,previousRelativeMs:relative},deltaActionMs:relative-previous};
}
/** Source fresh Tick atlocal0 enters only on a positive actual track clock. For
 * root release, caller separately bounds effective/clamped root time to300.
 * For conditional HitTick, caller supplies its own local time, not movement age.
 * Consumption is independent of candidate/combine acceptance. */
export function nativeStructureZeroStartTickPrepared(currentTrackMs:number,consumed:boolean,actualSourceTickDriverAdmitted:true){
 if(actualSourceTickDriverAdmitted!==true||typeof consumed!=='boolean')throw new RangeError('Actual Tick driver and explicit consumption state required');
 const current=time(currentTrackMs);return{entered:!consumed&&current>0,consumed:consumed||current>0};
}
/** Raw skill flag is pinned but root flag installer is a distinct obligation.
 * Caller admits the actual effective root flag and context override asfalse.
 * A root created before the current snapshot is not automatically next-frame. */
export function nativeStructureRootStartupPrepared(skillId:NativeStructureProjectileSkillId,input:{actualRootContextImmediateFlag:false;actualLevelContextImmediateOverride:false;freshRoot:true;createdInsideActiveManagerSnapshot:boolean;noReentrantExtraPass:true}){
 if(!NATIVE_STRUCTURE_RELEASE_SCHEDULE[skillId]||input.actualRootContextImmediateFlag!==false||input.actualLevelContextImmediateOverride!==false||input.freshRoot!==true||input.noReentrantExtraPass!==true||typeof input.createdInsideActiveManagerSnapshot!=='boolean')throw new RangeError('Explicit fresh source root/default gate admissions required');
 return{initializationUpdateRequested:false as const,normalUpdateInCurrentSnapshot:input.createdInsideActiveManagerSnapshot?false as const:null,earliestNormalUpdate:input.createdInsideActiveManagerSnapshot?'next-manager-pass' as const:'caller-snapshot-order-dependent' as const,absoluteInputToReleaseMs:null};
}
