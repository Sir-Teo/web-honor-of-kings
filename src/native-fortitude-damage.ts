const i32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 hurt inputs required');return n;};
/** Selected function119: literal physical0, no originating-slot filter.
 * The caller supplies the current resolved Param1 from the recipient context.
 * This stage follows shield consumption and leech; it does not rewrite either
 * earlier request. Neutral118/other listeners are separate browser admissions. */
export function nativeFortitudePhysicalDamagePrepared(amount:number,damageType:number,resolvedRate:number,
  admission:{actualRecipient119ContextAndLiteralPhysicalAnySlot:true;neutral118AndOtherHurtListeners:true}){
  if(admission.actualRecipient119ContextAndLiteralPhysicalAnySlot!==true||admission.neutral118AndOtherHurtListeners!==true)throw new RangeError('Prepared recipient119 damage stage required');
  i32(amount);i32(damageType);i32(resolvedRate);
  if(damageType!==0)return amount;
  const delta=(-resolvedRate)|0;
  // Preserve the original guard: a delta of−10000 does not zero the amount.
  if(delta===0||delta< -9999)return amount;
  return Math.trunc(Math.imul(amount,(10000+delta)|0)/10000)|0;
}
