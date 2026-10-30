import {NATIVE_BROWSER_JUNGLE_SCENE_GROUPS} from './native-browser-jungle-camp-profile';
import {nativeDisplayLocalPoint} from './native-movement';
import {sourceToSimulation} from './native-layout';
import type {NativeConfiguredJungleKey} from './native-jungle-configured';
export {NATIVE_BROWSER_JUNGLE_SCENE_GROUPS,NATIVE_BROWSER_JUNGLE_AUTHORED_ONLY_GROUPS,NATIVE_BROWSER_JUNGLE_CAMP_SOURCE} from './native-browser-jungle-camp-profile';
export interface NativeBrowserJungleCampMember {
 id:string;pointId:string;pointScript:string;chainIndex:number;spawnerIndex:number;cfgId:number;
 configuredKey:NativeConfiguredJungleKey;difficulty:1;serializedDifficulty:number;
 positionRaw:readonly number[];forwardRaw:readonly number[];coordinateAuthority:string;
 displayDelayMs:number;forbidSelectTimeMs:number;passiveSkillIds:readonly number[];
 pursuit:{PursuitAreaId:number;PursuitAngle:number;PursuitOrigin:{x:number;y:number;z:number};PursuitRadius:number;PursuitDir:{x:number;y:number;z:number};CosHalfAngle:number};
}
export interface NativeBrowserJungleCamp {
 id:string;observedIndex:number;classification:'ordinary-camp'|'staged-objective'|'auxiliary-spawn';
 componentPathId:string;authoredUid:number;pointOrder:number;startupDelayMs:number;spawnIntervalMs:number;
 displayDelayMs:number;invalidTimeMs:number;spawnTimes:number;schedulerRaw:Readonly<Record<string,unknown>>;
 members:readonly NativeBrowserJungleCampMember[];
}
export const NATIVE_BROWSER_ORDINARY_JUNGLE_CAMPS:readonly NativeBrowserJungleCamp[]=
 NATIVE_BROWSER_JUNGLE_SCENE_GROUPS.filter(g=>g.classification==='ordinary-camp');
/** Fixed selected-scene browser staging plan, not native initial registration, birth time or runtime order. */
export function nativeBrowserOrdinaryJungleSpawnPlan(admission:{selectedScene1cdAndOrdinarySubset:true;chosenDifficultyOne:true;authoredLinkedMembersAndRoundedChildPoses:true;browserInitializationOrder:true}){
 for(const key of ['selectedScene1cdAndOrdinarySubset','chosenDifficultyOne','authoredLinkedMembersAndRoundedChildPoses','browserInitializationOrder'] as const)
  if(admission?.[key]!==true)throw new RangeError('Explicit fixed-scene camp policy admissions required');
 return NATIVE_BROWSER_ORDINARY_JUNGLE_CAMPS.flatMap(camp=>camp.members.map(member=>{
  const [x,y,z]=member.positionRaw,positionWorld=nativeDisplayLocalPoint({x,y,z});
  return{camp,member,positionWorld,simulationPosition:sourceToSimulation(positionWorld),nativeElevation:positionWorld.y};
 }));
}
