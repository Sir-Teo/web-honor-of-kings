import {BROWSER_DOOMSDAY_PROFILE as P} from './browser-doomsday-profile';
import type {DoomsdayChild} from './browser-doomsday';
function int32(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 Doomsday input required');return n;}
/** Ordinary unchanged records, layer1, source-growth cap15, no optional owner
 * HP delegate. Target extra HP is Total−current-level Base, not current HP. */
export function nativeDoomsdayAmountPrepared(child:DoomsdayChild,sourceSoulLevel:number,targetExtraMaxHP:number){
  int32(sourceSoulLevel);int32(targetExtraMaxHP);
  if(child!==911261&&child!==911262)throw new RangeError('Selected Doomsday child required');
  if(sourceSoulLevel<1)throw new RangeError('Positive source soul level required');
  if(child===911261)return Math.trunc(targetExtraMaxHP*P.extraHpPercent/100)|0;
  const level=Math.min(sourceSoulLevel,P.levelCap);
  return Math.trunc(((P.flatBase+Math.imul(level-1,P.flatGrowth))|0)/10000)|0;
}
/** Inherited parent19C→UseE8→Execution228→childHurt19E. Original shared
 * calculator folds this before critical/armor; invalid factors bypass it. */
export function nativeDoomsdayInheritedFadePrepared(amount:number,rate:number){
  int32(amount);if(!Number.isInteger(rate)||rate<0||rate>65535)throw new RangeError('Native unsigned16 extra-effect factor required');
  return rate>=1&&rate<=10000?Math.trunc(Math.imul(amount,rate)/10000)|0:amount;
}
/** Actual selected duration158/fade154 are both10000. Keep native low32 folds
 * rather than replacing either identity-looking stage with wide arithmetic. */
export function nativeDoomsdayPostArmorPrepared(amount:number){
  int32(amount);return Math.trunc(Math.imul(Math.trunc(Math.imul(amount,10000)/10000)|0,10000)/10000)|0;
}
/** Selected normal14C=0, monster150=80/0, authored Extra2=0→bit7clear.
 * The native cap follows shield consumption/leech and precedes119. */
export function nativeDoomsdayPostShieldCapPrepared(amount:number,targetActorType:number,monsterCap:number,skipBit7=false){
  int32(amount);int32(targetActorType);int32(monsterCap);
  return targetActorType===1&&!skipBit7&&monsterCap>0?Math.min(amount,monsterCap):amount;
}
