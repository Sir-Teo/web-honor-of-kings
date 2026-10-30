export {NATIVE_ARTHUR_DELAYED_STOP_TEARDOWN_SOURCE} from './native-arthur-delayed-stop-teardown-profile';
export interface NativeArthurOrdinaryStopActionState {action231:boolean;action237:boolean;action238:false}
const flags=(...v:unknown[])=>{if(v.some(x=>typeof x!=='boolean'))throw new RangeError('Exact original flag state required');};
/** Only actual ordinary context vtable473c798 virtual78, arg0/0, pending238false.
 * Actor callbacks before this selected route must preserve the same handles.
 * Valid context Action is cleared even when ActionStop returns without queueing.
 * Slot e0/SkillComponent90 identity is not directly cleared by this route. */
export function nativeArthurOrdinaryDelayedStopRequestPrepared(input:{activeContextValid:boolean;actionHandleValid:boolean;action:NativeArthurOrdinaryStopActionState},g:{actualReason13RequestAndOrdinaryVtable473c798:true;actorCallbacksPreserveSelectedHandles:true;noReentrantStopMutation:true}){
 flags(input.activeContextValid,input.actionHandleValid,input.action.action231,input.action.action237);
 if(input.action.action238!==false||g.actualReason13RequestAndOrdinaryVtable473c798!==true||g.actorCallbacksPreserveSelectedHandles!==true||g.noReentrantStopMutation!==true)throw new RangeError('Prepared ordinary non-immediate delayed stop required');
 const valid=input.activeContextValid&&input.actionHandleValid;
 const queued=valid&&!input.action.action231&&!input.action.action237;
 return{action:queued?{action231:true,action237:true,action238:false as const}:{...input.action},contextActionHandleCleared:valid,stopQueueAppendRequested:queued,eventLeaveRequested:false as const,synchronousChannelCancel:false as const};
}
/** Selected manager stopqueue prefix calls ActionStop(true,false). This exposes
 * event C0 delivery only for the admitted single ordinary active track. Actual
 * ForbidAbility/controller mutations and any callback cancellation are external.
 * Depth-positive pending238 resume timing is deliberately outside this helper. */
export function nativeArthurOrdinaryStopQueueDrainPrepared(input:{managerEnabled:boolean;queuedActionGenerationValid:boolean;executionDepth:number;activeEventPresent:boolean},g:{actualQueuedAction231And237True238False:true;selectedSingleActiveOrdinaryTrackNoRecovery:true;noNetworkOrActionCompletionOverride:true;callbacksNonReentrantAndNonMutating:true}){
 flags(input.managerEnabled,input.queuedActionGenerationValid,input.activeEventPresent);
 if(!Number.isInteger(input.executionDepth)||input.executionDepth<0||input.executionDepth>2147483647||g.actualQueuedAction231And237True238False!==true||g.selectedSingleActiveOrdinaryTrackNoRecovery!==true||g.noNetworkOrActionCompletionOverride!==true||g.callbacksNonReentrantAndNonMutating!==true)throw new RangeError('Prepared selected stopqueue teardown required');
 if(!input.managerEnabled||!input.queuedActionGenerationValid)return{action:{action231:true,action237:true,action238:false},eventLeaveRequested:false,managerRemovalRequested:false,channelCancelledProved:false as const};
 if(input.executionDepth>0)return{action:{action231:true,action237:true,action238:true},eventLeaveRequested:false,managerRemovalRequested:false,channelCancelledProved:false as const};
 return{action:{action231:false,action237:true,action238:false},eventLeaveRequested:input.activeEventPresent,managerRemovalRequested:true,channelCancelledProved:false as const};
}
