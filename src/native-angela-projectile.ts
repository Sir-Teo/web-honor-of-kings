import{NATIVE_ANGELA_PROJECTILE_PROFILE as source}from'./native-angela-projectile-profile';
import{nativeOrdinarySpawnRaw}from'./native-projectile-spawn';
import{nativePrepareProjectileDestination,nativeProjectileDirectionToStoredDestination}from'./native-projectile-direction';
import{nativeProjectileNoCapStep}from'./native-projectile-kinematics';
import{createNativeProjectileEventState,advanceNativeProjectileEvent,type NativeProjectileEventState}from'./native-projectile-event';
import{createNativeProjectileHitClock,advanceNativeProjectileHitClock,type NativeProjectileHitClockState}from'./native-projectile-hit-clock';
import type{NativeRawPoint}from'./native-movement';
export interface NativeAngelaProjectileState {
  readonly childIndex:number;readonly positionRaw:NativeRawPoint;readonly forwardRaw:NativeRawPoint;readonly resolvedTargetRaw:NativeRawPoint;
  readonly velocityRaw:number;readonly requestedTimeMs:number;readonly objectEnded:boolean;readonly navHeightRaw?:number;
  readonly storedDestinationRaw?:NativeRawPoint;readonly moveClock:NativeProjectileEventState;readonly hitClocks:readonly NativeProjectileHitClockState[];
}
function child(index:number){const row=source.children[index];if(!Number.isInteger(index)||!row)throw new RangeError('S1 child index0..4 required');return row;}
/** Explicit ordinary browser baseline: root/child startup at supplied origin,
 * no overrides, absent speed buffs and already-resolved raw target. */
export function createNativeAngelaProjectile(childIndex:number,parentPositionRaw:NativeRawPoint,parentForwardRaw:NativeRawPoint,resolvedTargetRaw:NativeRawPoint,navHeightRaw?:number):NativeAngelaProjectileState{
  const row=child(childIndex),spawn=nativeOrdinarySpawnRaw(parentPositionRaw,parentForwardRaw,row.translationRaw,false);
  return{childIndex,positionRaw:spawn.position,forwardRaw:{...parentForwardRaw},resolvedTargetRaw:{...resolvedTargetRaw},navHeightRaw,
    velocityRaw:source.initialVelocityRaw,requestedTimeMs:0,objectEnded:false,moveClock:createNativeProjectileEventState(),hitClocks:row.hitTracks.map(()=>createNativeProjectileHitClock())};
}
export function advanceNativeAngelaProjectile(previous:NativeAngelaProjectileState,deltaMs:number){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647-previous.requestedTimeMs)throw new RangeError('Nonnegative signed32 projectile action delta required');
  if(previous.objectEnded)throw new RangeError('Ended projectile action cannot advance');
  const row=child(previous.childIndex),requestedTimeMs=previous.requestedTimeMs+deltaMs;
  const actionTimeMs=Math.min(requestedTimeMs,source.objectEndMs);
  const movement=advanceNativeProjectileEvent(previous.moveClock,requestedTimeMs);
  let positionRaw=previous.positionRaw,velocityRaw=previous.velocityRaw,storedDestinationRaw=previous.storedDestinationRaw;
  let movementDeltaMs:number|undefined;
  for(const event of movement.events){
    if(event.kind==='enter')storedDestinationRaw=nativePrepareProjectileDestination(positionRaw,previous.resolvedTargetRaw,source.initialVelocityRaw,source.movementLengthMs,previous.navHeightRaw).destination;
    if(event.kind==='ordinaryUpdate'){
      if(!storedDestinationRaw)throw new Error('Movement destination missing after enter');
      const step=nativeProjectileNoCapStep(positionRaw,nativeProjectileDirectionToStoredDestination(storedDestinationRaw,positionRaw),velocityRaw,source.accelerationRaw,event.delta);
      positionRaw=step.position;velocityRaw=step.velocityAfter;movementDeltaMs=event.delta;
    }
  }
  const workerRequests:{role:'nonHero'|'hero';queryBudget:number;trackIndex:number}[]=[];
  const hitClocks=row.hitTracks.map((track,index)=>{
    const result=advanceNativeProjectileHitClock(previous.hitClocks[index],actionTimeMs,track.startMs,track.endMs);
    if(result.workerInvocations)workerRequests.push({role:track.role,queryBudget:track.queryBudget,trackIndex:track.trackIndex});
    return result.state;
  });
  const state:NativeAngelaProjectileState={...previous,positionRaw,velocityRaw,storedDestinationRaw,requestedTimeMs,
    objectEnded:requestedTimeMs>source.objectEndMs,moveClock:movement.state,hitClocks};
  return{state,workerRequests,movementDeltaMs};
}
