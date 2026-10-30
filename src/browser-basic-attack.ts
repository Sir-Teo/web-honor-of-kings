import {nativeOrdinaryBasicAttackStep} from './native-basic-attack-profile';
import {nativeOrdinaryBasicMovementClock,nativeOrdinaryBasicHitRequests,NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS,type NativeOrdinaryRangedBasicId} from './native-basic-attack-lifecycle';
import type {NativeRawPoint} from './native-movement';
import {nativeOrdinaryBasicSpatialStep} from './native-basic-attack-spatial-step';
import {nativeOrdinaryBasicProjectileClockStep} from './native-basic-projectile-action-rate';

export interface BrowserOrdinaryBasicFlight {
  skillId:NativeOrdinaryRangedBasicId;targetId:number;positionRaw:NativeRawPoint;
  childMs:number;previousMovementMs:number;movementLeft:boolean;hitConsumed:boolean;ended:boolean;
  destinationPolicy:'source-adjusted'|'flat-proxy';
}
/** Browser supplies an unchanged ordinary A1B1, resolved birth and stable victim
 * ID. source-adjusted requires the destination producer on every pass; the
 * separate flat proxy is retained only for unsupported target identities. */
export function createBrowserOrdinaryBasicFlight(skillId:NativeOrdinaryRangedBasicId,targetId:number,positionRaw:NativeRawPoint,destinationPolicy:BrowserOrdinaryBasicFlight['destinationPolicy']='flat-proxy'):BrowserOrdinaryBasicFlight{
  return{skillId,targetId,positionRaw:{...positionRaw},childMs:0,previousMovementMs:0,movementLeft:false,hitConsumed:false,ended:false,destinationPolicy};
}
/** One chosen browser child pass. The result emits source requests only;
 * Game separately owns recipient policy, amount snapshots and HP application. */
export function advanceBrowserOrdinaryBasicFlight(flight:BrowserOrdinaryBasicFlight,deltaMs:number,destination:NativeRawPoint|null,browserRecipientAdmitted:boolean){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>10000)throw new RangeError('Bounded integer child action delta required');
  if(flight.ended)return[];
  flight.childMs=nativeOrdinaryBasicProjectileClockStep(flight.childMs,deltaMs,{rootSkillId:flight.skillId,selectedOrdinaryFreshA1B1Admitted:true,
    freshActionResetAndNoLaterRateWriterAdmitted:true,resetRate:{numerator:1n,denominator:1n},childAuxiliary150Return:0,standardUnmodifiedSpawnDefaultsAdmitted:true});
  if(!destination||flight.childMs>NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS[flight.skillId].declaredChildMs){flight.ended=true;return[];}
  const clock=nativeOrdinaryBasicMovementClock(flight.skillId,flight.previousMovementMs,flight.childMs,flight.movementLeft);
  if(clock.kind==='waiting')return[];
  if(clock.kind!=='update'){flight.movementLeft=flight.movementLeft||clock.kind==='leave';return[];}
  flight.previousMovementMs=clock.previousRelativeMs;
  const moved=flight.destinationPolicy==='source-adjusted'?nativeOrdinaryBasicSpatialStep({skillId:flight.skillId,positionRaw:flight.positionRaw,resolvedDestinationRaw:destination,deltaActionMs:clock.deltaActionMs,
    ordinaryMoveTypeZeroGravityZero:true,sourceDestinationProducerResolved:true,sameCellZeroInteger:true,noRuntimeMovementOverrides:true,targetStillValid:true}):
    nativeOrdinaryBasicAttackStep({skillId:flight.skillId,positionRaw:flight.positionRaw,destinationRaw:destination,deltaActionMs:clock.deltaActionMs,
      ordinaryBaseAction:true,sameCoordinateTags:true,noRuntimeMovementOverrides:true,targetStillValid:true});
  flight.positionRaw='requestedPositionRaw'in moved?moved.requestedPositionRaw:moved.positionRaw;
  const dispatched=nativeOrdinaryBasicHitRequests(flight.skillId,{reachedFlag:moved.arrivalCandidate?1:0,hitTickAlreadyConsumed:flight.hitConsumed,
    originalChildContext:true,executionVictimMatchesDestination:true,nativeRecipientAndCombineAdmission:browserRecipientAdmitted});
  flight.hitConsumed=dispatched.hitTickConsumed;
  // Browser removes its physical projectile when the one-shot Tick is consumed.
  // Native residual child effects/visual stop-track order remain separate.
  if(flight.hitConsumed)flight.ended=true;
  return dispatched.requests;
}
