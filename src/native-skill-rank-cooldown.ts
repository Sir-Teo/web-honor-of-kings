import {NATIVE_SKILL_RANK_COOLDOWN as P} from './native-skill-rank-cooldown-profile';
export {NATIVE_SKILL_RANK_COOLDOWN} from './native-skill-rank-cooldown-profile';
export interface NativeSkillRankCooldownAdmission{
 actualSourceSlotAndUnchangedConfigResolved:true;rawSlotA4False:true;
 levelGrowthSelectorZero:true;noFlatAdjustmentOrCooldownHooks:true;
}
/** Configured nonbasic GetCD stage only: source raw slot10/36 rank growth and
 * zero floor. Effective actor reductions, reset/trigger scheduling, cache and
 * readiness remain separate. Hero soul level is not a rank input. */
export function nativeSkillRankCooldownMs(skillId:number,rawSlotRank:number,slot36:boolean,a:NativeSkillRankCooldownAdmission){
 for(const k of ['actualSourceSlotAndUnchangedConfigResolved','rawSlotA4False','levelGrowthSelectorZero','noFlatAdjustmentOrCooldownHooks']as const)if(a[k]!==true)throw new RangeError(`Unproved ${k}`);
 if(!Number.isInteger(rawSlotRank)||rawSlotRank<0||rawSlotRank>6||typeof slot36!=='boolean')throw new RangeError('Prepared raw slot rank0..6 and36 flag required');
 const row=(P.rows as Record<number,{baseCooldownMs:number;rankGrowthMs:number;levelGrowthSelector:number}>)[skillId];
 if(!row||row.levelGrowthSelector!==0)throw new RangeError('Selected original nonbasic skill cooldown row required');
 const factor=slot36?rawSlotRank:Math.max(0,rawSlotRank-1);
 return Math.max(0,(row.baseCooldownMs+Math.imul(factor,row.rankGrowthMs))|0);
}
