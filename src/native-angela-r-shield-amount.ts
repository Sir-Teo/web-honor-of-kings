export const NATIVE_ANGELA_R_SHIELD_AMOUNT_SOURCE={url:'/reference/native-combat/angela-s3-shield-amount.json',sha256:'4b6639879d43573506ce1eb475bd401f8f8a5881fc8453bdf597510796d39886'} as const;
export interface NativeAngelaRShieldBaselineAdmission {
 actualOriginatingSlot3RankAndUnchanged142310Row:true;
 suppliedEffectiveApSnapshotFromSelectedNativeProvider:true;
 ordinarySingleLayerNoDynamicParameterOverrides:true;
 neutralPacketFactorsAndZeroShieldPropertyContribution:true;
 emptyReductionCollectionAndZeroPackedSourceWords:true;
}
/** Amount-only prepared baseline. Successful installation/absorption is a
 * separate contract; neutral shield properties are an explicit admission. */
export function nativeAngelaRShieldBaselinePrepared(rank:number,effectiveAp:number,g:NativeAngelaRShieldBaselineAdmission){
 if(!Number.isInteger(rank)||rank<1||rank>3||!Number.isInteger(effectiveAp)||effectiveAp< -2147483648||effectiveAp>2147483647||
  g.actualOriginatingSlot3RankAndUnchanged142310Row!==true||g.suppliedEffectiveApSnapshotFromSelectedNativeProvider!==true||
  g.ordinarySingleLayerNoDynamicParameterOverrides!==true||g.neutralPacketFactorsAndZeroShieldPropertyContribution!==true||
  g.emptyReductionCollectionAndZeroPackedSourceWords!==true)throw new RangeError('Prepared ordinary Angela R shield amount inputs required');
 let amount=BigInt.asIntN(32,850n+450n*BigInt(rank-1)+BigInt(effectiveAp)*8800n/10000n);
 for(let stage=0;stage<2;stage++)amount=BigInt.asIntN(32,amount*10000n)/10000n;
 return Number(amount);
}
