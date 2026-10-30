import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
/** Dedicated selected50028 standard PassiveContext branch. The reused clock
 * arithmetic belongs to generic AGE Action, not a skill16600 alias. */
export const NATIVE_JUNGLE_BORN_ACTION_RATE_SOURCE={url:'/reference/native-entities/jungle-born-action-rate.json',sha256:'ee94c55c50b0171b6df66be64a9ebc754135524fe0388e6b7e975ebdc3e54102'} as const;
export function nativeJungleBornPassiveActionRatePrepared(resetRate:NativeActionRate,g:{actual50028StandardPassiveContextAndOriginalVirtualA8:true;actualSuccessfulFreshActionReset:true;noOtherRateWriterIncludingStartObservers:true}):NativeActionRate{
 if(g.actual50028StandardPassiveContextAndOriginalVirtualA8!==true||g.actualSuccessfulFreshActionReset!==true||g.noOtherRateWriterIncludingStartObservers!==true||resetRate.numerator!==1n||resetRate.denominator!==1n)throw new RangeError('Selected fresh standard passive Action unit-reset branch required');
 return{...resetRate};
}
export function nativeJungleBornPassiveActionClockStep(currentMs:number,deltaMs:number,resetRate:NativeActionRate,g:Parameters<typeof nativeJungleBornPassiveActionRatePrepared>[1]){
 return nativeBasicActionClockStep(currentMs,deltaMs,nativeJungleBornPassiveActionRatePrepared(resetRate,g));
}
