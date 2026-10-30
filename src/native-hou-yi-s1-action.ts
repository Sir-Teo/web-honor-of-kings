import {nativeBasicAnimationSpeed,type NativeActionRate} from './native-basic-attack-action-speed';
import {NATIVE_HOU_YI_S1_ACTION} from './native-hou-yi-s1-lifetime-profile';
const i32=(v:number)=>{if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 source input required');return v;};
/** The generic ordinary config+A8 producer applies to the actual16903 action;
 * no16900 identity substitution. Prepared effective values remain caller inputs. */
export function nativeHouYiS1PreparedActionRate(input:{skillId:16903;ordinaryConfigAndZeroContextC8:true;slotDurationOverrideMs:number;actionDurationMs:number;effectiveProperty18:number;effectiveProperty27:number;decodedPropertyB4:number;configCoefficient14:number;configBase18:number;noInfluenceAnimationByte:0;auxiliary150Return:number;minimumRate:NativeActionRate}):NativeActionRate{
 if(input.skillId!==16903||input.ordinaryConfigAndZeroContextC8!==true||input.noInfluenceAnimationByte!==0||input.actionDurationMs!==1300)throw new RangeError('Unchanged16903 ordinary A4 context required');
 const override=i32(input.slotDurationOverrideMs),minimum=input.minimumRate;if(minimum.numerator<=0n||minimum.denominator<=0n||minimum.numerator>0x7fffffffffffffffn||minimum.denominator>0x7fffffffffffffffn)throw new RangeError('Positive signed64 installed minimum required');let n:bigint,d:bigint;
 if(override!==0){n=1300n;d=BigInt(override);}else{const p18=i32(input.effectiveProperty18),p27=i32(input.effectiveProperty27),b4=i32(input.decodedPropertyB4),coefficient=i32(input.configCoefficient14),base=i32(input.configBase18),denom=(Math.imul(coefficient,b4)+p27+base)|0,normalized=denom===0?0:Math.trunc(Math.imul(p27,10000)/denom)|0;n=BigInt((p18+normalized+i32(input.auxiliary150Return)+10000)|0);d=10000n;}
 if(n<=0n||d<=0n)throw new RangeError('Positive ordinary Action rate required');return BigInt.asIntN(64,n*minimum.denominator)<BigInt.asIntN(64,minimum.numerator*d)?{...minimum}:{numerator:n,denominator:d};
}
/** Selected source condition picks request flags; controller delivery and clamped
 * verified clip are admitted explicitly. This does not implement crossfade. */
export function nativeHouYiS1AnimationPrepared(installedRate:NativeActionRate,condition0:boolean,a:{verifiedSourceSpell1ClipAndInstalledLegacyPath:true;unchangedSourceClampedWindow:true}){
 if(a.verifiedSourceSpell1ClipAndInstalledLegacyPath!==true||a.unchangedSourceClampedWindow!==true||typeof condition0!=='boolean')throw new RangeError('Actual16903 condition and legacy source path required');const event=NATIVE_HOU_YI_S1_ACTION.animations.find(e=>e.conditions.every(c=>c.value===condition0));if(!event)throw new RangeError('No selected source animation');return{...event,clipSpeed:nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:true,installedRate,playSpeed:1,speedRatio:1,legacy:true,loop:false,clampedStartSeconds:0,clampedEndSeconds:NATIVE_HOU_YI_S1_ACTION.clipStop,eventDurationMs:1000}),controllerBlendOrLeaveAdmitted:false as const};
}
/** Current-slot ChangeSkill unit starts reset on ordinary55 rebuild; saved ID is
 * separate and can still be16901. No old timer is advanced or resurrected. */
export function nativeHouYiS1ResetCurrentCycle(selectedSkillId:16900|16901|16903,a:{ordinary55Param14FalseAndSuccessfulRebuild:true;noLaterChangeUnitWriter:true}){
 if(a.ordinary55Param14FalseAndSuccessfulRebuild!==true||a.noLaterChangeUnitWriter!==true||![16900,16901,16903].includes(selectedSkillId))throw new RangeError('Ordinary rebuilt Hou Yi slot required');return{selectedSkillId,active:false,remainingMs:0,durationMs:0,comboRemainingMs:0,recoverySkillId:0,enabled:true};
}
