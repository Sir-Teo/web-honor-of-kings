import {nativeArthurChargedRootRatePrepared,nativeArthurChargedRootClockStep,nativeArthurChargedSpell1Prepared,
  NATIVE_ARTHUR_CHARGED_ACTION_RATE_PROFILE as P} from './native-arthur-charged-action-rate';
import type {NativeActionRate} from './native-basic-attack-action-speed';
import type {BrowserBasicAnimation} from './browser-basic-action';
import {nativeArthurDelayAbortEnterPrepared,nativeArthurDelayAbortLeavePrepared} from './native-arthur-silence-delayed-stop';

export interface BrowserArthurChargedRoot {
  readonly skillId:16603;readonly targetId:number;readonly rate:NativeActionRate;
  readonly animation:BrowserBasicAnimation;rootMs:number;entered:boolean;ended:boolean;
  delayAD:boolean;pendingAC:boolean;stopQueued:boolean;
  delayWindows:{entered:boolean;left:boolean}[];
}
/** Same prepared zero-other-channel policy as ordinary Game roots, now admitted
 * independently for source16603. Effective AS is supplied, not inferred from CD.
 * Source Spell1 is nonlegacy; the existing sampled browser pose export remains
 * separate from full native controller/curve/skin binding fidelity. */
export function createBrowserArthurChargedRoot(targetId:number,effectiveAttackSpeedRaw:number):BrowserArthurChargedRoot{
  if(!Number.isSafeInteger(targetId)||targetId<=0||targetId>4294967295)throw new RangeError('Stable positive uint32 victim required');
  const rate=nativeArthurChargedRootRatePrepared({skillId:16603,ordinaryConfigAndZeroContextC8:true,noLaterRateMutation:true,
    slotDurationOverrideMs:0,effectiveProperty18:effectiveAttackSpeedRaw,effectiveProperty27:0,decodedPropertyB4:0,configCoefficient14:0,configBase18:0,
    auxiliary150Return:0,minimumRate:{numerator:100n,denominator:1000n}});
  const clip=nativeArthurChargedSpell1Prepared({installedOrdinaryManagedPathAdmitted:true,installedRate:rate,actualSpeedRatio:1,
    clampedStartSeconds:P.animation.clipStartSeconds,clampedEndSeconds:P.animation.clipEndSeconds});
  const animation:BrowserBasicAnimation={skillId:16603,clipName:clip.clipName,clipSha256:'7256826dd232b96ae0529a6bac7371293659ee71c6278b07e3bcdaf019f56bf0',
    legacy:false,clipStartSeconds:clip.clipStartSeconds,clipEndSeconds:clip.clipEndSeconds,clipLengthSeconds:clip.clipEndSeconds-clip.clipStartSeconds,speed:clip.speed};
  return{skillId:16603,targetId,rate,animation,rootMs:0,entered:false,ended:false,
    delayAD:false,pendingAC:false,stopQueued:false,delayWindows:[{entered:false,left:false},{entered:false,left:false}]};
}

/** Selected current ordinary slot0, valid same-generation context, no other AD
 * writers. Immediate reaction bypasses AD; delayed mask0 records pending AC. */
export function requestBrowserArthurChargedStop(root:BrowserArthurChargedRoot,delayed:boolean){
  if(root.ended||root.stopQueued)return 'inactive' as const;
  if(delayed&&root.delayAD){root.pendingAC=true;return 'deferred' as const;}
  root.stopQueued=true;return 'requested' as const;
}

function leaveDelay(root:BrowserArthurChargedRoot,index:number){
  const result=nativeArthurDelayAbortLeavePrepared({cachedSlotHandleValid:true,cachedActiveSkillHandleValid:true,
    delayAD:root.delayAD,pendingAC:root.pendingAC,noDelayWhenLeave:false},{literalDelaySkillAbortTrueNoDynamicOverride:true,
    actualMatchingLeaveDelivered:true,noReentrantMutation:true});
  root.delayAD=result.delayAfter;root.pendingAC=result.pendingAfter;root.delayWindows[index].left=true;
  if(result.abortRequest)root.stopQueued=true;
}

/** Chosen depth-zero manager drain after the current root pass. Do not run
 * future root ticks or synthesize missed self removals; accepted children live. */
export function stopBrowserArthurChargedRoot(root:BrowserArthurChargedRoot){
  root.ended=true;
  root.delayWindows.forEach((window,index)=>{if(window.entered&&!window.left)leaveDelay(root,index);});
}

/** One chosen manager update, including the first full frame for a fresh root.
 * Caller schedules this once; fractions are discarded independently each pass.
 * The source declared root clamps at1200, remaining alive at exact equality.
 * Returned animation is only the positive0 entry REQUEST, not controller entry.
 * Track4 leave can queue a pending stop before track5 enters. Ordinary queued
 * stop does not short-circuit this pass: caller drains after all root tracks.
 * Reentrant callbacks, native current publication and skill cache are separate. */
export function advanceBrowserArthurChargedRoot(root:BrowserArthurChargedRoot,deltaMs:number){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded nonnegative integer manager delta required');
  if(root.ended)return{firstPositive:false,animationRequested:false,movementForbidden:false};
  const requested=nativeArthurChargedRootClockStep(root.rootMs,deltaMs,root.rate);
  if(requested<root.rootMs)throw new RangeError('Monotonic prepared root clock required');
  root.rootMs=Math.min(requested,P.rootDurationMs);
  const firstPositive=!root.entered&&root.rootMs>0;
  if(firstPositive)root.entered=true;
  for(let i=0;i<2;i++){
    const window=root.delayWindows[i],start=i===0?0:330,end=i===0?330:500;
    if(!window.entered&&root.rootMs>start){window.entered=true;root.delayAD=nativeArthurDelayAbortEnterPrepared(root.delayAD,true,{literalDelaySkillAbortTrueNoOverride:true}).delayAfter;}
    if(window.entered&&!window.left&&root.rootMs>end)leaveDelay(root,i);
  }
  root.ended=requested>P.rootDurationMs;
  return{firstPositive,animationRequested:firstPositive,movementForbidden:root.rootMs>0&&root.rootMs<=500&&!root.ended};
}
