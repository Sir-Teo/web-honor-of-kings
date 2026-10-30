import {nativeArthurChargedStartupPrepared,nativeArthurChargedTypePredicatesPrepared,type NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
import type {NativeArthurPrimaryExistingContext} from './native-arthur-primary-readmission';
export {NATIVE_ARTHUR_SILENCE_PROFILE} from './native-arthur-silence-profile';
const integer=(x:number)=>{if(!Number.isInteger(x)||x<0||x>2147483647)throw new RangeError('Nonnegative signed32 clock required');return x;};
/** Independently source-admitted166190 rule3/max1. Exact target+ID across casters;
 * does not execute stop callbacks or synchronously remove old contributions. */
export function nativeArthurSilenceReadmissionPrepared(contexts:readonly NativeArthurPrimaryExistingContext[],g:{originalTargetListGetterAndEmptyOriginatorFilter:true;original166190Rule3MaxOneNoDisableStop:true;noReentrantCallbacks:true}){
 if(g.originalTargetListGetterAndEmptyOriginatorFilter!==true||g.original166190Rule3MaxOneNoDisableStop!==true||g.noReentrantCallbacks!==true)throw new RangeError('Original166190 admission required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Exact prepared context state required');
 const selectedExistingIndex=contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===166190&&c.actionHandleValid&&!c.actionEnded231);
 const stopIndicesInSourceOrder:number[]=[];
 if(selectedExistingIndex>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===166190&&!c.alreadyStopped76)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selectedExistingIndex<0?null:selectedExistingIndex,stopIndicesInSourceOrder,stopArgs:{arg1:0,arg2:0},forcesImmediateStop:false as const};
}
export function nativeArthurSilenceStartupPrepared(fullFrameDeltaMs:number,g:{ordinaryUnitRateInitializationD730FalseInsideSnapshot:true;noStopReplacementOrDurationMutationDuringStartup:true}){
 if(g.ordinaryUnitRateInitializationD730FalseInsideSnapshot!==true||g.noStopReplacementOrDurationMutationDuringStartup!==true)throw new RangeError('Prepared166190 startup required');
 return nativeArthurChargedStartupPrepared(166190,fullFrameDeltaMs,{actualOrdinaryBuffInitializationAndUnitRate:true,contextD730False:true,requestInsideCurrentManagerSnapshot:true,noStopOrReplacementDuringStartup:true});
}
export function nativeArthurSilenceCategoryPrepared(category:NativeArthurPreparedTargetCategory,g:{ordinaryLiteralCategoryAndNoOverrides:true}){
 if(g.ordinaryLiteralCategoryAndNoOverrides!==true)throw new RangeError('Original literal category required');
 return nativeArthurChargedTypePredicatesPrepared(category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,sourceDefaultAggregateContextAndLiteralFlags:true}).silenceFilter;
}
export interface NativeArthurSilenceDurationState {entered:boolean;left:boolean;lastTrackMs:number}
export const createNativeArthurSilenceDuration=():NativeArthurSilenceDurationState=>({entered:false,left:false,lastTrackMs:0});
/** Effective post-modifier Duration, not unconditional1250 remaining. Caller
 * supplies actual track time after Action clamping/rebasing. Whole-window skips
 * can enter+leave without ordinary update; no one-shot conditional reset claim. */
export function nativeArthurSilenceDurationPrepared(state:NativeArthurSilenceDurationState,currentTrackMs:number,effectiveDurationMs:number,g:{actualConditionAdmitted:true;originalFreshOrContinuingTrackNoReset:true;noReentrantLifecycleMutation:true}){
 integer(currentTrackMs);integer(effectiveDurationMs);integer(state.lastTrackMs);
 if(effectiveDurationMs===0||typeof state.entered!=='boolean'||typeof state.left!=='boolean'||(state.left&&!state.entered)||(!state.entered&&state.lastTrackMs!==0)||currentTrackMs<state.lastTrackMs||g.actualConditionAdmitted!==true||g.originalFreshOrContinuingTrackNoReset!==true||g.noReentrantLifecycleMutation!==true)throw new RangeError('Prepared monotonic silence Duration required');
 const next={...state,lastTrackMs:currentTrackMs},requests:('enter'|'leave')[]=[];
 if(!next.entered&&!next.left&&currentTrackMs>0){next.entered=true;requests.push('enter');}
 if(next.entered&&!next.left&&currentTrackMs>effectiveDurationMs){next.left=true;requests.push('leave');}
 return{state:next,requests,ordinaryUpdate:next.entered&&!next.left,remainingMs:next.left?0:Math.max(0,effectiveDurationMs-currentTrackMs),forbidMove:false as const,coreSkillSlots:[1,2,3] as const};
}
/** Native stopped/complete Action cleanup delivers the event leave separately
 * from the final clamped update at exactend. Caller must admit that delivery. */
export function nativeArthurSilenceLeavePrepared(state:NativeArthurSilenceDurationState,g:{actualStoppedOrCompletedActionCleanupDelivered:true}){
 if(g.actualStoppedOrCompletedActionCleanupDelivered!==true)throw new RangeError('Actual cleanup delivery required');
 return{state:{...state,left:state.entered||state.left},requestLeave:state.entered&&!state.left};
}
