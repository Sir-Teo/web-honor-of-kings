import {NATIVE_HOU_YI_S1} from './native-hou-yi-s1-profile';
import {nativeHouYiS1MainSpatialStepPrepared} from './native-hou-yi-s1';
import type {NativeRawPoint} from './native-movement';

/** Fresh selected S1 main children under the explicit browser unit-rate/no-aux
 * policy. Birth, immediate startup scheduling, snapshots and HP are caller-owned. */
export interface BrowserHouYiS1Flight {
  childIndex:0|1|2|3;targetId:number;positionRaw:NativeRawPoint;velocityRaw:number;
  childMs:number;previousRelativeMs:number;entered:boolean;left:boolean;hitConsumed:boolean;ended:boolean;
}
export function createBrowserHouYiS1Flight(childIndex:0|1|2|3,targetId:number,positionRaw:NativeRawPoint):BrowserHouYiS1Flight{
  if(![0,1,2,3].includes(childIndex)||!Number.isSafeInteger(targetId)||Object.values(positionRaw).some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))throw new RangeError('Source S1 child, stable target and raw position required');
  return{childIndex,targetId,positionRaw:{...positionRaw},velocityRaw:NATIVE_HOU_YI_S1.children[childIndex].initialVelocityRaw,
    childMs:0,previousRelativeMs:0,entered:false,left:false,hitConsumed:false,ended:false};
}
export function advanceBrowserHouYiS1Flight(flight:BrowserHouYiS1Flight,deltaMs:number,destination:NativeRawPoint|null,browserRecipientAdmitted:boolean){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647-flight.childMs)throw new RangeError('Nonnegative bounded child delta required');
  if(flight.ended)return null;
  const source=NATIVE_HOU_YI_S1.children[flight.childIndex];flight.childMs+=deltaMs;
  if(!destination||flight.childMs>source.objectEndMs){flight.ended=true;return null;}
  const time=Math.min(flight.childMs,source.actionLengthMs);
  if(flight.left||(!flight.entered&&time<=source.moveStartMs))return null;
  flight.entered=true;
  if(time>source.moveEndMs){flight.left=true;return null;}
  const relative=time-source.moveStartMs;
  const moved=nativeHouYiS1MainSpatialStepPrepared(flight.childIndex,flight.positionRaw,destination,flight.velocityRaw,relative-flight.previousRelativeMs,{
    ordinaryMove0ZeroGravityNoCapNoOverrides:true,nativeDestinationProducerAndValidTargetResolved:true,sameCellAndAcceptedBranch:true});
  flight.previousRelativeMs=relative;flight.positionRaw=moved.requestedPositionRaw;flight.velocityRaw=moved.velocityAfterRaw;
  if(!moved.arrivalCandidate||flight.hitConsumed)return null;
  flight.hitConsumed=true;flight.ended=true;
  if(!browserRecipientAdmitted)return null;
  return{targetId:flight.targetId,physicalCombineId:source.physicalCombineId,magicCombineId:source.magicCombineId,param15Raw:10 as const,
    selfProducer:flight.childIndex===0?'s1-normal-main' as const:flight.childIndex===1?'s1-strengthened-main' as const:'s1-strengthened-side' as const};
}
