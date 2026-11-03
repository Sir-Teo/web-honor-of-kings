function int32(value:number){if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 critical property required');return value;}
/** Selected101 conversion: live source Property6, low32 product, signed
 * division, positive upper cap; selected node lower-clamp flag is false. */
export function nativeEternityCriticalConversionPrepared(rate:number,coefficient:number,cap:number){
  int32(rate);int32(coefficient);int32(cap);
  const value=Math.trunc(Math.imul(rate,coefficient)/10000)|0;
  return cap>0?Math.min(cap,value):value;
}
/** Ordinary Property12 with neutral extra54/ratios/other terms. Function57
 * changes flat58;101 contributes after base/flat percentage, before clamp.
 * Returned value is the additional critical factor, not the full multiplier. */
export function nativeEternityCriticalEffectPrepared(base:number,flat58:number,converted:number,upper:number,otherTargetTermsNeutral:true){
  if(otherTargetTermsNeutral!==true)throw new RangeError('Neutral other critical-effect terms required');
  int32(base);int32(flat58);int32(converted);int32(upper);
  const value=Math.max(0,(((base+flat58)|0)+converted)|0);
  return upper>0?Math.min(value,upper):value;
}
