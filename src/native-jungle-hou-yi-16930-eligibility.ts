import {NATIVE_JUNGLE_HOU_YI_16930_ROWS} from './native-jungle-hou-yi-16930-profile';
import {NATIVE_JUNGLE_ALTERNATE_CATEGORY_ROWS} from './native-jungle-alternate-configured-profile';
export {NATIVE_JUNGLE_HOU_YI_16930_SOURCE,NATIVE_JUNGLE_HOU_YI_16930_ROWS} from './native-jungle-hou-yi-16930-profile';
const rows=[...NATIVE_JUNGLE_HOU_YI_16930_ROWS,...NATIVE_JUNGLE_ALTERNATE_CATEGORY_ROWS.filter(row=>!NATIVE_JUNGLE_HOU_YI_16930_ROWS.some(old=>old.key===row.key))];

/** Category stages only. Caller separately admits current source row/controller,
 * query lifecycle, candidate gates, geometry and downstream receiver execution. */
export function nativeJungleHouYi16930CategoryPrepared(cfgId:number,difficulty:number,g:{
  actualActorType1WithSelectedUnmodifiedStaticAndControllerRow:true;
  originalLiteralFiltersAndDefaultsNoOverrides:true;
}) {
  if(g.actualActorType1WithSelectedUnmodifiedStaticAndControllerRow!==true||g.originalLiteralFiltersAndDefaultsNoOverrides!==true)
    throw new RangeError('Actual selected native jungle category inputs required');
  const row=rows.find(r=>r.cfgId===cfgId&&r.difficulty===difficulty);
  if(!row)throw new RangeError('Exact selected native jungle cfg and difficulty required');
  return {
    actorTypeRaw:row.actorTypeRaw,monsterGradeRaw:row.monsterGradeRaw,
    monsterTypeRaw:row.monsterTypeRaw,soldierTypeRaw:row.soldierTypeRaw,bossRaw:row.bossRaw,
    flightCategoryEligible:!row.flightCategoryRejected,
    burstCategoryEligible:!row.burstCategoryRejected,
    controlAggregateEligible:row.controlAggregateEligible,
    damageProgramAddsCategoryFilter:false as const,
    slowProgramAddsCategoryFilter:false as const,
  };
}

/** Exact configured identity only; this lookup does not admit a runtime spawn.
 * Grade belongs to the controller's selected row; only subtype/soldier have
 * independently proved ActorStaticData172/170 copies. */
export const NATIVE_JUNGLE_CATEGORY_BY_KEY=Object.freeze(Object.fromEntries(
  NATIVE_JUNGLE_HOU_YI_16930_ROWS.map(row=>[row.key,Object.freeze({
    cfgId:row.cfgId,difficulty:row.difficulty,rawActorType:row.actorTypeRaw,
    controllerGrade:row.monsterGradeRaw,staticMonsterType:row.monsterTypeRaw,
    staticSoldierType:row.soldierTypeRaw,category:'advanced-monster' as const,
    flightCategoryEligible:!row.flightCategoryRejected,
    burstCategoryEligible:!row.burstCategoryRejected,
    controlAggregateEligible:row.controlAggregateEligible,
  })])
)) as Readonly<Record<string,Readonly<{
  cfgId:number;difficulty:number;rawActorType:1;controllerGrade:3;
  staticMonsterType:2;staticSoldierType:number;category:'advanced-monster';
  flightCategoryEligible:boolean;burstCategoryEligible:boolean;controlAggregateEligible:boolean;
}>>>;
export function nativeJungleCategoryForKey(key:string){
  if(Object.hasOwn(NATIVE_JUNGLE_CATEGORY_BY_KEY,key))return NATIVE_JUNGLE_CATEGORY_BY_KEY[key];
  const row=NATIVE_JUNGLE_ALTERNATE_CATEGORY_ROWS.find(row=>row.key===key);
  return row?{cfgId:row.cfgId,difficulty:row.difficulty,rawActorType:row.actorTypeRaw,
    controllerGrade:row.monsterGradeRaw,staticMonsterType:row.monsterTypeRaw,staticSoldierType:row.soldierTypeRaw,
    category:'advanced-monster' as const,flightCategoryEligible:!row.flightCategoryRejected,
    burstCategoryEligible:!row.burstCategoryRejected,controlAggregateEligible:row.controlAggregateEligible}:undefined;
}
