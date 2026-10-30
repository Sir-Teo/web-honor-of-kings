import {nativeArthurResolvedDashStepCore} from './native-arthur-dash-step-core';
import type{NativeArthurRawPosition}from'./native-arthur-s1-target-offset';
export{NATIVE_ARTHUR_LOCKED_STEP_SOURCE}from'./native-arthur-move12-locked-step-profile';
/** Locked source mode skips realtime arrival clamping even though CC remains1.
 * Caller has already capped/decremented19c and supplies retained58. Completion
 * from the remaining travel clock is a later stage, not this step result. */
export function nativeArthurLockedRequestedStep(input:{retainedDirection58:NativeArthurRawPosition;effectiveDeltaMs:number},admission:{actualLocked80AndOriginal38108e8False:true;actualRetainedDirection58AndTravelCappedDelta:true;unchangedSpeed30000CurveEmptyAndContext198Zero:true;maxPursuitDisabledNoOverridesAndCommonFlatFrame:true}){
 for(const k of ['actualLocked80AndOriginal38108e8False','actualRetainedDirection58AndTravelCappedDelta','unchangedSpeed30000CurveEmptyAndContext198Zero','maxPursuitDisabledNoOverridesAndCommonFlatFrame']as const)if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
 return nativeArthurResolvedDashStepCore({resolvedDirectionRaw:input.retainedDirection58,deltaMs:input.effectiveDeltaMs,resolvedArrivalClamp:false});
}
