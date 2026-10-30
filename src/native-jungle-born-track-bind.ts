/** Selected original R0 track start and original Tick bind. Runtime constructor
 * fixups/physical virtual98 selection remain explicit prepared inputs. */
export const NATIVE_JUNGLE_BORN_TRACK_BIND_SOURCE={url:'/reference/native-entities/jungle-born-track-bind.json',sha256:'d98c052031950287d20cce9fe8db544f8290322dbfc333d2feb3db6743538363'} as const;
export const NATIVE_JUNGLE_BORN_TRACK_PROFILE={runtimeClassHash:0x353f4812,runtimeBytes:344,runtimeFactoryRva:0x39eded0,originalBindRva:0x2a33a64,trackId:0,enabled:true,eventStartRaw:0,firstConditionResult:0x03000101} as const;
export interface NativeJungleBornTrackBindAdmission {
 actualCapturedR0TemplateNodeDescriptorAndSingleDefaultTrack:true;
 actualOriginalTrackConstructorOrOrdinaryReturnReset:true;
 actualOriginalTrackFactoryBindAndFirstTraversal:true;
 actualEnabledTrackEmptyConditionListAndZeroField58:true;
 actualOriginalLocalTrackResultMapAndNoReentrantMutation:true;
 actualPostConstructorMarkerRuntimeVirtual98PreparedOriginal:true;
 actualValidEventTrackParentHandlesAndNoLaterTemplateOverride:true;
}
export function nativeJungleBornTrackBindPrepared(templateNodeId:string,eventStartRaw:number,g:NativeJungleBornTrackBindAdmission){
 if(!templateNodeId||eventStartRaw!==0||Object.values(g).some(v=>v!==true)||!g.actualCapturedR0TemplateNodeDescriptorAndSingleDefaultTrack||!g.actualOriginalTrackConstructorOrOrdinaryReturnReset||!g.actualOriginalTrackFactoryBindAndFirstTraversal||!g.actualEnabledTrackEmptyConditionListAndZeroField58||!g.actualOriginalLocalTrackResultMapAndNoReentrantMutation||!g.actualPostConstructorMarkerRuntimeVirtual98PreparedOriginal||!g.actualValidEventTrackParentHandlesAndNoLaterTemplateOverride)throw new RangeError('Exact prepared original R0 track/bind route required');
 return{runtimeEvent:{templateNodeId,startRaw:0 as const},track:{clock68:0 as const,previous6C:0 as const,flag7A:true as const,enabled79:true as const,active7B:true as const},firstConditionResult:0x03000101 as const,localResultEntry:0x03000101 as const,onDeliveredTick:{parentExecution1EB:true as const},actualRuntimeVirtual98SelectionObserved:false as const,tickDelivered:false as const,actionInstalled:false as const};
}
