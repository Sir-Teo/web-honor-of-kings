/** Selected table208 additive service22B6774. Other percentage, flat, HP-scaled
 * and subscriber terms remain zero. Keep the original unsigned reciprocal
 * quotient and signed32 result, including overflow behavior. */
export function nativeHealingWithPercent35(nominal:number,percent35:number){
  if(percent35===0)return nominal;
  const factor=(10000+percent35)|0;
  const product=BigInt.asUintN(64,BigInt(nominal)*BigInt(factor));
  const adjusted=Number(BigInt.asIntN(32,(product*0x346dc5d63886594bn)>>75n));
  return Math.max(0,adjusted);
}
/** Ordinary healing/lifesteal caller's configured10% nominal minimum. */
export function nativeHealingMinimum(nominal:number,adjusted:number){
  return Math.max(Math.trunc(Math.imul(nominal,1000)/10000),adjusted);
}
