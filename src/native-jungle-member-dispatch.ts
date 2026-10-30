export {NATIVE_JUNGLE_MEMBER_DISPATCH_SOURCE} from './native-jungle-member-dispatch-profile';
export interface NativeJungleTrackedActorHandle {pointer:bigint;generation:number}
function handle(h:NativeJungleTrackedActorHandle){if(typeof h.pointer!=='bigint'||h.pointer<0n||h.pointer>0xffffffffffffffffn||!Number.isInteger(h.generation)||h.generation<0||h.generation>0xffffffff)throw new RangeError('Exact uint64 pointer/uint32 generation pair required');}
/** The source initialized-point EVENT14 matching prefix only. It is not an HP0/death/recycle observer.
 * Caller owns actual initialized subscription, payload, wrapper lifetime and list storage/cleanup effects. */
export function nativeJungleTrackedMemberEvent14Prepared(tracked:readonly NativeJungleTrackedActorHandle[],incoming:NativeJungleTrackedActorHandle,g:{actualInitializedPointEvent14DeliveryAndPayload:true;actualTrackedWrappersAndUnderlyingActorHandles:true;nonmutatingWrapper70AndNonreentrantRemovalCompletion:true}) {
 if(g.actualInitializedPointEvent14DeliveryAndPayload!==true||g.actualTrackedWrappersAndUnderlyingActorHandles!==true||g.nonmutatingWrapper70AndNonreentrantRemovalCompletion!==true)throw new RangeError('Actual source event14 callback/list admissions required');
 handle(incoming);for(const h of tracked)handle(h);
 const index=tracked.findIndex(h=>h.pointer===incoming.pointer&&h.generation===incoming.generation);
 return{matched:index>=0,removeIndex:index>=0?index:null,groupCompletionRequested:index>=0,orderedRequests:index>=0?['wrapper70','remove','group100'] as const:[] as const};
}
