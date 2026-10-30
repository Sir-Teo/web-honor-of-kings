export {NATIVE_ARTHUR_KNOCKUP_DELAYED_STOP_SOURCE} from './native-arthur-knockup-delayed-stop-profile';
/** U1E9 Tick6's authored delay-stop plus original omitted mask0. Inputs are
 * actual current controller state, not derived from a stun/forbidSkill flag.
 * This ends at reason13 request: queue draining and concrete channel C0 remain
 * separate admissions. Historical S1E9 mask1 helper remains unchanged. */
export function nativeArthurKnockupDelayedStopPrepared(input:{activeSkillSlot:0|1|2|3;activeSkillHandleValid:boolean;currentSlotHandleValid:boolean;delaySkillAbortAD:boolean;pendingAC:boolean},g:{actualU1E9BehaviourTickDelivered:true;originalOmittedMaskZeroAndNoOverrides:true;actualResolvedControllerAndCommandDispatch:true;noReentrantMutation:true}){
 if(![0,1,2,3].includes(input.activeSkillSlot)||[input.activeSkillHandleValid,input.currentSlotHandleValid,input.delaySkillAbortAD,input.pendingAC].some(x=>typeof x!=='boolean')||g.actualU1E9BehaviourTickDelivered!==true||g.originalOmittedMaskZeroAndNoOverrides!==true||g.actualResolvedControllerAndCommandDispatch!==true||g.noReentrantMutation!==true)throw new RangeError('Actual U1E9 mask0 controller state required');
 const base={delayAfter:input.delaySkillAbortAD,pendingAfter:input.pendingAC,abortRequest:null as {arg1:0;reason:13}|null,channelCancelledProved:false as const};
 if(!input.activeSkillHandleValid)return{...base,outcome:'invalid-active-handle' as const};
 if(!input.currentSlotHandleValid)return{...base,outcome:'invalid-slot-handle' as const};
 if(input.delaySkillAbortAD)return{...base,pendingAfter:true,outcome:'deferred' as const};
 return{...base,abortRequest:{arg1:0 as const,reason:13 as const},outcome:'requested' as const};
}
