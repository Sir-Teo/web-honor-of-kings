import {NATIVE_STRUCTURE_PROJECTILE_PROFILES,nativeStructureProjectileSpatialStep,nativeStructureProjectileHitRequest,type NativeStructureProjectileSkillId} from './native-structure-projectile';
import {nativeStructureConditionalTrackClock} from './native-structure-branch';
import {nativeStructureMovementTrackClockPrepared,nativeStructureZeroStartTickPrepared,type NativeStructureMovementClockState} from './native-structure-release-schedule';
import type {NativeRawPoint} from './native-movement';

const ADMISSION={selectedTrackConditionsAdmitted:true,actualTrackClockAndActionUpdateAdmitted:true,unchangedFullTemplateDefaults:true,
  originalFreshChildNoRemapOrOverrides:true,sameCellZeroInteger:true} as const;
/** Browser supplies a fresh unit-rate child, source birth, stable victim and
 * selected track. Tower publication and accepted damage-count snapshots are
 * separate caller inputs. No target search, candidate query or HP here. */
export interface BrowserStructureFlight {
  readonly skillId:NativeStructureProjectileSkillId;readonly targetId:number;readonly trackId:number|undefined;
  positionRaw:NativeRawPoint;childMs:number;trackMs:number;trackActivated:boolean;
  movement:NativeStructureMovementClockState;reached:boolean;hitConsumed:boolean;
  objectStopRequested:boolean;childEnded:boolean;unsupported:string|null;
}
export function createBrowserStructureFlight(skillId:NativeStructureProjectileSkillId,targetId:number,trackId:number|undefined,birth:NativeRawPoint):BrowserStructureFlight{
  const profile=NATIVE_STRUCTURE_PROJECTILE_PROFILES[skillId];
  if(!profile||!Number.isSafeInteger(targetId)||targetId<=0||(trackId!==undefined&&!profile.movement.some(t=>t.trackId===trackId))||
    Object.values(birth).some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))throw new RangeError('Pinned source structure/track, stable target and raw birth required');
  return{skillId,targetId,trackId,positionRaw:{...birth},childMs:0,trackMs:0,trackActivated:false,movement:{entered:false,left:false,previousRelativeMs:0},
    reached:false,hitConsumed:false,objectStopRequested:false,childEnded:false,unsupported:null};
}
/** One chosen browser manager pass. Conditional tracks receive the SAME-pass
 * effective delta at first activation. Fresh equality does not enter Duration.
 * Source StopTrack0 requests deferred object removal; residual child Action
 * lifetime stays separate from its one-shot hit and renderable physical pose. */
export function advanceBrowserStructureFlight(flight:BrowserStructureFlight,deltaMs:number,currentDestination:NativeRawPoint|null,browserHitTickAdmitted:boolean){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647-flight.childMs)throw new RangeError('Bounded nonnegative child milliseconds required');
  if(flight.childEnded)return[];
  const profile=NATIVE_STRUCTURE_PROJECTILE_PROFILES[flight.skillId],previous=Math.min(flight.childMs,profile.childDeclaredMs);
  flight.childMs+=deltaMs;
  if(!currentDestination){flight.childEnded=true;flight.objectStopRequested=true;return[];}
  const now=Math.min(flight.childMs,profile.childDeclaredMs),effectiveDelta=now-previous;
  if(flight.trackId!==undefined&&!flight.reached&&!flight.unsupported){
    flight.trackMs=profile.kind==='tower'?nativeStructureConditionalTrackClock(flight.trackMs,effectiveDelta,!flight.trackActivated,true):now;
    if(effectiveDelta>0)flight.trackActivated=true;
    const track=profile.movement.find(t=>t.trackId===flight.trackId)!;
    if(!flight.movement.entered&&flight.trackMs>track.endMs){
      // Actual Game steps stay below100ms. A first sample skipping the entire
      // native Duration is outside the source helper's admitted branch.
      flight.unsupported='fresh movement window skipped';
    }else{
      const clock=nativeStructureMovementTrackClockPrepared(flight.skillId,flight.trackId,flight.movement,flight.trackMs,true);
      flight.movement=clock.state;
      if(clock.kind==='update'){
        const moved=nativeStructureProjectileSpatialStep(flight.skillId,flight.trackId,flight.positionRaw,currentDestination,clock.deltaActionMs,ADMISSION);
        flight.positionRaw=moved.requestedPositionRaw;flight.reached=moved.arrivalCandidate;
      }
    }
  }
  let requests:ReturnType<typeof nativeStructureProjectileHitRequest>['requests']=[];
  if(flight.reached&&flight.trackId!==undefined&&!flight.hitConsumed){
    // Conditional stop/hit tracks begin at0 with their own activation clock.
    const tick=nativeStructureZeroStartTickPrepared(effectiveDelta,false,true);
    if(tick.entered){
      flight.objectStopRequested=true;
      const hit=nativeStructureProjectileHitRequest(flight.skillId,flight.trackId,1,false,browserHitTickAdmitted,ADMISSION);
      flight.hitConsumed=hit.hitTickConsumed;requests=hit.requests;
    }
  }
  if(flight.childMs>profile.childDeclaredMs){flight.childEnded=true;flight.objectStopRequested=true;}
  return requests;
}
