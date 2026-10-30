import {NATIVE_JUNGLE_DISPLAY_POINT_GROUPS as GROUPS} from './native-jungle-display-spawn-profile';
export {NATIVE_JUNGLE_DISPLAY_SPAWN_SOURCE,NATIVE_JUNGLE_DISPLAY_POINT_GROUPS} from './native-jungle-display-spawn-profile';
export interface NativeJunglePointRaw {x:number;y:number;z:number}
export interface NativeJunglePreparedPointInstance {
 componentPathId:string;positionRaw:NativeJunglePointRaw;forwardRaw:NativeJunglePointRaw;
 /** Actual SpawnerActor+2c; NOT an automatic alias of the created ActorRoot+30 ID. Zero skips message1. */
 boundSpawnerVirtualObjectId:number;
 /** Actual pool lookup result; both source branches precede later display commands. */
 existingActorHandleAccepted:boolean;
}
export interface NativeJungleDisplaySpawnGuards {
 actualInitializedUnchangedSceneGroupAndResolvedNextPointChain:true;
 selectedLiteralStyle0AndOwnNonrandomPointPhysicalPoses:true;
 actualInitializedCommonFrameZeroForAllPointsAndNoConversion:true;
 selectedSpawnType1SingleMonsterMetaAndNoLaterDisable:true;
 actualUnitBoundRngDrawAndActorPoolCreationProviders:true;
 noSpecialMapOrReentrantObserverOrExtraConfigOverrides:true;
}
function xyz(p:NativeJunglePointRaw){for(const n of[p.x,p.y,p.z])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Current initialized common-frame native int32 point required');return{...p};}
/** Source request leaf for the actual authored DisplayDelay2000 group family.
 * No scheduler, timer-to-birth origin, physical actor installation or display completion is implied. */
export function nativeJungleStyle0DisplayPointRequestsPrepared(rootComponentPathId:string,points:readonly NativeJunglePreparedPointInstance[],g:NativeJungleDisplaySpawnGuards){
 for(const flag of[g.actualInitializedUnchangedSceneGroupAndResolvedNextPointChain,g.selectedLiteralStyle0AndOwnNonrandomPointPhysicalPoses,g.actualInitializedCommonFrameZeroForAllPointsAndNoConversion,g.selectedSpawnType1SingleMonsterMetaAndNoLaterDisable,g.actualUnitBoundRngDrawAndActorPoolCreationProviders,g.noSpecialMapOrReentrantObserverOrExtraConfigOverrides])if(flag!==true)throw new RangeError('Actual authored jungle point/spawner provider admissions required');
 const group=GROUPS.find(p=>p.rootComponentPathId===rootComponentPathId);if(!group||points.length!==group.points.length)throw new RangeError('Selected source group and complete resolved linked-point sequence required');
 const requests=group.points.map((p,index)=>{
  const current=points[index];if(current.componentPathId!==p.componentPathId)throw new RangeError('Source self-first then linked-vector point order required');
  if(!Number.isInteger(current.boundSpawnerVirtualObjectId)||current.boundSpawnerVirtualObjectId<0||current.boundSpawnerVirtualObjectId>0xffffffff||typeof current.existingActorHandleAccepted!=='boolean')throw new RangeError('Actual source virtual ID and pool existence branch required');
  return{componentPathId:p.componentPathId,uid:p.uid,selectionIndex:index-1,cfgId:p.cfgId,actorType:1 as const,difficultyByte:0 as const,
   positionRaw:xyz(current.positionRaw),forwardRaw:xyz(current.forwardRaw),metadataRngDrawBound:1 as const,
   actorRequest:current.existingActorHandleAccepted?'reinitialize-existing-actor' as const:'create-actor' as const,
   prepareMessage12Byte:1 as const,pointDisplayDelayMs:p.displayDelayMs,
   conditionalSpawnerMessage1:p.displayDelayMs>0&&current.boundSpawnerVirtualObjectId!==0?{targetVirtualObjectId:current.boundSpawnerVirtualObjectId,payloadByte:0 as const}:null,
   displayEvent44RawDelayMs:p.displayDelayMs,
   // Returned source object is a tracked wrapper containing the actual ActorHandle; no ID alias.
   returnedObjectKind:'tracked-wrapper' as const,displayCompletionAdmitted:false as const,effectiveCombatAvailabilityAdmitted:false as const};
 });
 return{sourceStartupDelayMs:group.startupDelayMs,groupStartUpPreDisplayMs:0 as const,groupPreDisplayMs:0 as const,requests,runtimeSpawnAdmitted:false as const};
}
