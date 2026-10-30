export {NATIVE_ARTHUR_PASSIVE_DELIVERY_SOURCE} from './native-arthur-passive-delivery-profile';
export interface NativeArthurPassiveTimerState {remainingMs:number;deliveredCount:number;elapsedMs:number}
export interface NativeArthurPassiveDeliveryState {baseDeliveredCount:0|1;timed:{16610:NativeArthurPassiveTimerState;16620:NativeArthurPassiveTimerState}}
export interface NativeArthurPassiveDeliveryAdmission {
 actualActorRootSkillHolderUpdate:true;
 selectedUnremapped16600_16610_16620InstalledInThatOrder:true;
 originalEmptyConditionsAndLiteralParameters:true;
 validOwnerAndSuccessfulOriginalProgramDelivery:true;
 noPerInstanceParameterMutationOrExternalReinit:true;
}
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 clock/count required');return n;};
function admit(a:NativeArthurPassiveDeliveryAdmission){for(const v of[a.actualActorRootSkillHolderUpdate,a.selectedUnremapped16600_16610_16620InstalledInThatOrder,a.originalEmptyConditionsAndLiteralParameters,a.validOwnerAndSuccessfulOriginalProgramDelivery,a.noPerInstanceParameterMutationOrExternalReinit])if(v!==true)throw new RangeError('Actual selected passive installation/update required');}
function validate(s:NativeArthurPassiveDeliveryState){if(s.baseDeliveredCount!==0&&s.baseDeliveredCount!==1)throw new RangeError('Selected base maximum1 required');for(const id of[16610,16620]as const){const t=s.timed[id];integer(t.remainingMs);integer(t.deliveredCount);integer(t.elapsedMs);}}
export function createNativeArthurPassiveDeliveryState():NativeArthurPassiveDeliveryState{return{baseDeliveredCount:0,timed:{16610:{remainingMs:0,deliveredCount:0,elapsedMs:0},16620:{remainingMs:0,deliveredCount:0,elapsedMs:0}}};}
/** Prepared ordinary Holder update in actual selected context order. 16600 uses
 * the unconditional time consumer; 16610/20 use its valid-owner/alive wrapper.
 * Literal delay0 permits delivery at delta0; successful delivery resets full CD.
 * Dead state1 freezes timed CD and clears elapsed, without resetting counts.
 * This schedules program requests only. Global Actor/AGE phase is caller-owned. */
export function advanceNativeArthurPassiveDeliveryPrepared(previous:NativeArthurPassiveDeliveryState,deltaMs:number,actualOwnerControllerState:number,a:NativeArthurPassiveDeliveryAdmission){
 admit(a);validate(previous);integer(deltaMs);if(!Number.isInteger(actualOwnerControllerState)||actualOwnerControllerState< -2147483648||actualOwnerControllerState>2147483647)throw new RangeError('Actual signed32 controller state required');
 const state:NativeArthurPassiveDeliveryState={baseDeliveredCount:1,timed:{16610:{...previous.timed[16610]},16620:{...previous.timed[16620]}}};
 const passivePrograms:Array<16600|16610|16620>=previous.baseDeliveredCount===0?[16600]:[];
 for(const id of[16610,16620]as const){const t=state.timed[id];if(actualOwnerControllerState===1){t.elapsedMs=0;continue;}t.remainingMs=Math.max(0,t.remainingMs-deltaMs);if(t.deliveredCount===2147483647)continue;t.elapsedMs=integer(t.elapsedMs+deltaMs);if(t.remainingMs>0){t.elapsedMs=0;continue;}passivePrograms.push(id);t.deliveredCount++;t.remainingMs=id===16610?500:2000;}
 return{state,passivePrograms};
}
