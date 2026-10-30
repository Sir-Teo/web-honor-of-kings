import{NATIVE_CREEP_REWARD_INPUTS,NATIVE_CREEP_REWARD_ROWS}from'./native-creep-reward-profile';
export{NATIVE_CREEP_REWARD_SOURCE}from'./native-creep-reward-profile';
export type NativeCreepRewardKey=keyof typeof NATIVE_CREEP_REWARD_INPUTS;
export interface NativeCreepRewardGetterGuards{
 actualUnmodifiedStaticRowAndActorType1:true;
 actualOrdinary26b08f4GetterAndNoOuterIncomeModifiers:true;
 actualDynamicManagerMillisecondsAndNoActorRemap:true;
}
/** Prepared ordinary getter amount; allocation/recipient modifiers and payout remain separate. */
export function nativeCreepRewardGettersPrepared(key:NativeCreepRewardKey,managerMilliseconds:number,g:NativeCreepRewardGetterGuards){
 for(const name of['actualUnmodifiedStaticRowAndActorType1','actualOrdinary26b08f4GetterAndNoOuterIncomeModifiers','actualDynamicManagerMillisecondsAndNoActorRemap']as const)
  if(g?.[name]!==true)throw new RangeError('Actual ordinary reward getter inputs required');
 if(!Object.hasOwn(NATIVE_CREEP_REWARD_INPUTS,key))throw new RangeError('Exact configured lane/jungle key required');
 if(!Number.isInteger(managerMilliseconds)||managerMilliseconds<0||managerMilliseconds>2147483647)throw new RangeError('Nonnegative signed32 manager milliseconds required');
 const input=NATIVE_CREEP_REWARD_INPUTS[key],rows=NATIVE_CREEP_REWARD_ROWS[String(input.dynamicPropertyId)as keyof typeof NATIVE_CREEP_REWARD_ROWS];
 let lo=0,hi:number=rows.length;while(lo<hi){const mid=(lo+hi)>>>1;if(rows[mid]!.dwVarPara1<managerMilliseconds)lo=mid+1;else hi=mid;}
 const row=rows[Math.max(0,Math.min(rows.length-1,lo-1))]!;
 const reward=(base:number,coefficient:number)=>Math.trunc(Math.imul(base,coefficient)/10000);
 return{goldGetter:Math.max(0,reward(input.goldBase,row.wGoldCoinInBattleIncreaseRate)),experienceGetter:reward(input.experienceBase,row.iSoulExp),
  sourceRowIndex:row.sourceRowIndex,dynamicPropertyId:input.dynamicPropertyId,rewardDynamicPropertyCfgRaw:input.rewardDynamicPropertyCfgRaw,payoutCommitted:false as const};
}
