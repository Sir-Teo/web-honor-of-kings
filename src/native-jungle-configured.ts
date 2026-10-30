import {NATIVE_JUNGLE_CONFIGURED_ACTORS} from './native-jungle-configured-registry';
import {NATIVE_JUNGLE_CONFIGURED_GROWTH} from './native-jungle-configured-profile';
import {nativeMonsterDifficultyPrepared} from './native-jungle-difficulty';
import {applyNativeMinionGrowthCoefficient} from './native-minion-growth-policy';
export {NATIVE_JUNGLE_CONFIGURED_SOURCE} from './native-jungle-configured-profile';
export type NativeConfiguredJungleKey=keyof typeof NATIVE_JUNGLE_CONFIGURED_ACTORS;
export type NativeConfiguredJungleActor=(typeof NATIVE_JUNGLE_CONFIGURED_ACTORS)[NativeConfiguredJungleKey];
const i32=(n:number,label:string)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`${label} signed32 required`);return n;};
/** Raw configured identity only. Missing context/difficulty rows stay missing;
 * native fallback lookup at the actor builder is a separately owned stage. */
export function nativeJungleConfiguredActor(cfgId:number,requestedDifficulty:number,currentContextDifficulty:number):NativeConfiguredJungleActor|undefined{
 i32(cfgId,'cfgId');const difficulty=nativeMonsterDifficultyPrepared(requestedDifficulty,currentContextDifficulty);
 return (NATIVE_JUNGLE_CONFIGURED_ACTORS as Readonly<Record<string,NativeConfiguredJungleActor>>)[`${cfgId}:${difficulty}`];
}
export interface NativeJungleConfiguredStatsGuards{
 actualUnmodifiedStaticRowAndDefaultNoOverride:true;
 actualNormalValuePropertyGetterAndNoPerActorRemap:true;
 actualDynamicManagerClockMilliseconds:true;
}
/** Same ordinary read-time table86 consumer as lane actors, with the actual
 * jungle dynamic ID and its own rows. This does not allocate actors, initialize
 * current HP, refresh Game properties or resolve the native getter's guards. */
export function nativeJungleConfiguredStatsPrepared(key:NativeConfiguredJungleKey,managerMilliseconds:number,g:NativeJungleConfiguredStatsGuards){
 for(const k of ['actualUnmodifiedStaticRowAndDefaultNoOverride','actualNormalValuePropertyGetterAndNoPerActorRemap','actualDynamicManagerClockMilliseconds'] as const)if(g[k]!==true)throw new RangeError('Actual ordinary static/property/clock inputs required');
 if(i32(managerMilliseconds,'managerMilliseconds')<0)throw new RangeError('Nonnegative manager clock required');
 if(!Object.hasOwn(NATIVE_JUNGLE_CONFIGURED_ACTORS,key))throw new RangeError('Exact known jungle cfg:difficulty required');
 const actor=(NATIVE_JUNGLE_CONFIGURED_ACTORS as Readonly<Record<string,NativeConfiguredJungleActor>>)[key];if(!actor)throw new RangeError('Exact known jungle cfg:difficulty required');
 const rows=NATIVE_JUNGLE_CONFIGURED_GROWTH[String(actor.raw.dwDynamicPropertyCfg) as keyof typeof NATIVE_JUNGLE_CONFIGURED_GROWTH];
 let lo=0,hi:number=rows.length;while(lo<hi){const mid=(lo+hi)>>>1;if(rows[mid]!.dwVarPara1<managerMilliseconds)lo=mid+1;else hi=mid;}
 const row=rows[Math.max(0,Math.min(rows.length-1,lo-1))]!;
 const scale=applyNativeMinionGrowthCoefficient,raw=actor.raw;
 return{maxHp:scale(raw.iBaseHP,row.iHP),attack:scale(raw.iBaseATT,row.iAD),power:scale(raw.iBaseINT,row.iAP),
  armor:scale(raw.iBaseDEF,row.iDef),magicArmor:scale(raw.iBaseRES,row.iRes),speedRaw:scale(raw.iBaseSpeed,row.iMoveSpeed),
  attackSpeedAddRaw:row.iAtkSpdAdd,sourceRowIndex:row.sourceRowIndex,dynamicPropertyId:raw.dwDynamicPropertyCfg};
}
/** Explicit source-configured Sphere2 choice, not proof of an installed native
 * shape. This preserves physical Y and source center with signed32 addition. */
export function nativeJungleConfiguredSpherePrepared(key:NativeConfiguredJungleKey,physical:{x:number;y:number;z:number},g:{chosenConfiguredSizeXSphereAndUnchangedShape:true;actualCurrentPhysicalPoseInCommonFrameZero:true}){
 if(g.chosenConfiguredSizeXSphereAndUnchangedShape!==true||g.actualCurrentPhysicalPoseInCommonFrameZero!==true)throw new RangeError('Configured sphere and actual physical pose required');
 for(const c of ['x','y','z']as const)i32(physical[c],c);
 if(!Object.hasOwn(NATIVE_JUNGLE_CONFIGURED_ACTORS,key))return undefined;
 const shape=(NATIVE_JUNGLE_CONFIGURED_ACTORS as Readonly<Record<string,NativeConfiguredJungleActor>>)[key]?.configuredShape;
 if(!shape)return undefined;
 return{sphereCenterRaw:{x:physical.x,y:Number(BigInt.asIntN(32,BigInt(physical.y)+BigInt(shape.centerRaw[1]))),z:physical.z},
  effectiveSphereRadiusRaw:shape.browserRadiusRaw,installedTargetKind:2 as const,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true};
}
