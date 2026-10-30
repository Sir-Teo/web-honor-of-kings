/** Source169011 accompanies each admitted strengthened arrow's physical request.
 * Param15 is preserved; this module admits only the ordinary raw amount stage. */
export const NATIVE_HOU_YI_STRENGTHENED_MAGIC_SOURCE={url:'/reference/native-combat/hou-yi-strengthened-magic-amount.json',sha256:'d18fc2687903449a1dd5318ba5aaa7e4b2d436d1517d9d1c36602043bcc4b4b5',combineId:169011,functionType:1,damageType:'magical',selector:0,magicCoefficient:400,param15Raw:10,param15PayloadOffset:0x168} as const;
export interface NativeHouYiMagicAmountAdmission {actual169011Request:true;unchangedSourceRowAndParameters:true;actualMagicAttackSnapshotResolved:true;ordinarySingleOverlayNoSplit:true;noOptionalKeyedOrTargetTerms:true;noPayloadCoefficientOrSelectorOverride:true;noForcedDamageTypeOverride:true;normalCalculatorStageOnly:true}
/** Exact signed64 coefficient product /10000, truncated towardzero.
 * Zero here never authorizes deleting the request or declaring final HPzero. */
export function nativeHouYiStrengthenedMagicNormalAmount(magicAttackSnapshot:number,a:NativeHouYiMagicAmountAdmission){
 for(const k of ['actual169011Request','unchangedSourceRowAndParameters','actualMagicAttackSnapshotResolved','ordinarySingleOverlayNoSplit','noOptionalKeyedOrTargetTerms','noPayloadCoefficientOrSelectorOverride','noForcedDamageTypeOverride','normalCalculatorStageOnly']as const)if(a[k]!==true)throw new RangeError('Explicit169011 normal amount admissions required');
 if(!Number.isInteger(magicAttackSnapshot)||magicAttackSnapshot<0||magicAttackSnapshot>2147483647)throw new RangeError('Ordinary nonnegative signed32 magic snapshot required');
 return{combineId:169011 as const,damageType:'magical' as const,nativeDamageType:1 as const,rawNormalAmount:Number(BigInt(magicAttackSnapshot)*400n/10000n),param15Raw:10 as const,param15PayloadOffset:0x168 as const,param15DownstreamSemanticsResolved:false as const,wholeHurtPacketAdmitted:false as const,damageCommitted:false as const};
}
