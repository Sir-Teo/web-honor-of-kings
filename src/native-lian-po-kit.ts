import {NATIVE_LIAN_PO_KIT} from './native-lian-po-kit-profile';
function i32(n:number,name:string){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`Signed32 ${name} required`);return n;}
export interface NativeLianPoAmountAdmission {
  actualUnchangedRowAndOrdinaryInstantMatched:true;
  resolvedGrowthLevelAndSingleOverlay:true;
  noOptionalHpKeyedSplitOrAttackIntensityTerms:true;
  noPayloadOrTargetAmountOverride:true;
}
function admit(a:NativeLianPoAmountAdmission){for(const key of ['actualUnchangedRowAndOrdinaryInstantMatched','resolvedGrowthLevelAndSingleOverlay','noOptionalHpKeyedSplitOrAttackIntensityTerms','noPayloadOrTargetAmountOverride']as const)if(a[key]!==true)throw new RangeError(`Unadmitted ${key}`);}
/** Flat+extra-physical coefficient subset only. Resolved growth level is supplied
 * by the source context; it is not inferred from slot number or hero level. */
export function nativeLianPoPreparedPhysicalHurt(combineId:number,resolvedGrowthLevel:number,extraPhysicalAttackSnapshot:number,a:NativeLianPoAmountAdmission){
  admit(a);i32(resolvedGrowthLevel,'resolvedGrowthLevel');i32(extraPhysicalAttackSnapshot,'extraPhysicalAttackSnapshot');if(resolvedGrowthLevel<1)throw new RangeError('Positive source-resolved growth level required');
  const row=NATIVE_LIAN_PO_KIT.preparedPhysicalAmounts.find(row=>row.combineId===combineId);if(!row)throw new RangeError('Hurt record outside proved flat+extra-physical subset');
  const flat=(row.flat+Math.imul(row.flatGrowth,resolvedGrowthLevel-1))|0;
  const term=BigInt(extraPhysicalAttackSnapshot)*BigInt(row.extraPhysicalCoefficient)/10000n;
  return {rawBeforeModifiers:Number(BigInt.asIntN(32,BigInt(flat)+term)),damageType:'physical' as const,damageCommitted:false as const,resolvedGrowthType:row.growthType};
}
/** Source base/growth CD terms only: caller owns selected slot/rank/provider,
 * cooldown reduction, attack speed, callbacks and readiness. */
export function nativeLianPoConfiguredCooldownMs(skillId:number,resolvedGrowthLevel:number,unchangedSelectedRowAndResolvedGrowth:true){
  if(unchangedSelectedRowAndResolvedGrowth!==true)throw new RangeError('Selected row/growth admission required');i32(resolvedGrowthLevel,'resolvedGrowthLevel');if(resolvedGrowthLevel<1)throw new RangeError('Positive resolved growth required');
  const row=NATIVE_LIAN_PO_KIT.skills.find(row=>row.skillId===skillId);if(!row)throw new RangeError('Unsupported source skill');return (row.baseCooldownMs+Math.imul(row.cooldownGrowthMs,resolvedGrowthLevel-1))|0;
}
/** Exactly configured zero cost, not permission to use a skill or a claim about
 * Lian Po's independently produced passive energy305 state. */
export function nativeLianPoConfiguredEnergyCost(skillId:number,unchangedSelectedRow:true){if(unchangedSelectedRow!==true)throw new RangeError('Source row admission required');const row=NATIVE_LIAN_PO_KIT.skills.find(row=>row.skillId===skillId);if(!row||row.energyCostRaw!==0||row.energyGrowthRaw!==0||row.energyCostType!==0)throw new RangeError('Outside source zero-cost subset');return 0;}
/** One successfully entered target stun contribution with its own local clock.
 * Effective permission aggregation, immunity, displacement and early removal are separate. */
export function nativeLianPoStunContribution(combineId:105190|105392,ownActionTimeMs:number,a:{ordinaryTargetContextAndMatchingTemplate:true;successfulEnterNoExternalStop:true;noDurationControlOrClockModifiers:true}){
 for(const key of ['ordinaryTargetContextAndMatchingTemplate','successfulEnterNoExternalStop','noDurationControlOrClockModifiers']as const)if(a[key]!==true)throw new RangeError(`Unadmitted ${key}`);i32(ownActionTimeMs,'own action clock');if(ownActionTimeMs<0)throw new RangeError('Nonnegative local clock required');const row=NATIVE_LIAN_PO_KIT.stuns.find(row=>row.combineId===combineId);if(!row)throw new RangeError('Unsupported stun');const active=ownActionTimeMs<=row.nominalActionDurationMs;return{active,moveForbidContribution:active,skillForbidContribution:active,moveRotateForbidContribution:active,displacementAdmitted:false as const};
}
