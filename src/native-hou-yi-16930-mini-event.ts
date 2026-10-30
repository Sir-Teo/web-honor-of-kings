/** Ordinary source169320 masks clear and authored source0/virtual-target1 resolved by caller. */
export function nativeHouYi169320MiniEventPrepared(a:{phase:'enter'|'leave';sourceValid:boolean;targetValid:boolean;subscription:number;suppressed:boolean;cachedTarget:number},sourceActorId:number,targetVirtualId:number){
 let cachedTarget=a.cachedTarget>>>0;const trace:{subscription:number;phase:number;payload:number[]}[]=[];const subscription=a.subscription>>>0;
 if(a.phase==='enter'){
  if(a.sourceValid&&a.targetValid){cachedTarget=targetVirtualId>>>0;if(subscription!==0)trace.push({subscription,phase:1,payload:[sourceActorId>>>0,cachedTarget,11000,42,-1111,0,30]});}
 }else if(!a.suppressed&&a.sourceValid&&cachedTarget!==0&&subscription!==0)trace.push({subscription,phase:2,payload:[sourceActorId>>>0,cachedTarget,0]});
 return{trace,cachedTarget};
}
export{NATIVE_HOU_YI_16930_MINI_EVENT_SOURCE,NATIVE_HOU_YI_169320_MINI_INPUTS}from'./native-hou-yi-16930-mini-event-profile';
