import {NATIVE_LIAN_PO_PACKED_AMOUNTS} from './native-lian-po-packed-amounts-profile';
function i32(n:number,label:string){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`Signed32 ${label} required`);return n;}
function flags(a:object,keys:readonly string[]){for(const k of keys)if((a as Record<string,unknown>)[k]!==true)throw new RangeError(`Unadmitted ${k}`);}
export interface NativeLianPoPackedAdmission {
 unchangedSelectedSourceRowAndSingleOverlay:true;
 ordinaryResolvedProperty5WrapperAndBothSpecialFormsFalse:true;
 noOptionalKeyedAttackIntensityOrPayloadOverride:true;
}
/** Prepared raw physical amount; supplied property5 value must be the actual
 * total returned for the target's +120 wrapper, not an arbitrary HP cache.
 * Candidate/controller admission and downstream damage stages remain separate. */
export function nativeLianPoPackedPhysicalHurt(combineId:105100|105302,resolvedGrowthLevel:number,extraPhysicalAttackSnapshot:number,targetProperty5Total:number,a:NativeLianPoPackedAdmission){
 flags(a,['unchangedSelectedSourceRowAndSingleOverlay','ordinaryResolvedProperty5WrapperAndBothSpecialFormsFalse','noOptionalKeyedAttackIntensityOrPayloadOverride']);
 i32(resolvedGrowthLevel,'growth');i32(extraPhysicalAttackSnapshot,'extra physical attack');i32(targetProperty5Total,'target property5');if(resolvedGrowthLevel<1)throw new RangeError('Positive resolved growth required');
 const row=NATIVE_LIAN_PO_PACKED_AMOUNTS.rows.find(r=>r.combineId===combineId);if(!row||row.functionType!==0)throw new RangeError('Unsupported packed hurt');
 const flat=(row.flat+Math.imul(row.flatGrowth,resolvedGrowthLevel-1))|0;
 const physical=BigInt(extraPhysicalAttackSnapshot)*BigInt(row.extraPhysicalCoefficient)/10000n;
 const packed=BigInt(Math.max(0,targetProperty5Total))*BigInt(row.packed&65535)/10000n;
 return {normalBaseline:Number(BigInt.asIntN(32,BigInt(flat)+physical)),packedPropertyTerm:Number(packed),rawBeforeModifiers:Number(BigInt.asIntN(32,BigInt(flat)+physical+packed)),damageCommitted:false as const};
}
/** Isolated shield packed component. Uses the recipient's +108 property5
 * wrapper total/base, signed32 products and actual resolved layer. This is
 * added after the separate shield baseline/property stages, before output hooks. */
export function nativeLianPoShieldPackedComponent(total:number,base:number,resolvedLayer:number,a:{unchanged105250PackedParameter:true;ordinaryRecipientProperty5WrapperAndBothSpecialFormsFalse:true;resolvedLayerAndNoCoefficientGrowth:true}){
 flags(a,['unchanged105250PackedParameter','ordinaryRecipientProperty5WrapperAndBothSpecialFormsFalse','resolvedLayerAndNoCoefficientGrowth']);i32(total,'total');i32(base,'base');i32(resolvedLayer,'layer');
 const extra=(total-base)|0,product=Math.imul(Math.imul(extra,850),resolvedLayer);
 return {packedPropertyTerm:Math.trunc(product/10000)|0,effectiveShieldCapacityAdmitted:false as const};
}
/** Selected native mode0/2/4 only. Native mode2/4 retain w1=mode−1;
 * mode0 replaces it with executionContext+c8. No wrapped slot(a4) branch. */
export function nativeLianPoOrdinaryGrowthLevel(mode:0|2|4,originatingSlot:number,slots:readonly {learnedLevel:number;usableZeroLevel:boolean;wrappedOverride:boolean}[],a:{unchangedOrdinaryProviderAndValidSelectedSlot:true;noSpecialFormGrowthOverride:true}){
 flags(a,['unchangedOrdinaryProviderAndValidSelectedSlot','noSpecialFormGrowthOverride']);if(![0,2,4].includes(mode))throw new RangeError('Unsupported growth mode');i32(originatingSlot,'originating slot');
 const selectedSlot=mode===0?originatingSlot:mode-1;if(selectedSlot<0||selectedSlot>=16)throw new RangeError('Native slot out of range');const s=slots[selectedSlot];if(!s||s.wrappedOverride||typeof s.usableZeroLevel!=='boolean')throw new RangeError('Selected ordinary slot required');i32(s.learnedLevel,'learned level');
 return {selectedSlot,resolvedGrowthLevel:(s.learnedLevel+(s.usableZeroLevel?1:0))|0};
}
