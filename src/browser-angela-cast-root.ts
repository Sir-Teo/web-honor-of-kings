import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
import {nativeArthurDelayAbortEnterPrepared,nativeArthurDelayAbortLeavePrepared} from './native-arthur-silence-delayed-stop';
import {NATIVE_ANGELA_S2_ROOT_PROFILE as S2} from './native-angela-s2-root-profile';
import {NATIVE_ANGELA_S1_ROOT_PROFILE as S1} from './native-angela-s1-root-profile';
export const browserAngelaCastProfile=(skillId:14210|14220)=>skillId===14210?S1:S2;
export {NATIVE_ANGELA_VOLUNTARY_ABORT_SOURCE} from './native-angela-voluntary-abort-profile';
export {NATIVE_ANGELA_MOVE_ABORT_SOURCE} from './native-angela-move-abort-profile';

/** Selected14210/14220 ordinary root, supplied installed rate and nonmutating callbacks.
 * Own Forbid/Spawn/CD/pose timing only; input caches and rotation stay external. */
export interface BrowserAngelaCastRoot {
 readonly skillId:14210|14220;readonly rate:NativeActionRate;rootMs:number;entered:boolean;ended:boolean;released:boolean;
 delayAD:boolean;pendingAC:boolean;stopQueued:boolean;delayEntered:boolean;delayLeft:boolean;
}
export function createBrowserAngelaCastRoot(skillId:14210|14220,rate:NativeActionRate):BrowserAngelaCastRoot{
 nativeBasicActionClockStep(0,0,rate);
 return{skillId,rate:{...rate},rootMs:0,entered:false,ended:false,released:false,delayAD:false,pendingAC:false,stopQueued:false,delayEntered:false,delayLeft:false};
}
export function requestBrowserAngelaCastRootStop(root:BrowserAngelaCastRoot,delayed:boolean){
 if(root.ended||root.stopQueued)return 'inactive' as const;
 if(delayed&&root.delayAD){root.pendingAC=true;return 'deferred' as const;}
 root.stopQueued=true;return 'requested' as const;
}
/** Selected direct-command reasons, valid current root and no other mask writer.
 * Pre-entry mask installation/cache replay remain outside this positive-window
 * adapter. Voluntary abort is independent of delayed reaction AD/AC. */
export function requestBrowserAngelaCastInput(root:BrowserAngelaCastRoot,reason:0|1|2|3|6|14){
 if(reason!==0&&reason!==1&&reason!==2&&reason!==3&&reason!==6&&reason!==14)throw new RangeError('Selected basic/skill/Flash/move reason required');
 if(!root.entered||root.ended||root.stopQueued)return 'unselected' as const;
 if(root.delayEntered&&!root.delayLeft)return 'denied' as const;
 requestBrowserAngelaCastRootStop(root,false);return 'requested' as const;
}
function leaveDelay(root:BrowserAngelaCastRoot){
 const out=nativeArthurDelayAbortLeavePrepared({cachedSlotHandleValid:true,cachedActiveSkillHandleValid:true,
  delayAD:root.delayAD,pendingAC:root.pendingAC,noDelayWhenLeave:false},
  {literalDelaySkillAbortTrueNoDynamicOverride:true,actualMatchingLeaveDelivered:true,noReentrantMutation:true});
 root.delayAD=out.delayAfter;root.pendingAC=out.pendingAfter;root.delayLeft=true;if(out.abortRequest)root.stopQueued=true;
}
export function stopBrowserAngelaCastRoot(root:BrowserAngelaCastRoot){
 if(root.delayEntered&&!root.delayLeft)leaveDelay(root);
 root.ended=true;root.stopQueued=false;
}
/** Source track2 Leave can queue a stop, but later Spawn/CD tracks still run in
 * this current pass. A request queued BEFORE this visit is the caller's gate. */
export function advanceBrowserAngelaCastRoot(root:BrowserAngelaCastRoot,deltaMs:number){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded nonnegative integer Action delta required');
 if(root.ended)return{firstPositive:false,releaseRequested:false,movementForbidden:false};
 const P=browserAngelaCastProfile(root.skillId);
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
