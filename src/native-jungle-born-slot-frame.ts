/** Prepared selected slot-owned50028 frame. Delivers an Action request, not an installed Action. */
import {nativeJungleBornTimeStepPrepared,type NativeJungleBornTimeState} from './native-jungle-born-time';
export {NATIVE_JUNGLE_BORN_SLOT_FRAME_SOURCE,NATIVE_JUNGLE_CURRENT_JAG_BORN_SLOT_PROFILE} from './native-jungle-born-slot-frame-profile';
export interface NativeJungleBornSlotFrameState {
 time:NativeJungleBornTimeState;
 prefix150:{flag88:boolean;flag10:boolean;timer20:number};
}
export interface NativeJungleBornSlotFrameAdmission {
 actualSelectedOriginalSlotPrefixReadinessAndTimeMethods:true;
 actualCDF8OwnerIsSlotWith35Nonzero:true;
 actualNormalContextRowNullAndOverrideNull:true;
 actual50028ParametersEmptyConditionsCooldownDependencyAndSharing:true;
 actualOwnerSkillValidAndEventHandlePrepared:true;
 actualTimeStateFromInitializationOrSnapshot:true;
 actualActorDeltaMillisecondsAndNoReentrantMutation:true;
}
export function nativeJungleBornSlotFrameStepPrepared(state:NativeJungleBornSlotFrameState,deltaMs:number,slotCounter:number,eventGenerationMatches:boolean,g:NativeJungleBornSlotFrameAdmission){
 const ints=(v:number)=>Number.isInteger(v)&&v>=-2147483648&&v<=2147483647;
 if(!ints(deltaMs)||deltaMs<0||!ints(slotCounter)||typeof eventGenerationMatches!=='boolean'||typeof state.prefix150.flag88!=='boolean'||typeof state.prefix150.flag10!=='boolean'||!ints(state.prefix150.timer20)||(!state.prefix150.flag88&&state.prefix150.flag10)||(state.time.requestCount!==0&&state.time.requestCount!==1)||!ints(state.time.elapsedMs)||state.time.elapsedMs<0||(!state.time.requestCount&&state.time.elapsedMs!==0)||g.actualSelectedOriginalSlotPrefixReadinessAndTimeMethods!==true||g.actualCDF8OwnerIsSlotWith35Nonzero!==true||g.actualNormalContextRowNullAndOverrideNull!==true||g.actual50028ParametersEmptyConditionsCooldownDependencyAndSharing!==true||g.actualOwnerSkillValidAndEventHandlePrepared!==true||g.actualTimeStateFromInitializationOrSnapshot!==true||g.actualActorDeltaMillisecondsAndNoReentrantMutation!==true)throw new RangeError('Exact prepared source slot50028 frame and selected prefix branches required');
 const prefix150={...state.prefix150,timer20:!state.prefix150.flag88&&state.prefix150.timer20>0?(state.prefix150.timer20-deltaMs)|0:state.prefix150.timer20};
 if(slotCounter!==0||!eventGenerationMatches)return{state:{time:{...state.time},prefix150},eventUpdateDeltaMs:null,actionRequest:null};
 const result=nativeJungleBornTimeStepPrepared(state.time,deltaMs,{actualInstalledPhysicalTimeEventParametersZeroOneThenFiveZeros:true,actualZeroCooldownEmptyConditionsDependencyAndSharingGroup:true,actualControllerUpdateDeliveredInMilliseconds:true,noReentrantMutationOrReset:true});
 return{state:{time:result.state,prefix150},eventUpdateDeltaMs:deltaMs,actionRequest:result.actionRequest};
}
