import {BROWSER_SPARKFORGED_PROFILE as P} from './browser-sparkforged-profile';
// Both selected packets use the same ordinary inherited/duration/fade stages.
export {nativeDoomsdayInheritedFadePrepared as nativeSparkforgedInheritedFadePrepared,nativeDoomsdayPostArmorPrepared as nativeSparkforgedPostArmorPrepared} from './native-doomsday-damage';

/** Ordinary item-origin1135, empty out-of-range skill-slot sentinel, neutral
 * layer1. Type0 therefore falls back to current source soul level/cap15. */
export function nativeSparkforgedAmountPrepared(sourceSoulLevel:number){
  if(!Number.isInteger(sourceSoulLevel)||sourceSoulLevel<1||sourceSoulLevel>2147483647)throw new RangeError('Positive signed32 source soul level required');
  return Math.trunc(((P.flatBase+Math.imul(Math.min(sourceSoulLevel,P.levelCap)-1,P.flatGrowth))|0)/10000)|0;
}
