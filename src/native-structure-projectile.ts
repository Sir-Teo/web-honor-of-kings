import {NATIVE_STRUCTURE_PROJECTILE_PROFILES,type NativeStructureProjectileSkillId} from './native-structure-projectile-profile';
import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';
import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
export {NATIVE_STRUCTURE_PROJECTILE_SOURCE,NATIVE_STRUCTURE_PROJECTILE_PROFILES,NATIVE_STRUCTURE_PROJECTILE_BY_CFG} from './native-structure-projectile-profile';
export type {NativeStructureProjectileSkillId};
function int(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 native integer required');return n;}
function time(n:number){if(int(n)<0)throw new RangeError('Nonnegative movement-track-local action milliseconds required');return n;}
function point(p:NativeRawPoint){return{x:int(p.x),y:int(p.y),z:int(p.z)};}
function selected(skillId:NativeStructureProjectileSkillId,trackId:number){
 const profile=NATIVE_STRUCTURE_PROJECTILE_PROFILES[skillId];if(!profile)throw new RangeError('Selected source structure skill required');
 const track=profile.movement.find(t=>t.trackId===trackId);if(!track)throw new RangeError('Authored structure movement track required');return{profile,track};
}
export interface NativeStructureProjectileAdmission {
 selectedTrackConditionsAdmitted:true;
 actualTrackClockAndActionUpdateAdmitted:true;
 unchangedFullTemplateDefaults:true;
 originalFreshChildNoRemapOrOverrides:true;
 sameCellZeroInteger:true;
}
function guard(g:NativeStructureProjectileAdmission){if(g.selectedTrackConditionsAdmitted!==true||g.actualTrackClockAndActionUpdateAdmitted!==true||g.unchangedFullTemplateDefaults!==true||g.originalFreshChildNoRemapOrOverrides!==true||g.sameCellZeroInteger!==true)throw new RangeError('Explicit source track/context/default/coordinate admissions required');}
/** Parent pose at actual SpawnObject enter, not cast input or current muzzle.
 * Actor0 identity and unchanged ordinary SpawnObject affine branch are supplied. */
export function nativeStructureProjectileBirth(skillId:NativeStructureProjectileSkillId,parentPositionRaw:NativeRawPoint,parentForwardRaw:NativeRawPoint,sourceActor0PoseAndOrdinarySpawnAdmitted:true){
 if(sourceActor0PoseAndOrdinarySpawnAdmitted!==true)throw new RangeError('Source actor0 and unchanged ordinary spawn branch required');
 const p=NATIVE_STRUCTURE_PROJECTILE_PROFILES[skillId];if(!p)throw new RangeError('Selected structure source skill required');
 const born=nativeOrdinarySpawnRaw(parentPositionRaw,parentForwardRaw,p.translationRaw,false);
 return{requestedPositionRaw:born.position,acceptedNativePositionObserved:false as const};
}
/** Caller supplies the selected movement track's real local clock, after any
 * conditional activation rebase. Crystal's unconditional track uses child clock.
 * The actual child driver must still admit this update. Previous relative resets0
 * at movement enter. Before start returns inactive; crossing end leaves before
 * ordinary update. This never chooses child startup/rate or wall-clock delay. */
export function nativeStructureProjectileMovementClock(skillId:NativeStructureProjectileSkillId,trackId:number,previousRelativeMs:number,currentMovementTrackMs:number,eventAlreadyLeft:boolean,g:NativeStructureProjectileAdmission){
 guard(g);const {track}=selected(skillId,trackId),previous=time(previousRelativeMs),current=time(currentMovementTrackMs);
 if(eventAlreadyLeft)return{kind:'inactive' as const,previousRelativeMs:previous};
 if(current<track.startMs)return{kind:'inactive' as const,previousRelativeMs:previous};
 if(current>track.endMs)return{kind:'leave' as const,previousRelativeMs:previous};
 const relative=current-track.startMs;if(relative<previous)throw new RangeError('Increasing relative action clock required');
 return{kind:'update' as const,deltaActionMs:relative-previous,previousRelativeMs:relative};
}
/** Same shared source MoveType0/gravity0 motion as ranged basics. Destination
 * must already include actual target height/collision-size adjustments. It can
 * be prepared with nativeOrdinaryBasicDestination under that helper's guards.
 * Requested XYZ travel uses XZ-only arrival; receiver/reached/hit are separate. */
export function nativeStructureProjectileSpatialStep(skillId:NativeStructureProjectileSkillId,trackId:number,positionRaw:NativeRawPoint,resolvedDestinationRaw:NativeRawPoint,deltaActionMs:number,g:NativeStructureProjectileAdmission){
 guard(g);const {track}=selected(skillId,trackId),p=point(positionRaw),d=point(resolvedDestinationRaw),dt=time(deltaActionMs);
 if(dt>track.endMs-track.startMs)throw new RangeError('Delta exceeds movement event window');
 const direction={x:(d.x-p.x)|0,y:(d.y-p.y)|0,z:(d.z-p.z)|0};
 if((BigInt(direction.x)**2n+BigInt(direction.y)**2n+BigInt(direction.z)**2n)<<14n>0x7fffffffffffffffn)throw new RangeError('Scaled signed64 norm overflow outside source spatial subset');
 const scalar=nativeProjectileNoCapScalar(track.velocityRaw,0,dt);if(scalar.distance<0)throw new RangeError('Wrapped negative travel outside admitted subset');
 const arrivalCandidate=BigInt(scalar.distance)**2n>=BigInt(direction.x)**2n+BigInt(direction.z)**2n;
 const displacement=nativeDirectionDisplacementRaw(direction,scalar.distance);
 return{distanceRaw:scalar.distance,arrivalCandidate,requestedPositionRaw:arrivalCandidate?d:{x:(p.x+displacement.x)|0,y:(p.y+displacement.y)|0,z:(p.z+displacement.z)|0},acceptedNativePositionObserved:false as const,damageDispatchAdmitted:false as const};
}
/** Exact combine request plan after source reached publication. Structure
 * triggerId2 can query additional candidates: never assumes victim-only damage.
 * A failed native candidate/combine admission still consumes this one-shot Tick. */
export function nativeStructureProjectileHitRequest(skillId:NativeStructureProjectileSkillId,trackId:number,reachedFlag:0|1,hitTickAlreadyConsumed:boolean,nativeRecipientAndCombineAdmission:boolean,g:NativeStructureProjectileAdmission){
 guard(g);const {track}=selected(skillId,trackId);if(reachedFlag!==0&&reachedFlag!==1)throw new RangeError('Source reached flag byte0/1 required');
 const newlyConsumed=reachedFlag===1&&!hitTickAlreadyConsumed;
 return{hitTickConsumed:hitTickAlreadyConsumed||reachedFlag===1,damageCommitted:false as const,requests:newlyConsumed&&nativeRecipientAndCombineAdmission?[{combineId:track.targetCombineId,recipient:'native-selected-candidates' as const,triggerActorId:2 as const}]:[]};
}
