/** Source predicate only: RNG generation/consumption and other cancellation gates remain external. */
export const NATIVE_HURT_PROBABILITY_SOURCE={url:'/reference/native-combat/basic-attack-hurt-context.json',sha256:'3dd7bf533d0181140f51fbe0720a06266506b1cfc8b63feeb3e60e23a6972b0c'} as const;
function signed(v:number){if(!Number.isInteger(v)||v < -2147483648||v > 2147483647)throw new RangeError('Signed32 native probability input required');return v;}
/** 2fe93d4: normal property22 plus resolved hook bonus, ADD W wrap, clamp0,
 * strict comparison against unsigned16 RNG return. Does not assign a semantic
 * status name or assume a current native property value. */
export function nativeHurtProbabilityCancelled(property22Total:number,resolvedHookBonus:number,randomReturnedU16:number){
  if(!Number.isInteger(randomReturnedU16)||randomReturnedU16<0||randomReturnedU16>65535)throw new RangeError('Actual unsigned16 RNG return required');
  const resolvedRate=Math.max((signed(property22Total)+signed(resolvedHookBonus))|0,0);
  return resolvedRate>randomReturnedU16;
}
