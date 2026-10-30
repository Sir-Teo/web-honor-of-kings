import {
 NATIVE_HOU_YI_STRENGTHENED_PROJECTILES,
 createNativeHouYiStrengthenedMoveClock,
 advanceNativeHouYiStrengthenedMoveClock,
 nativeHouYiStrengthenedSpatialStepPrepared,
 type NativeHouYiStrengthenedMoveClock,
} from './native-hou-yi-strengthened-projectiles';
import type {NativeRawPoint} from './native-movement';
/** Explicit practice bridge: caller chooses fresh source-strengthened children,
 * independent unit Action clocks/no auxiliary150, source-resolved birth/destination,
 * ordinary movement flags and same raw cell. Native current state is not observed. */
export const BROWSER_HOU_YI_STRENGTHENED_POLICY = {
 childActionRateNumerator:1,childActionRateDenominator:1,childAuxiliary150:0,
 targetLoss:'end-browser-flight',consumedTick:'remove-browser-flight',
 schedulingBirthAndHP:'caller-owned',nativeCurrentAdmission:false,
} as const;
export interface BrowserHouYiStrengthenedFlight {
 childIndex:0|1|2;targetId:number;positionRaw:NativeRawPoint;velocityRaw:number;
 clock:NativeHouYiStrengthenedMoveClock;ended:boolean;hitConsumed:boolean;
}
export interface BrowserHouYiStrengthenedRequestPlan {
 targetId:number;physicalCombineId:169010|169012;magicCombineId:169011;param15Raw:10;
 selfProducer:'strengthened-main'|'strengthened-side';
}
function point(p:NativeRawPoint):NativeRawPoint {for(const v of [p.x,p.y,p.z])if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('signed32 raw position required');return {...p};}
export function createBrowserHouYiStrengthenedFlight(childIndex:0|1|2,targetId:number,positionRaw:NativeRawPoint):BrowserHouYiStrengthenedFlight {
 if(![0,1,2].includes(childIndex)||!Number.isSafeInteger(targetId))throw new RangeError('source strengthened child0..2 and stable integer target identity required');
 return {childIndex,targetId,positionRaw:point(positionRaw),velocityRaw:NATIVE_HOU_YI_STRENGTHENED_PROJECTILES.children[childIndex].initialVelocityRaw,
  clock:createNativeHouYiStrengthenedMoveClock(),ended:false,hitConsumed:false};
}
/** One chosen browser child pass. Exactly one request object can be emitted over
 * the flight's lifetime. No snapshot selection, damage amount or HP writes here. */
export function advanceBrowserHouYiStrengthenedFlight(flight:BrowserHouYiStrengthenedFlight,deltaMs:number,resolvedDestinationRaw:NativeRawPoint|null,browserRecipientAdmitted:boolean):BrowserHouYiStrengthenedRequestPlan|null {
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647-flight.clock.requestedTimeMs||typeof browserRecipientAdmitted!=='boolean')throw new RangeError('nonnegative bounded integer child delta and explicit recipient admission required');
 if(flight.ended)return null;
 if(![0,1,2].includes(flight.childIndex))throw new RangeError('source strengthened child0..2 required');
 if(!resolvedDestinationRaw){flight.ended=true;return null;}
 const destination=point(resolvedDestinationRaw);
 // The independent1/1 child rate is a declared browser reconstruction input.
 const result=advanceNativeHouYiStrengthenedMoveClock(flight.childIndex,flight.clock,flight.clock.requestedTimeMs+deltaMs,true);
 flight.clock=result.state;
 if(result.objectAuthoredEndCrossed){flight.ended=true;return null;}
 for(const event of result.events){
  if(event.kind!=='ordinaryUpdate')continue;
  const moved=nativeHouYiStrengthenedSpatialStepPrepared({childIndex:flight.childIndex,positionRaw:flight.positionRaw,
   resolvedDestinationAtUpdateRaw:destination,velocityRaw:flight.velocityRaw,deltaActionMs:event.delta,
   ordinaryMoveTypeZeroGravityZero:true,sourceDestinationProducerResolved:true,sameCellZeroInteger:true,noRuntimeMovementOverrides:true,targetStillValid:true});
  flight.velocityRaw=moved.velocityAfterRaw;flight.positionRaw=moved.requestedPositionRaw;
  if(!moved.arrivalCandidate||flight.hitConsumed)continue;
  // A reached one-shot Tick is consumed even when its downstream recipient gate
  // denies the combines. Browser removal mirrors the ordinary flight adapter;
  // native residual child objects/effects are outside this adapter.
  flight.hitConsumed=true;flight.ended=true;
  if(!browserRecipientAdmitted)return null;
  const child=NATIVE_HOU_YI_STRENGTHENED_PROJECTILES.children[flight.childIndex];
  return {targetId:flight.targetId,physicalCombineId:child.physicalCombineId,magicCombineId:169011,param15Raw:10,
   selfProducer:flight.childIndex===0?'strengthened-main':'strengthened-side'};
 }
 return null;
}
