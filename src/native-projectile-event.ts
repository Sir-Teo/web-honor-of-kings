export const NATIVE_ANGELA_MOVE_EVENT_SOURCE={
  proofSha256:'71419a4a6f76e4d2127a8e52b696fe5c27d5a993954808c7babcf561781a70a4',
  startMs:200,endMs:858,actionLengthMs:1000,
  scope:'Ordinary increasing child-action integer time, no action overrides or external stops. Enter/leave/component-update clock only; no visual deletion or native global cadence claim.'
}as const;
export interface NativeProjectileEventState {
  readonly requestedTimeMs:number;readonly previousRelativeMs:number;readonly entered:boolean;readonly left:boolean;
}
export type NativeProjectileEvent={kind:'enter'|'leave';actionTime:number}|{kind:'ordinaryUpdate';actionTime:number;relative:number;delta:number};
export function createNativeProjectileEventState():NativeProjectileEventState{return{requestedTimeMs:0,previousRelativeMs:0,entered:false,left:false};}
/** Absolute child-local time, not elapsed wall time. A late first request can
 * enter then leave without a movement update; end crossings never catch up. */
export function advanceNativeProjectileEvent(previous:NativeProjectileEventState,requestedTimeMs:number,componentEligible=true){
  if(!Number.isInteger(requestedTimeMs)||requestedTimeMs<previous.requestedTimeMs||requestedTimeMs>2147483647)throw new RangeError('Increasing signed32 action time required');
  const actionTime=Math.min(requestedTimeMs,NATIVE_ANGELA_MOVE_EVENT_SOURCE.actionLengthMs);
  let state={...previous,requestedTimeMs};const events:NativeProjectileEvent[]=[];
  if(actionTime<NATIVE_ANGELA_MOVE_EVENT_SOURCE.startMs||state.left)return{state,events};
  if(!state.entered){state={...state,entered:true,previousRelativeMs:0};events.push({kind:'enter',actionTime});}
  if(actionTime>NATIVE_ANGELA_MOVE_EVENT_SOURCE.endMs){state={...state,left:true};events.push({kind:'leave',actionTime});}
  else if(componentEligible){
    const relative=actionTime-NATIVE_ANGELA_MOVE_EVENT_SOURCE.startMs;
    events.push({kind:'ordinaryUpdate',actionTime,relative,delta:relative-state.previousRelativeMs});
    state={...state,previousRelativeMs:relative};
  }
  return{state,events};
}
