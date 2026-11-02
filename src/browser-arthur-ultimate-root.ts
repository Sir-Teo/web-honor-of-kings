import {nativeArthurUltimateRootClockStep} from './native-arthur-ultimate-move';
import {nativeArthurU1ObservedInstalledRate} from './native-arthur-u1-selected-rate';
import {nativeArthurUltimateCdTickPrepared} from './native-arthur-ultimate-cd-order';
import {nativeArthurU1InitialTrackStatesPrepared} from './native-arthur-u1-actual-track-start';
import {nativeBasicAnimationSpeed,type NativeActionRate} from './native-basic-attack-action-speed';
import {BrowserArthurPreparedUltimateMove9} from './browser-arthur-prepared-ultimate-move9';
import {createNativeArthurUltimateDirectState,type NativeArthurUltimateDirectState} from './native-arthur-ultimate-direct';
import {BrowserArthurUltimate} from './browser-arthur-ultimate';
import type {BrowserBasicAnimation} from './browser-basic-action';
import {nativeArthurDelayAbortEnterPrepared,nativeArthurDelayAbortLeavePrepared} from './native-arthur-silence-delayed-stop';

export interface BrowserArthurUltimateRoot{
 readonly targetId:number;readonly rate:NativeActionRate;readonly animation:BrowserBasicAnimation;
 readonly motion:BrowserArthurPreparedUltimateMove9;readonly graph:BrowserArthurUltimate;
 direct:NativeArthurUltimateDirectState;rootMs:number;entered:boolean;ended:boolean;
 publishedMove9:boolean;
 cdStopConsumed:boolean;cdRequestConsumed:boolean;cdTrack18Active:boolean;
 delayAD:boolean;pendingAC:boolean;stopQueued:boolean;delayWindows:{entered:boolean;left:boolean}[];
 motionUnsupported?:string;
}
/** Select the guarded installed U1 rate from the frozen native runtime. Its
 * actual config48 contextC8=3 takes the alternate producer, not the historical
 * prepared zero-C8/P18 route. Future rate/context mutation is not followed. */
export function createBrowserArthurUltimateRoot(targetId:number):BrowserArthurUltimateRoot{
 if(!Number.isInteger(targetId)||targetId<1||targetId>4294967295)throw new RangeError('Stable positive uint32 ultimate target required');
 const rate=nativeArthurU1ObservedInstalledRate({useFrozenPatchedRuntimeU1Rate:true});
 const animation:BrowserBasicAnimation={skillId:16630,clipName:'Spell3',clipSha256:'5f5fbdb55cf7166cdfde1a9fffad31146c002c86a1fa767ec16d3fe1da57befc',
  legacy:false,clipStartSeconds:0,clipEndSeconds:2,clipLengthSeconds:2,
  speed:nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:true,installedRate:rate,playSpeed:1,speedRatio:1,
   legacy:false,loop:false,clampedStartSeconds:0,clampedEndSeconds:2,eventDurationMs:2000})};
 return{targetId,rate,animation,motion:new BrowserArthurPreparedUltimateMove9(rate,{
  actualUnscaledU1Move9AndLiteralFields:true,actualInstalledActionRateAndNoLaterMutation:true,
  selectedFrozenFiveMapFrame0Masks129_0_0:true,selectedCommonIndexedReceiverMode1LockYFalse:true,
  selectedOrdinaryLeaveFlags1901911a8CdC4Zero:true,noDimensionRecordControllerOrFieldOverrides:true,
  nonMutatingActorControllerAndFrameCallbacks:true}),graph:BrowserArthurUltimate.create(),direct:createNativeArthurUltimateDirectState(),
  // U1eventFlags9=1 maps to template68. Action.Start skips that stop-only
  // track; the earlier already-started18 fixture does not admit normal Start.
  rootMs:0,entered:false,ended:false,publishedMove9:false,cdStopConsumed:false,cdRequestConsumed:false,
  delayAD:false,pendingAC:false,stopQueued:false,delayWindows:[{entered:false,left:false},{entered:false,left:false}],
  cdTrack18Active:nativeArthurU1InitialTrackStatesPrepared().track18.active};
}

/** Prepared current ordinary16630 slot3 with no external AD writers. */
export function requestBrowserArthurUltimateRootStop(root:BrowserArthurUltimateRoot,delayed:boolean){
 if(root.ended||root.stopQueued)return 'inactive' as const;
 if(delayed&&root.delayAD){root.pendingAC=true;return 'deferred' as const;}
 root.stopQueued=true;return 'requested' as const;
}
function leaveDelay(root:BrowserArthurUltimateRoot,index:number){
 const out=nativeArthurDelayAbortLeavePrepared({cachedSlotHandleValid:true,cachedActiveSkillHandleValid:true,
  delayAD:root.delayAD,pendingAC:root.pendingAC,noDelayWhenLeave:index===0},
  {literalDelaySkillAbortTrueNoDynamicOverride:true,actualMatchingLeaveDelivered:true,noReentrantMutation:true});
 root.delayAD=out.delayAfter;root.pendingAC=out.pendingAfter;root.delayWindows[index].left=true;
 if(out.abortRequest)root.stopQueued=true;
}
/** Caller delivers Move9's entered C0 separately, without advancing its clock.
 * First-window noDelayLeave preserves AC even during immediate cleanup. */
export function stopBrowserArthurUltimateRoot(root:BrowserArthurUltimateRoot){
 if(root.ended&&!root.stopQueued)return{refundRequested:false};
 root.delayWindows.forEach((w,i)=>{if(w.entered&&!w.left)leaveDelay(root,i);});
 const refundRequested=!root.cdStopConsumed;
 root.ended=true;root.stopQueued=false;root.graph.stopRoot();return{refundRequested};
}

/** One ordinary initialized Action pass. Source track6 precedes18, so a fresh
 * >150 pass stops18. Its stop-only initialization flag keeps it inactive during
 * normal Start. Special Action.Stop/refund activation and configured-CD start
 * remain separate from an ordinary already-started Tick18 consumer. */
export function advanceBrowserArthurUltimateRootClock(root:BrowserArthurUltimateRoot,deltaMs:number){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded integer manager delta required');
 if(root.ended)return{effectiveActionDeltaMs:0,firstPositive:false,tick18Delivered:false,movementForbidden:false};
 const previous=root.rootMs,requested=nativeArthurUltimateRootClockStep(previous,deltaMs,root.rate);
 root.rootMs=Math.min(requested,2000);const firstPositive=!root.entered&&root.rootMs>0;if(firstPositive)root.entered=true;
 for(let i=0;i<2;i++){
  const w=root.delayWindows[i],start=i===0?0:750,end=i===0?750:950;
  if(!w.entered&&root.rootMs>start){w.entered=true;root.delayAD=nativeArthurDelayAbortEnterPrepared(root.delayAD,true,{literalDelaySkillAbortTrueNoOverride:true}).delayAfter;}
  if(w.entered&&!w.left&&root.rootMs>end)leaveDelay(root,i);
 }
 const cd=nativeArthurUltimateCdTickPrepared(root.rootMs,previous,root.cdStopConsumed,root.cdRequestConsumed,root.cdTrack18Active);
 root.cdStopConsumed=cd.stopConsumed;root.cdRequestConsumed=cd.requestConsumed;root.cdTrack18Active=cd.track18Active;root.ended=requested>2000;
 return{effectiveActionDeltaMs:root.rootMs-previous,firstPositive,tick18Delivered:cd.request,movementForbidden:root.rootMs>0&&root.rootMs<=950&&!root.ended};
}
