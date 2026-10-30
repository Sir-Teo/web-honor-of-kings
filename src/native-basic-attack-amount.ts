/** Ordinary source amount stage; recipient/eligibility and downstream final HP are separate. */
export const NATIVE_BASIC_ATTACK_AMOUNT_SOURCE={url:'/reference/native-combat/basic-attack-amount.json',sha256:'a330b9686219750daf46c46633fb9c6021a3158d9fef5672ffc4f8701af0efbe'} as const;
export const NATIVE_BASIC_ATTACK_AMOUNT_INPUTS={
  142000:{physicalCoefficient:10000,attackIntensityCoefficient:10000,flat:0,magicCoefficient:0,extraPhysicalCoefficient:0},
  169000:{physicalCoefficient:10000,attackIntensityCoefficient:10000,flat:0,magicCoefficient:0,extraPhysicalCoefficient:0},
} as const;
export interface NativeOrdinaryBasicAmountInput {
  /** Actual selected snapshot values, not raw HeroCfg base stats. */
  physicalAttackSnapshot:number;
  attackIntensitySnapshot:number;
  /** HurtComponent+a1, initialized from global435!=0, excluding later mutation. */
  hurtComponentAttackIntensityEnabled:boolean;
  originalSourceRecord:true;
  ordinaryNoSplit:true;
  noOptionalTermsOrHooks:true;
  singleUnmodifiedOverlay:true;
}
function nonnegative(v:number){if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Ordinary nonnegative signed32 snapshot required');return v;}
/** Complete normal-calculator host fixtures admit this selected identity-coefficient
 * subset. D4 is property36 iAttackIntensity, not base physical attack. With D4=0
 * the optional term is0 regardless of the resolved flag. Never dispatch HP from
 * this stage without the separate target/combine and final modifier admissions. */
export function nativeOrdinaryBasicAmount(combineId:142000|169000,input:NativeOrdinaryBasicAmountInput){
  if(!NATIVE_BASIC_ATTACK_AMOUNT_INPUTS[combineId])throw new RangeError('Only ordinary142000/169000 source records admitted');
  if(input.originalSourceRecord!==true||input.ordinaryNoSplit!==true||input.noOptionalTermsOrHooks!==true||input.singleUnmodifiedOverlay!==true)
    throw new RangeError('Original ordinary amount guards required');
  const physical=nonnegative(input.physicalAttackSnapshot),intensity=nonnegative(input.attackIntensitySnapshot);
  if(typeof input.hurtComponentAttackIntensityEnabled!=='boolean')throw new RangeError('Resolved HurtComponent flag required');
  const term=input.hurtComponentAttackIntensityEnabled?intensity:0,result=physical+term;
  if(result>2147483647)throw new RangeError('Overflow outside ordinary amount subset');
  return{rawBeforeModifiers:result,physicalTerm:physical,attackIntensityTerm:term,damageCommitted:false as const};
}
