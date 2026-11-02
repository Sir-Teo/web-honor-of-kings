import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
import {nativeArthurDelayAbortEnterPrepared,nativeArthurDelayAbortLeavePrepared} from './native-arthur-silence-delayed-stop';
import {NATIVE_ANGELA_S2_ROOT_PROFILE as P} from './native-angela-s2-root-profile';
export {NATIVE_ANGELA_S2_ROOT_SOURCE,NATIVE_ANGELA_S2_ROOT_PROFILE} from './native-angela-s2-root-profile';

/** Selected14220 ordinary root, supplied installed rate and nonmutating callbacks.
 * Own Forbid/Spawn/CD/pose timing only; input caches and rotation stay external. */
export interface BrowserAngelaS2Root {
 readonly rate:NativeActionRate;rootMs:number;entered:boolean;ended:boolean;released:boolean;
 delayAD:boolean;pendingAC:boolean;stopQueued:boolean;delayEntered:boolean;delayLeft:boolean;
}
export function createBrowserAngelaS2Root(rate:NativeActionRate):BrowserAngelaS2Root{
 nativeBasicActionClockStep(0,0,rate);
 return{rate:{...rate},rootMs:0,entered:false,ended:false,released:false,delayAD:false,pendingAC:false,stopQueued:false,delayEntered:false,delayLeft:false};
}
export function requestBrowserAngelaS2RootStop(root:BrowserAngelaS2Root,delayed:boolean){
 if(root.ended||root.stopQueued)return 'inactive' as const;
 if(delayed&&root.delayAD){root.pendingAC=true;return 'deferred' as const;}
 root.stopQueued=true;return 'requested' as const;
}
function leaveDelay(root:BrowserAngelaS2Root){
 const out=nativeArthurDelayAbortLeavePrepared({cachedSlotHandleValid:true,cachedActiveSkillHandleValid:true,
  delayAD:root.delayAD,pendingAC:root.pendingAC,noDelayWhenLeave:false},
  {literalDelaySkillAbortTrueNoDynamicOverride:true,actualMatchingLeaveDelivered:true,noReentrantMutation:true});
 root.delayAD=out.delayAfter;root.pendingAC=out.pendingAfter;root.delayLeft=true;if(out.abortRequest)root.stopQueued=true;
}
export function stopBrowserAngelaS2Root(root:BrowserAngelaS2Root){
 if(root.delayEntered&&!root.delayLeft)leaveDelay(root);
 root.ended=true;root.stopQueued=false;
}
/** Source track2 Leave can queue a stop, but later Spawn7 and CD9 still run in
 * this current pass. A request queued BEFORE this visit is the caller's gate. */
export function advanceBrowserAngelaS2Root(root:BrowserAngelaS2Root,deltaMs:number){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded nonnegative integer Action delta required');
 if(root.ended)return{firstPositive:false,releaseRequested:false,movementForbidden:false};
 const requested=nativeBasicActionClockStep(root.rootMs,deltaMs,root.rate);
 if(requested<root.rootMs)throw new RangeError('Monotonic prepared root clock required');
 root.rootMs=Math.min(requested,P.rootDurationMs);const firstPositive=!root.entered&&root.rootMs>0;
 if(firstPositive)root.entered=true;
 if(!root.delayEntered&&root.rootMs>0){root.delayEntered=true;root.delayAD=nativeArthurDelayAbortEnterPrepared(root.delayAD,true,{literalDelaySkillAbortTrueNoOverride:true}).delayAfter;}
 if(root.delayEntered&&!root.delayLeft&&root.rootMs>P.forbidEndMs)leaveDelay(root);
 const releaseRequested=!root.released&&root.rootMs>P.releaseTickMs;if(releaseRequested)root.released=true;
 root.ended=requested>P.rootDurationMs;
 return{firstPositive,releaseRequested,movementForbidden:root.delayEntered&&!root.delayLeft&&!root.ended};
}
