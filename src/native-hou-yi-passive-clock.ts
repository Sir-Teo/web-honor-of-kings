import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
export {NATIVE_HOU_YI_PASSIVE_ZERO_STARTUP_PROOF} from './native-hou-yi-passive-zero-startup-profile';
export {NATIVE_HOU_YI_PASSIVE_CLOCK_PROOF} from './native-hou-yi-passive-clock-profile';
export interface NativeHouYiPassiveClockContract {
 freshActionResetAndNoLaterRateWriterAdmitted:true;
 selectedLiteralBuffAndOrdinaryEnabledUnpausedAdmitted:true;
 noReentrantOrExtraManagerPassAdmitted:true;
 resetRate:NativeActionRate;
}
function requireClock(c:NativeHouYiPassiveClockContract){if(c.freshActionResetAndNoLaterRateWriterAdmitted!==true||c.selectedLiteralBuffAndOrdinaryEnabledUnpausedAdmitted!==true||c.noReentrantOrExtraManagerPassAdmitted!==true||c.resetRate.numerator!==1n||c.resetRate.denominator!==1n)throw new RangeError('requires prepared ordinary fresh unit-rate buff clock');}
export function nativeHouYiPassiveInitialClockPrepared(frameDeltaMs:number,c:NativeHouYiPassiveClockContract){
 requireClock(c);if(!Number.isInteger(frameDeltaMs)||frameDeltaMs<0||frameDeltaMs>=1000)throw new RangeError('supported initial tick requires0..999 source frame milliseconds');
 return {installedActionCurrentMs:frameDeltaMs,initializationUsesFullFrameDelta:true,selectedTime0EventsEnter:frameDeltaMs>0,stateAdapterReady:frameDeltaMs>0,normalUpdateInBirthSnapshot:false,firstNormalUpdate:'next-manager-pass',deferredStopsRequestedDuringPassDrain:'same-pass-after-snapshot'} as const;
}
/** Requested time is pre-clamp; native stored Action148 alone never exceeds length. */
export function nativeHouYiPassiveUnitClockStepPrepared(currentMs:number,deltaMs:number,combineId:169920|169900,c:NativeHouYiPassiveClockContract){
 requireClock(c);if(!Number.isInteger(currentMs)||currentMs<0||currentMs>3000||!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>0x7fffffff-currentMs||![169920,169900].includes(combineId))throw new RangeError('unsupported clock/overflow domain');
 const requestedCurrentMs=nativeBasicActionClockStep(currentMs,deltaMs,c.resetRate),stopRequested=requestedCurrentMs>3000;
 return {requestedCurrentMs,storedActionCurrentMs:Math.min(requestedCurrentMs,3000),stopRequested,stopMode:stopRequested?(combineId===169920?'immediate-depth0':'deferred-manager-drain'):null} as const;
}
