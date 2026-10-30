import {NATIVE_CREEP_REWARD_INPUTS} from './native-creep-reward-profile';
import {nativeCreepRewardGettersPrepared,type NativeCreepRewardKey} from './native-creep-reward-getters';
import {nativeRule4OrdinaryIncomeSharePrepared} from './native-income-share-kernel';
import {browserCreepIncomeRecipients,type BrowserIncomeRecipient} from './browser-creep-income-recipients';
import type {Team} from './types';

export interface BrowserCreepIncomeRequest {
 configuredKey:string;kind:'lane'|'jungle';managerMilliseconds:number;attackerType:2|3|4;
 camp:Team|'neutral';creditedHeroId:number|null;rangeOriginRaw:{x:number;z:number};heroes:readonly BrowserIncomeRecipient[];
}

/** Explicit PVP16 rule4 browser selection and ordinary recipient baseline.
 * Amount getters and share arithmetic are sourced independently; owner credit,
 * living-state eligibility, common coordinates and final commits are browser
 * bridges. Equipment/hunter members and outer income modifiers are unfinished. */
export function planBrowserCreepIncome(p:BrowserCreepIncomeRequest){
 if(!Object.hasOwn(NATIVE_CREEP_REWARD_INPUTS,p.configuredKey))return null;
 const input=NATIVE_CREEP_REWARD_INPUTS[p.configuredKey as NativeCreepRewardKey];
 if((p.kind==='jungle'?'ordinary-jungle':'lane')!==input.family)throw new RangeError('Configured reward family must match the actor');
 const getters=nativeCreepRewardGettersPrepared(p.configuredKey as NativeCreepRewardKey,p.managerMilliseconds,{
  actualUnmodifiedStaticRowAndActorType1:true,actualOrdinary26b08f4GetterAndNoOuterIncomeModifiers:true,
  actualDynamicManagerMillisecondsAndNoActorRemap:true});
 const recipients=browserCreepIncomeRecipients({camp:p.camp,creditedHeroId:p.creditedHeroId,rangeOriginRaw:p.rangeOriginRaw,rangeRadiusRaw:10000,heroes:p.heroes});
 const xpRule=p.kind==='lane'?402:404,goldRule=p.kind==='lane'?419:421;
 const awards=new Map<number,{heroId:number;gold:number;experience:number}>();
 const distributions=[];
 for(const memberIndex of [0,1] as const){
  const ids=memberIndex===0?recipients.rangeIds:recipients.lastKillIds;
  for(const income of ['experience','gold'] as const){
   const ruleId=income==='gold'?goldRule:xpRule;
   const share=nativeRule4OrdinaryIncomeSharePrepared({ruleId,attackerType:p.attackerType,memberIndex,
    baseAmountRaw:income==='gold'?getters.goldGetter:getters.experienceGetter,recipientCount:ids.length,
    observersPreserveWordsAndRecipientOverrideDisabled:true});
   distributions.push({income,ruleId,memberIndex,recipientIds:[...ids],...share});
   for(const heroId of ids){let award=awards.get(heroId);if(!award){award={heroId,gold:0,experience:0};awards.set(heroId,award);}award[income]+=share.shareRaw;}
  }
 }
 return{configuredKey:p.configuredKey,managerMilliseconds:p.managerMilliseconds,getters,awards:[...awards.values()],distributions,
  allocationGroupPolicy:4 as const,ordinaryMemberTypes:[2,3] as const,nativeRecipientCallbacksComplete:false as const,
  equipmentAndHunterPoliciesInstalled:false as const,outerIncomeModifiersInstalled:false as const,nativeFinalCommitComplete:false as const};
}
