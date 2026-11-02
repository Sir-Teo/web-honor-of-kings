export interface NativePreparedCriticalSnapshot{rateRaw:number;bonusRaw:number}

function int32(value:number){
  if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 critical input required');
  return value;
}

export {nativeOrdinaryEquipmentPropertyPrepared as nativeOrdinaryCriticalPropertyPrepared,
  nativeOrdinaryEquipmentStatDelta as nativeOrdinaryEquipmentCriticalDelta} from './native-ordinary-equipment-stat';

/** Neutral keyed-critical/resistance terms and positive configured level
 * denominators reduce the original probability to a strict signed comparison.
 * RNG output is supplied; this does not implement the native generator.
 */
export function nativeOrdinaryCriticalRollPrepared(input:{rateRaw:number;resistanceRaw:number;randomReturnedU16:number},neutralKeyedTermsAndHooks:true){
  if(neutralKeyedTermsAndHooks!==true)throw new RangeError('Ordinary critical probability admission required');
  const rate=int32(input.rateRaw),resistance=int32(input.resistanceRaw),random=input.randomReturnedU16;
  if(!Number.isInteger(random)||random<0||random>65535)throw new RangeError('Native unsigned16 random return required');
  return ((rate-resistance)|0)>random;
}

/** Shared ordinary critical stage before armor; bonus is an additional basis
 * factor, not a replacement multiplier. Neutral adjacent flat terms required.
 */
export function nativeOrdinaryCriticalDamagePrepared(amount:number,bonusRaw:number,neutralAdjacentFlatTerms:true){
  if(neutralAdjacentFlatTerms!==true)throw new RangeError('Ordinary critical damage admission required');
  int32(amount);int32(bonusRaw);
  return Math.trunc(Math.imul(amount,(10000+Math.max(0,bonusRaw))|0)/10000)|0;
}
