/** Source event payloads only. Delivery, host/watch mode and concrete camera lifecycle are separate. */
export type NativeHouYiWatchEventAdmission={phase:'enter'|'leave';contextValid:boolean;sourceValid:boolean;targetValid:boolean;subscription:number;suppressed:boolean};
export function nativeHouYi16930WatchEventPrepared(a:NativeHouYiWatchEventAdmission,cachedTarget:number,sourceActorId:number,targetVirtualId:number,skillId:number){
 const trace:{subscription:number;phase:number;payload:number[]}[]=[];const subscription=a.subscription>>>0;
 let next=cachedTarget>>>0;
 if(a.phase==='enter'){
  if(a.contextValid&&a.sourceValid&&a.targetValid){next=targetVirtualId>>>0;if(subscription!==0)trace.push({subscription,phase:1,payload:[sourceActorId>>>0,next,skillId>>>0]});}
 }else if(!a.suppressed&&a.sourceValid&&subscription!==0)trace.push({subscription,phase:2,payload:[sourceActorId>>>0,next]});
 return{trace,cachedTarget:next};
}
/** Actual managed callback already admitted; no assumption the AGE producer selected this slot/phase. */
export function nativeHouYiIndicatorAgeCompletionPrepared(kind:'event'|'fail',slot:number,agePhase:number){return[slot>>>0,kind==='event'?0x200:0x1000,1,agePhase>>>0,0];}
export {NATIVE_HOU_YI_16930_CAMERA_EVENT_SOURCE,NATIVE_HOU_YI_16930_CAMERA_EVENT_TRACKS}from'./native-hou-yi-16930-camera-event-profile';
