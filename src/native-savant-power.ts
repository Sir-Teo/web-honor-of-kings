function int32(value:number){if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 magical-attack property required');return value;}
/** Ordinary Property2: actual function1 with zero growth/dynamic configuration,
 * no parent/override/conversion, and unit ratio60. The early extra54 product
 * wraps32; final68 uses signed64 multiplication, then signed32 storage. The
 * nonnegative policy applies after final68; it is not an early zero clamp. */
export function nativeSavantMagicalAttackPrepared(input:{baseRaw:number;extra54:number;finalRatio68:number;upper6c:number},ordinaryZeroGrowthAndOtherTermsNeutral:true){
  if(ordinaryZeroGrowthAndOtherTermsNeutral!==true)throw new RangeError('Ordinary zero-growth magical attack required');
  const base=int32(input.baseRaw),extra=int32(input.extra54),ratio=int32(input.finalRatio68),upper=int32(input.upper6c);
  let initial=(base+Math.trunc(Math.imul(extra,10000)/10000))|0;
  if(upper>0)initial=Math.min(initial,upper);
  // The product of arbitrary signed32 inputs can exceed Number's exact range.
  const factor=(10000+ratio)|0,product=initial*factor;
  const scaled=Number.isSafeInteger(product)?Math.trunc(product/10000)|0:
    Number(BigInt.asIntN(32,BigInt(initial)*BigInt(factor)/10000n));
  let value=Math.max(0,scaled);
  if(upper>0)value=Math.min(value,upper);
  return value;
}
