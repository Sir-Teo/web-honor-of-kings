export {NATIVE_ARTHUR_SILENCE_DELAYED_STOP_SOURCE} from './native-arthur-silence-delayed-stop-profile';
const flags=(...values:unknown[])=>{if(values.some(v=>typeof v!=='boolean'))throw new RangeError('Exact native boolean/handle state required');};
const request=()=>({arg1:0 as const,reason:13 as const});
/** S1E9 behavior's literal mask1 excludes active basic slot0. This helper ends
 * at the delayed controller request; it does not declare a channel cancelled.
 * Caller admits actual actor/control resolution and auxiliary event dispatch. */
export function nativeArthurSilenceDelayedStopPrepared(input:{activeSkillSlot:0|1|2|3;activeSkillHandleValid:boolean;currentSlotHandleValid:boolean;delaySkillAbortAD:boolean;pendingAC:boolean},g:{literalS1E9DelayStopMaskOne:true;actualResolvedControllerAndCommandDispatch:true;noReentrantMutation:true}){
 flags(input.activeSkillHandleValid,input.currentSlotHandleValid,input.delaySkillAbortAD,input.pendingAC);
 if(![0,1,2,3].includes(input.activeSkillSlot)||g.literalS1E9DelayStopMaskOne!==true||g.actualResolvedControllerAndCommandDispatch!==true||g.noReentrantMutation!==true)throw new RangeError('Prepared core-slot S1E9 delayed stop required');
 const base={delayAfter:input.delaySkillAbortAD,pendingAfter:input.pendingAC,abortRequest:null as ReturnType<typeof request>|null};
 if(!input.activeSkillHandleValid)return{...base,outcome:'invalid-active-handle' as const};
 if(input.activeSkillSlot===0)return{...base,outcome:'ignored-basic-slot' as const};
 if(!input.currentSlotHandleValid)return{...base,outcome:'invalid-slot-handle' as const};
 if(input.delaySkillAbortAD)return{...base,pendingAfter:true,outcome:'deferred' as const};
 return{...base,abortRequest:request(),outcome:'requested' as const};
}
/** Actual ForbidAbility delay entry is a byte store, not a contribution count. */
export function nativeArthurDelayAbortEnterPrepared(delayBefore:boolean,cachedSlotHandleValid:boolean,g:{literalDelaySkillAbortTrueNoOverride:true}){
 flags(delayBefore,cachedSlotHandleValid);if(g.literalDelaySkillAbortTrueNoOverride!==true)throw new RangeError('Literal delay entry required');
 return{delayAfter:cachedSlotHandleValid?true:delayBefore};
}
/** Matching leave clearsAD; pendingAC is cleared before cached-active validation
 * when noDelayWhenLeave=false. An invalid active handle can therefore consume
 * pending without any abort request. No controller/Action stop is synthesized. */
export function nativeArthurDelayAbortLeavePrepared(input:{cachedSlotHandleValid:boolean;cachedActiveSkillHandleValid:boolean;delayAD:boolean;pendingAC:boolean;noDelayWhenLeave:boolean},g:{literalDelaySkillAbortTrueNoDynamicOverride:true;actualMatchingLeaveDelivered:true;noReentrantMutation:true}){
 flags(input.cachedSlotHandleValid,input.cachedActiveSkillHandleValid,input.delayAD,input.pendingAC,input.noDelayWhenLeave);
 if(g.literalDelaySkillAbortTrueNoDynamicOverride!==true||g.actualMatchingLeaveDelivered!==true||g.noReentrantMutation!==true)throw new RangeError('Prepared matching delay leave required');
 const base={delayAfter:input.delayAD,pendingAfter:input.pendingAC,abortRequest:null as ReturnType<typeof request>|null};
 if(!input.cachedSlotHandleValid)return base;
 if(!input.pendingAC||input.noDelayWhenLeave)return{...base,delayAfter:false};
 return{delayAfter:false,pendingAfter:false,abortRequest:input.cachedActiveSkillHandleValid?request():null};
}
/** Selected2faa134 branch. Actual callback execution, downstream Action cleanup
 * and optional actor event side effects stay outside this request-only helper. */
export function nativeArthurDelayedAbortContextStopPrepared(input:{activeContextHandleValid:boolean;actionHandleValid:boolean},g:{actualReason13ControllerRequest:true;optionalBeforeStopCallbacksDoNotMutateHandles:true}){
 flags(input.activeContextHandleValid,input.actionHandleValid);if(g.actualReason13ControllerRequest!==true||g.optionalBeforeStopCallbacksDoNotMutateHandles!==true)throw new RangeError('Prepared abort controller branch required');
 return{contextStopRequest:input.activeContextHandleValid&&input.actionHandleValid?{arg1:0 as const,arg2:0 as const}:null,channelCancelledProved:false as const};
}
