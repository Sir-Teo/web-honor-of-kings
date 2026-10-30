/** Source category predicate only. Never a complete hit/accepted-dispatch policy. */
export const NATIVE_S2_POOL_ROLE_GATES_SOURCE={proofSha256:'c2be5015abf49541a0d279ffc900d0671e221807ce26a492ce51ab31753fe46c',proofUrl:'/reference/native-combat/angela-s2-pool-role-gates.json'} as const;
export interface NativeS2PoolRoleAdmission {
 ordinaryDurationTemplate:true; noPropertyOrConfigOverrides:true;
 noSpecialHeroOrMonsterState:true; unchangedSourceSubtypeAndConfigValue:true;
}
export type NativeS2PoolOrdinaryTarget={nativeActorType:0}|{nativeActorType:1;nativeStaticSubtype:1|2|3;actorField50:number};
/** ActorField50 is the actual native comparison operand, not a guessed enum.
 * Known lane source rows byte205→static172 are1; caller must bind target's
 * installed static-data provider and its nonzero ActorRoot+50 create value.
 * Does not check friend/dead/self, geometry, budget, clocks or track18 StopTrack.
 */
export function nativeS2PoolOrdinaryCategoryGates(target:NativeS2PoolOrdinaryTarget,admission:NativeS2PoolRoleAdmission){
 for(const k of ['ordinaryDurationTemplate','noPropertyOrConfigOverrides','noSpecialHeroOrMonsterState','unchangedSourceSubtypeAndConfigValue'] as const)if(admission[k]!==true)throw new RangeError(`Unproved pool role branch: ${k}`);
 if(target.nativeActorType===0)return {track17CategoryPass:true,track18CategoryPass:true} as const;
 if(target.nativeActorType!==1||![1,2,3].includes(target.nativeStaticSubtype)||!Number.isInteger(target.actorField50)||target.actorField50<0||target.actorField50>2147483647)throw new RangeError('Only admitted ordinary Monster1 subtypes1/2/3 and nonnegative signed32 comparison value');
 return {track17CategoryPass:true,track18CategoryPass:target.actorField50===0};
}
/** Configuration associations only: active-track/query/acceptance gates remain
 * independent. In particular142101 is ADDMARK, not a second base HURT packet. */
export const NATIVE_S2_POOL_COMBINE_ASSOCIATIONS={
 track17:{targetCombines:[142200,142290],directHurtProducer:142200},
 track18:{targetCombines:[142101],directHurtProducer:null,ordinaryFunctionTypes:[28]},
 outerTrack15:{sourceActorId:0,buffId:225416,comparison:'layers>=1',trueStopsTrack:18},
 qualifications:['No synchronous activation/order or final passive mark count inferred','No225416 lifecycle proof','Both tracks retain independent query/counter state'],
} as const;
