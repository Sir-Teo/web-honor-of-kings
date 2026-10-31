export interface NativeHeroCooldownState{remainingMs:number;totalMs:number;cachedCalculatedMs:number;ready:boolean}
export interface NativeHeroCooldownTickAdmission{
 ordinaryHeroSlotOwnerAndSkillComponentValid:true;
 actualEffectiveIntegerActorDelta:true;
 notificationListenersNonmutating:true;
}
const signed=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 cooldown input required');return n;};
/**Whole2c47f20 timer result for nonbasic hero slots1/2/3. Slot35 is separate
 * from encoded remaining3c, total40 and calculated cache44. Owner rate is
 * applied with MULW wrap before signed division, never a float countdown. */
export function nativeTickHeroCooldown(state:NativeHeroCooldownState,actorDeltaMs:number,input:{slotIndex:1|2|3;flag10:number;flag11:number;rateCount:number;rateValue:number},admission:NativeHeroCooldownTickAdmission){
 for(const key of ['ordinaryHeroSlotOwnerAndSkillComponentValid','actualEffectiveIntegerActorDelta','notificationListenersNonmutating']as const)if(admission[key]!==true)throw new RangeError(`Unproved hero cooldown ${key}`);
 for(const n of[state.remainingMs,state.totalMs,state.cachedCalculatedMs,actorDeltaMs,input.rateCount,input.rateValue])signed(n);
 if(actorDeltaMs<0||![1,2,3].includes(input.slotIndex)||typeof state.ready!=='boolean'||[input.flag10,input.flag11].some(n=>!Number.isInteger(n)||n<0||n>255))throw new RangeError('Ordinary hero cooldown slot, flags and integer Actor delta required');
 const pausedReason=(input.flag10&1)?'flag10-bit0':input.flag11?'flag11':state.ready?'already-ready':null;
 if(pausedReason)return{state:{...state},effectiveDeltaMs:null,pausedReason,readyCallbackRequested:false,cooldownEvent:null};
 const rate=input.rateCount>=1?input.rateValue:10000;
 const effectiveDeltaMs=Math.trunc(Math.imul(rate,actorDeltaMs)/10000)|0;
 const raw=(state.remainingMs-effectiveDeltaMs)|0,ready=raw<=0;
 return{state:{...state,remainingMs:ready?0:raw,ready},effectiveDeltaMs,pausedReason:null,readyCallbackRequested:ready,cooldownEvent:ready?'ready' as const:'progress' as const};
}
