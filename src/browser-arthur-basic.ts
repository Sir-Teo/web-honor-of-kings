import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
import {createNativeArthurBasicQueryClock,advanceNativeArthurBasicNormalQuery} from './native-arthur-basic';
import type {NativeRawPoint} from './native-movement';

/** Prepared root rate, chosen manager phase and frozen source actor2 birth.
 * Actual actor query enumeration/acceptance and hit/HP dispatch are external. */
export interface BrowserArthurBasicAction {
  skillId:16600|16601;targetId:number;rootMs:number;rate:NativeActionRate;
  born:boolean;queryEntered:boolean;queryLeft:boolean;ended:boolean;unsupported:string|null;
  query:ReturnType<typeof createNativeArthurBasicQueryClock>;
  box?:{centerRaw:NativeRawPoint;forwardRaw:NativeRawPoint};
}
export function createBrowserArthurBasicAction(skillId:16600|16601,targetId:number,rate:NativeActionRate):BrowserArthurBasicAction{
  if(![16600,16601].includes(skillId)||!Number.isSafeInteger(targetId)||targetId<=0||rate.numerator<=0n||rate.denominator<=0n)throw new RangeError('Pinned Arthur root, stable victim and prepared rate required');
  return{skillId,targetId,rootMs:0,rate,born:false,queryEntered:false,queryLeft:false,ended:false,unsupported:null,query:createNativeArthurBasicQueryClock()};
}
export function advanceBrowserArthurBasicAction(action:BrowserArthurBasicAction,deltaMs:number){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded nonnegative integer manager delta required');
  if(action.ended||action.unsupported)return{birthRequested:false,queryWorkerInvoked:false};
  const requested=nativeBasicActionClockStep(action.rootMs,deltaMs,action.rate);
  if(requested<action.rootMs)throw new RangeError('Monotonic ordinary root clock required');
  action.rootMs=Math.min(requested,1500);
  // A skipped whole Duration can execute enter/leave callbacks even though no
  // normal Update runs. Reject that uncomposed side-effect route explicitly.
  if(!action.queryEntered&&action.rootMs>500){action.unsupported='fresh whole hit window skipped';return{birthRequested:false,queryWorkerInvoked:false};}
  let birthRequested=false,queryWorkerInvoked=false;
  if(!action.born&&action.rootMs>200&&action.rootMs<=700){action.born=true;birthRequested=true;}
  if(!action.queryLeft&&action.rootMs>200&&action.rootMs<=500){
    action.queryEntered=true;
    const result=advanceNativeArthurBasicNormalQuery(action.query,action.rootMs,true,{ordinaryOriginalReceiverAndFixed1000:true,entryExitDispatchHandledSeparately:true,actualNormalUpdateInsideTrackWindow:true});
    action.query=result.state;queryWorkerInvoked=result.workerInvoked;
  }else if(action.rootMs>500)action.queryLeft=true;
  if(requested>1500)action.ended=true;
  return{birthRequested,queryWorkerInvoked};
}
