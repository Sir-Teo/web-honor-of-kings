import {nativeArthurChargedRootRatePrepared,nativeArthurChargedRootClockStep,nativeArthurChargedSpell1Prepared,
  NATIVE_ARTHUR_CHARGED_ACTION_RATE_PROFILE as P} from './native-arthur-charged-action-rate';
import type {NativeActionRate} from './native-basic-attack-action-speed';
import type {BrowserBasicAnimation} from './browser-basic-action';

export interface BrowserArthurChargedRoot {
  readonly skillId:16603;readonly targetId:number;readonly rate:NativeActionRate;
  readonly animation:BrowserBasicAnimation;rootMs:number;entered:boolean;ended:boolean;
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
  return{skillId:16603,targetId,rate,animation,rootMs:0,entered:false,ended:false};
}

/** One chosen manager update, including the first full frame for a fresh root.
 * Caller schedules this once; fractions are discarded independently each pass.
 * The source declared root clamps at1200, remaining alive at exact equality.
 * Returned animation is only the positive0 entry REQUEST, not controller entry.
 * Movement restriction represents the two adjoining source0..330/330..500 tracks
 * at the current sample; full controller interruption/skill cache is unported. */
export function advanceBrowserArthurChargedRoot(root:BrowserArthurChargedRoot,deltaMs:number){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded nonnegative integer manager delta required');
  if(root.ended)return{firstPositive:false,animationRequested:false,movementForbidden:false};
  const requested=nativeArthurChargedRootClockStep(root.rootMs,deltaMs,root.rate);
  if(requested<root.rootMs)throw new RangeError('Monotonic prepared root clock required');
  root.rootMs=Math.min(requested,P.rootDurationMs);
  const firstPositive=!root.entered&&root.rootMs>0;
  if(firstPositive)root.entered=true;
  root.ended=requested>P.rootDurationMs;
  return{firstPositive,animationRequested:firstPositive,movementForbidden:root.rootMs>0&&root.rootMs<=500&&!root.ended};
}
