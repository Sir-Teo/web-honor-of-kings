import type {NativeBasicCooldownState} from './native-basic-attack-cd-state';
export const NATIVE_ARTHUR_S1_BASIC_CD_SOURCE={url:'/reference/native-combat/arthur-s1-basic-cd.json',sha256:'8890043e939ccc2d17da9986e5131bd8db8622d6d9628713418117fa89c5dd72',combineId:166160,operation:0,slotMask:1,subtractionMs:1000} as const;
export interface NativeArthurBasicCDAdmission {actual166160Application:true;unchangedOperationZeroSlotMaskOne:true;singleOriginalApplication:true;noReadyOrParameterOverride:true;notificationEffectsExcluded:true}
function valid(s:NativeBasicCooldownState){for(const v of[s.remainingMs,s.totalMs,s.cachedCalculatedMs])if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 cooldown state required');if(typeof s.ready!=='boolean')throw new RangeError('Actual prepared ready bit required');}
/** One admitted function16 operation0 request. Exact0 remains not-ready;
 * strictnegative result clears remaining/total and sets ready. */
export function nativeArthurS1BasicCooldown(s:NativeBasicCooldownState,a:NativeArthurBasicCDAdmission):NativeBasicCooldownState{
 for(const k of ['actual166160Application','unchangedOperationZeroSlotMaskOne','singleOriginalApplication','noReadyOrParameterOverride','notificationEffectsExcluded'] as const)if(a[k]!==true)throw new RangeError('Explicit166160 application admissions required');
 valid(s);if(s.ready)return{...s};const remaining=(s.remainingMs-1000)|0;let total=s.totalMs;if(remaining>total)total=remaining;
 return remaining<0?{...s,remainingMs:0,totalMs:0,ready:true}:{...s,remainingMs:remaining,totalMs:total};
}
/** Necessary source SkillSlot gate2faad1c, not full CanCast/CanAttack. */
export function nativeBasicCooldownReadyGate(s:NativeBasicCooldownState){valid(s);return s.ready;}
