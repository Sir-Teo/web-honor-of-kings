export const NATIVE_BASIC_ATTACK_CD_STATE_SOURCE={url:'/reference/native-combat/basic-attack-cd-state.json',sha256:'c7125e36b936b703047e8c460bb08a13d921d9368dee7a5882845b28030669cb',codeVersion:'12.1.1.6'} as const;
export interface NativeBasicCooldownState {remainingMs:number;totalMs:number;cachedCalculatedMs:number;ready:boolean}
export interface NativeBasicCooldownAdmission {ordinarySlotZero:true;noSpecialFlags:true;noRateAdjustment:true;noSmartOvershoot:true;notificationEffectsExcluded:true}
function int(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 native cooldown milliseconds required');return v;}
function state(s:NativeBasicCooldownState){int(s.remainingMs);int(s.totalMs);int(s.cachedCalculatedMs);if(typeof s.ready!=='boolean')throw new RangeError('Explicit source ready bit required');return{...s};}
function guard(g:NativeBasicCooldownAdmission){if(g.ordinarySlotZero!==true||g.noSpecialFlags!==true||g.noRateAdjustment!==true||g.noSmartOvershoot!==true||g.notificationEffectsExcluded!==true)throw new RangeError('Explicit ordinary cooldown state admissions required');}
export function nativeEncodeCooldownMs(ms:number){const n=int(ms)>>>0;return((n>>>19)|(n<<13))>>>0;}
export function nativeDecodeCooldownMs(word:number){if(!Number.isInteger(word)||word<0||word>0xffffffff)throw new RangeError('Unsigned32 encoded cooldown word required');return((word>>>13)|(word<<19))|0;}
/** Source update after delta adjustment. Already-ready slots do not decrement.
 * Remaining subtraction wraps signed32; exact zero sets ready and clamps0. */
export function nativeTickBasicCooldown(s:NativeBasicCooldownState,deltaMs:number,g:NativeBasicCooldownAdmission){
 guard(g);const next=state(s);int(deltaMs);if(deltaMs<0)throw new RangeError('Ordinary nonnegative effective delta required');if(next.ready)return next;
 const remaining=(next.remainingMs-deltaMs)|0;next.remainingMs=remaining<=0?0:remaining;if(remaining<=0)next.ready=true;return next;
}
/** Source total40 setter followed by remaining3c/ready35 setter. Caller supplies
 * both inputs; cache44 is not automatically copied into remaining. */
export function nativeSetBasicCooldown(s:NativeBasicCooldownState,remainingMs:number,totalMs:number,g:NativeBasicCooldownAdmission){
 guard(g);const next=state(s);int(remainingMs);int(totalMs);if(remainingMs<0||totalMs<0)throw new RangeError('Ordinary nonnegative cooldown setter inputs required');
 return{...next,remainingMs,totalMs,ready:remainingMs===0};
}
/** Source refresh changes only calculated cache, under flag38false and excluded notifications. */
export function nativeRefreshBasicCooldownCache(s:NativeBasicCooldownState,calculatedMs:number,g:NativeBasicCooldownAdmission){
 guard(g);const next=state(s);int(calculatedMs);if(calculatedMs<0)throw new RangeError('Ordinary nonnegative calculated cooldown required');return{...next,cachedCalculatedMs:calculatedMs};
}
/** Pool/reset stage clears counters and releases native owner handle. It does
 * not set ready35. This is not an attack-rearm helper. */
export function nativeResetBasicCooldown(s:NativeBasicCooldownState,g:NativeBasicCooldownAdmission){guard(g);const next=state(s);return{...next,remainingMs:0,totalMs:0,cachedCalculatedMs:0};}
/** The positive initial writepoints only; later initialization callbacks are caller-owned. */
export function nativeInitialBasicCooldownState(skillCDInitialWritesRetained:true,slotReadyInitialWriteRetained:true):NativeBasicCooldownState{
 if(skillCDInitialWritesRetained!==true||slotReadyInitialWriteRetained!==true)throw new RangeError('Explicit retained initialization writes required');return{remainingMs:0,totalMs:0,cachedCalculatedMs:0,ready:true};
}
