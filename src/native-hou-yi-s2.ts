import {NATIVE_HOU_YI_S2_HIT_POLICY as hitPolicy,NATIVE_HOU_YI_S2_HIT_POLICY_PROOF} from './native-hou-yi-s2-hit-policy';
/** Original source configuration and guarded ordinary amount; no collision/target admission. */
export const NATIVE_HOU_YI_S2_PROOF={url:'/reference/native-combat/hou-yi-s2.json',sha256:'850a5938b4a87110da50a1353045b081630f5ac978b9c8f731478be2546caa88'} as const;
export const NATIVE_HOU_YI_S2_PROFILE={
 skillId:16920,rootProgram:'4aad28cfd883b183',childProgram:'59820797ab9fa604',
 childSpawnRootMs:250,childDeclaredLengthMs:1000,childHitStartMs:500,childHitLengthMs:200,
 nominalRootHitStartMs:750,nominalRootHitEndMs:950,
 movementForbidRootWindows:[[0,250],[250,350],[350,600]],
 targetPositionReference:'_TargetPos',shapeEventType:2,requestedRuntimeShapeKind:3,
 outer:{actorId:2,sectorRadiusRaw:3000,heightRaw:10000,degree:360,rotation:0,damageCombineId:169200,auxCombineId:169291},
 inner:{actorId:3,sectorRadiusRaw:1500,heightRaw:10000,degree:360,rotation:0,damageCombineId:169210,auxCombineId:169290},
 candidateBudget:32,perTargetAcceptedLimit:1,queryIntervalMs:hitPolicy.queryIntervalMs,perTargetIntervalMs:hitPolicy.perTargetIntervalMs,filterOrgan:true,
 hitPolicyCorrection:{proof:NATIVE_HOU_YI_S2_HIT_POLICY_PROOF,historicalTriggerIntervalLabelWithdrawn:true},
 preImpact:{combineId:169220,childWindowMs:[0,700],functionType:75},
 damage:{configuredType:1,flat:240,flatGrowth:48,bonusPhysicalCoefficient:5500,basis:10000},
 control:{rowDurationMs:2000,ageDeclaredDurationMs:5000,functionType:7,modeRaw:1,param1Raw:1250,param1GrowthRaw:250,param10Raw:11002,effectiveSlowAdmitted:false},
 skillTable:{cooldownRawMs:7000,cooldownGrowthRawMs:-300,energyCostRaw:40,appointType:2,maxAttackDistanceRaw:10000},
 intersectionAdmitted:false,observedCastTiming:false,finalDamageAdmitted:false,
} as const;
function int32(n:number,name:string){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`${name} must be signed32`);return n;}
/** One original MAGICHURT row before defense/output/target/crit/shield stages.
 * Level is the resolved ordinary originating slot integer, not hero level.
 * Both property1 read results must come from the same admitted attacker context.
 * The returned sum is native ordinary calculator x0, not a final HP delta. */
export function nativeHouYiS2OrdinaryAmount(resolvedOrdinarySlotLevel:number,effectivePhysicalAttack:number,baselinePhysicalAttack:number){
 int32(resolvedOrdinarySlotLevel,'resolved slot level');if(resolvedOrdinarySlotLevel<1)throw new RangeError('Positive ordinary learned slot level required');
 const flat=240n+48n*BigInt(resolvedOrdinarySlotLevel-1);
 if(flat>2147483647n)throw new RangeError('Source parameter growth outside admitted nonoverflow ordinary subset');
 const total=int32(effectivePhysicalAttack,'effective physical attack'),base=int32(baselinePhysicalAttack,'baseline physical attack');
 const bonus=BigInt.asIntN(32,BigInt(total)-BigInt(base));
 return Number(flat+bonus*5500n/10000n);
}
