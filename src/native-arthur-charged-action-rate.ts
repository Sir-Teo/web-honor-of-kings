import {nativeBasicActionClockStep,nativeBasicAnimationSpeed,type NativeActionRate} from './native-basic-attack-action-speed';
import {NATIVE_ARTHUR_CHARGED_ACTION_RATE_PROFILE as P} from './native-arthur-charged-action-rate-profile';
export {NATIVE_ARTHUR_CHARGED_ACTION_RATE_PROFILE} from './native-arthur-charged-action-rate-profile';
function i32(x:number,name:string){if(!Number.isInteger(x)||x< -2147483648||x>2147483647)throw new RangeError(`${name}: signed32 required`);return x;}
function rate(x:NativeActionRate){if(x.numerator<=0n||x.denominator<=0n||x.numerator>0x7fffffffffffffffn||x.denominator>0x7fffffffffffffffn)throw new RangeError('Positive signed64 ordinary rate required');}
/** Exact16603 row475 under the original ordinary producer; no alias to16600.
 * Inputs are resolved getter/stage returns, not raw baselines or CD ratios.
 * Slot override is the actual selected head120; no current source values implied. */
export function nativeArthurChargedRootRatePrepared(input:{
 skillId:16603;ordinaryConfigAndZeroContextC8:true;noLaterRateMutation:true;
 slotDurationOverrideMs:number;effectiveProperty18:number;effectiveProperty27:number;
 decodedPropertyB4:number;configCoefficient14:number;configBase18:number;
 auxiliary150Return:number;minimumRate:NativeActionRate;
}):NativeActionRate{
 if(input.skillId!==16603||input.ordinaryConfigAndZeroContextC8!==true||input.noLaterRateMutation!==true)throw new RangeError('Prepared original16603 ordinary-config c8zero required');
  const override = i32(input.slotDurationOverrideMs, 'slot120');
  rate(input.minimumRate);
  let candidate: NativeActionRate;
  if (override !== 0) {
    candidate = { numerator: BigInt(1200), denominator: BigInt(override) };
  } else {
    const p18 = i32(input.effectiveProperty18, 'property18');
    const p27 = i32(input.effectiveProperty27, 'property27');
    const b4 = i32(input.decodedPropertyB4, 'propertyB4');
    const coefficient = i32(input.configCoefficient14, 'config14');
    const base = i32(input.configBase18, 'config18');
    const denom = ((Math.imul(coefficient, b4) + p27) + base) | 0;
    const normalized27 = denom === 0 ? 0 : Math.trunc(Math.imul(p27, 10000) / denom) | 0;
    
    const stats = (p18 + normalized27) | 0;
    const numerator = ((stats + i32(input.auxiliary150Return, 'auxiliary150')) + 10000) | 0;
    candidate = { numerator: BigInt(numerator), denominator: 10000n };
  }
  // Native numerator0 takes a separate absolute-evaluation/pause branch.
  rate(candidate);
  const left = BigInt.asIntN(64, candidate.numerator * input.minimumRate.denominator);
  const right = BigInt.asIntN(64, input.minimumRate.numerator * candidate.denominator);
  return left < right ? { ...input.minimumRate } : candidate;
}

/** Selected integer unit/update stage only. Initial update and frame scheduler
 * are caller-owned; per-update fractions are discarded by original code. */
export function nativeArthurChargedRootClockStep(currentMs:number,deltaMs:number,installedRate:NativeActionRate){return nativeBasicActionClockStep(currentMs,deltaMs,installedRate);}
/** Source track8 requests nonlegacy Spell1. Actual installed controller path,
 * clip window clamping and speedRatio remain supplied; no Animator entry claim. */
export function nativeArthurChargedSpell1Prepared(input:{
 installedOrdinaryManagedPathAdmitted:true;installedRate:NativeActionRate;
 actualSpeedRatio:number;clampedStartSeconds:number;clampedEndSeconds:number;
}){
 const speed=nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:input.installedOrdinaryManagedPathAdmitted,
 installedRate:input.installedRate,playSpeed:P.animation.playSpeed,speedRatio:input.actualSpeedRatio,
 legacy:false,loop:false,clampedStartSeconds:input.clampedStartSeconds,clampedEndSeconds:input.clampedEndSeconds,eventDurationMs:1200});
 return{...P.animation,speed};
}
