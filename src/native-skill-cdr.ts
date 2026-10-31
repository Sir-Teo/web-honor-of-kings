const int32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 cooldown input required');return n;};
export interface NativeSkillOwnerCooldownAdmission{
 currentSlotConfigAndRawRankResolved:true;
 noCooldownObserverHooks:true;
 actualProperty19AndBoundsResolved:true;
 actualOwnerHandleAndComponent436Resolved:true;
 ordinaryNonbasicSlot:true;
}
/**Ordinary property19 with only equipment extra54, ratio60=10000 and
 * no custom callback, inherited/override/transform/conversion contribution.
 * Bounds are supplied from the actual selected policy, never a universal40%.
 */
export function nativeOrdinaryEquipmentCdrPropertyPrepared(input:{extra54:number;upper6c:number;lower70:number;upperExtra74:number},admission:{actualProperty19NoCallbackOrOverrides:true;otherAccumulatorsNeutral:true;selectedPolicyBoundsResolved:true;conversionKeyMissResolved:true}){
 for(const key of ['actualProperty19NoCallbackOrOverrides','otherAccumulatorsNeutral','selectedPolicyBoundsResolved','conversionKeyMissResolved']as const)if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
 for(const n of [input.extra54,input.upper6c,input.lower70,input.upperExtra74])int32(n);
 let value=Math.trunc(Math.imul(input.extra54,10000)/10000);
 //Property19 is outside the implicit negative-preserving ID bitset. A
 //nonzero lower bound selects the direct native clamp instead of zero-floor.
 if(input.lower70===0)value=Math.max(0,value);
 if(input.upper6c>0)value=Math.min(value,(input.upper6c+input.upperExtra74)|0);
 if(input.lower70!==0)value=Math.max(value,input.lower70);
 return value;
}

/**2c48614..2c488a0 for nonzero slot indices, after source rank/hooks/flat34.
 * Only indices1..4 read property19 Total. Other owner/CD adjustments and raw
 * component byte436 are separate, so this does not imply global haste immunity.
 */
export function nativeSkillOwnerCooldownPrepared(input:{preOwnerCooldownMs:number;slotIndex:number;ownerHandleValid:boolean;property19Total:number;upper6c:number;upperExtra74:number;skillAdjustment30:number;owner170Byte436:number},admission:NativeSkillOwnerCooldownAdmission){
 for(const key of ['currentSlotConfigAndRawRankResolved','noCooldownObserverHooks','actualProperty19AndBoundsResolved','actualOwnerHandleAndComponent436Resolved','ordinaryNonbasicSlot']as const)if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
 for(const n of [input.preOwnerCooldownMs,input.slotIndex,input.property19Total,input.upper6c,input.upperExtra74,input.skillAdjustment30,input.owner170Byte436])int32(n);
 if(input.slotIndex===0||typeof input.ownerHandleValid!=='boolean'||input.owner170Byte436<0||input.owner170Byte436>255)throw new RangeError('Nonbasic slot, actual owner generation and raw436 byte required');
 let calculated=input.preOwnerCooldownMs,propertyContributionUsed=0,appliedReductionBasisPoints:number|null=null;
 if(input.ownerHandleValid){
  propertyContributionUsed=input.slotIndex>=1&&input.slotIndex<=4?input.property19Total:0;
  let reduction=(input.skillAdjustment30+((propertyContributionUsed-input.upperExtra74)|0))|0;
  if(input.upper6c>0&&reduction>input.upper6c)reduction=input.upper6c;
  appliedReductionBasisPoints=(reduction+input.upperExtra74)|0;
  const quotient=BigInt(input.preOwnerCooldownMs)*(10000n-BigInt(appliedReductionBasisPoints))/10000n;
  calculated=Number(BigInt.asIntN(32,quotient));
 }
 calculated=Math.max(0,calculated);
 if(input.ownerHandleValid&&input.owner170Byte436!==0)calculated=0;
 return{calculatedMs:calculated,propertyContributionUsed,appliedReductionBasisPoints};
}
