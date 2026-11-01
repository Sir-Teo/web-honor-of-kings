import {nativeBuffContextStartupPrepared} from './native-buff-context-startup';

export const NATIVE_ANGELA_R_SELF_EFFECT_STARTUP_SOURCE={url:'/reference/native-combat/angela-r-self-effect-startup.json',sha256:'02dca8a0a7d1105a0c2e09c8d82e3f38c694d6e35ac720e6d5964b7a6e0ab064'} as const;
/** Staged entry contract, not a Game scheduler or a shield/control setter. */
export function nativeAngelaRSelfEffectStartupPrepared(input:{freshRootCurrentMs:number;fullFrameDeltaMs:number;validBuffActionHandle:boolean;levelD73Byte:number},g:{freshPreviousZeroUnchangedOrdinaryRootTrack5:true;successfulSelected142310ContextRequest:true;unitRate3300ChildAndNonmutatingCallbacks:true;actualFrameSynchr58Input:true}){
 const clock=(v:number)=>Number.isInteger(v)&&v>=0&&v<=1000;
 if(!clock(input.freshRootCurrentMs)||!clock(input.fullFrameDeltaMs)||!Number.isInteger(input.levelD73Byte)||input.levelD73Byte<0||input.levelD73Byte>255||typeof input.validBuffActionHandle!=='boolean'||g.freshPreviousZeroUnchangedOrdinaryRootTrack5!==true||g.successfulSelected142310ContextRequest!==true||g.unitRate3300ChildAndNonmutatingCallbacks!==true||g.actualFrameSynchr58Input!==true)throw new RangeError('Prepared fresh Angela R self-effect entry required');
 const selfHitEntered=input.freshRootCurrentMs>0;
 const initial=selfHitEntered?nativeBuffContextStartupPrepared({rowImmediateByte:1,levelD73Byte:input.levelD73Byte,fullFrameDeltaMs:input.fullFrameDeltaMs,validActionHandle:input.validBuffActionHandle},{actualBuffRow3B1ToOwner60AndOriginalTail:true,postDurationCallbackDoesNotMutateOwnerOrAction:true,actualFrameSynchr58Input:true}):null;
 return{selfHitEntered,effectContextRequested:selfHitEntered,initialUpdate:initial?.initialUpdate??false,initialDeltaMs:initial?.initialDeltaMs??0,
  initialStartZeroEventsEntered:!!initial?.initialUpdate&&initial.initialDeltaMs>0};
}
