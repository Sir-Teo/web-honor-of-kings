import type {NativeHeroCooldownState} from './native-hero-cooldown-tick';
const int32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 native cooldown cache input required');return n;};
/**Original2c48988 state projection after actual GetCD/config ID are resolved.
 * Cache44 is independent of remaining3c,total40 and Slot35 readiness. Final
 * notification subscribers are explicitly excluded from mutating this state.
 */
export function nativeSkillCooldownCacheRefreshPrepared(state:NativeHeroCooldownState,calculatedMs:number|null,input:{slotIndex:1|2|3|6;configSkillId:number;cacheDisabled38:boolean;notify:boolean},admission:{actualOriginalGetCDAndConfigIdResolved:true;originalDebugGateNonmutating:true;notificationListenersNonmutating:true}){
 for(const key of ['actualOriginalGetCDAndConfigIdResolved','originalDebugGateNonmutating','notificationListenersNonmutating']as const)if(admission[key]!==true)throw new RangeError(`Unproved cache ${key}`);
 for(const n of [state.remainingMs,state.totalMs,state.cachedCalculatedMs,input.configSkillId])int32(n);
 if(typeof state.ready!=='boolean'||typeof input.cacheDisabled38!=='boolean'||typeof input.notify!=='boolean'||![1,2,3,6].includes(input.slotIndex))throw new RangeError('Actual readiness, cache flags and admitted nonbasic slot required');
 if(input.cacheDisabled38)return{state:{...state},calculationRequested:false,cacheChanged:false,notification:null};
 if(calculatedMs===null||int32(calculatedMs)<0)throw new RangeError('Resolved nonnegative original GetCD result required');
 const cacheChanged=state.cachedCalculatedMs!==calculatedMs;
 return{state:{...state,cachedCalculatedMs:calculatedMs},calculationRequested:true,cacheChanged,
  notification:cacheChanged&&input.notify?{eventId:502 as const,slotIndex:input.slotIndex,configSkillId:input.configSkillId,value1:calculatedMs,value2:calculatedMs,flags:[0,1]as const}:null};
}
