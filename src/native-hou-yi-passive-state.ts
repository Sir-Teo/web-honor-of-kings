/** Conditional successful native SELF branch adapter; not an AGE/buff scheduler. */
export { NATIVE_HOU_YI_PASSIVE_CLOCK_PROOF as NATIVE_HOU_YI_PASSIVE_STATE_CLOCK_CORRECTION_PROOF } from './native-hou-yi-passive-clock-profile';
import { NATIVE_HOU_YI_PASSIVE_PRODUCERS } from './native-hou-yi-passive-producer-profile';
export { NATIVE_HOU_YI_PASSIVE_PRODUCER_PROOF } from './native-hou-yi-passive-producer-profile';
import { nativeHouYiPassiveNextOverlay } from './native-hou-yi-passive';
import { nativeHouYiPassiveGatePrepared } from './native-hou-yi-passive-gate';
import { nativeHouYiStrengthenedBulletPrepared } from './native-hou-yi-strengthened-selection';
export const NATIVE_HOU_YI_PASSIVE_DISPATCH_PROOF = {url:'/reference/native-combat/hou-yi-passive-dispatch.json',sha256:'9652881f1439fe993645588986114c191991b9861891ba6356bdf53643f1ad66'} as const;
export interface NativeHouYiPassiveEffect { id:number; combineId:169920|169900; layers:number; actionCurrentMs:number; pendingStop:boolean }
export interface NativeHouYiPassiveState { nextBrowserEffectId:number; effects:NativeHouYiPassiveEffect[] }
export interface NativeHouYiPassiveEvent { operation:'remove'|'install'|'request-deferred-stop'|'check-three-layers'; combineId:169920|169900|169910; effectId?:number; layers?:number; admitted?:boolean }
export interface NativeHouYiPassiveHitContract {
 producer:keyof typeof NATIVE_HOU_YI_PASSIVE_PRODUCERS;
 /** Resolved current time after the successful native initial tick; no guessed startup delta. */
 installedActionCurrentMs:number;
 successfulOrdinarySelfAdmission:true;
 sourceLiteralDefaults:true;
 noReferenceOverrides:true;
 synchronousOldAttackSpeedStopDepth0:true;
 noReentrantCallbacks:true;
}
export const createNativeHouYiPassivePreparedState = ():NativeHouYiPassiveState => ({nextBrowserEffectId:1,effects:[]});
function clone(s:NativeHouYiPassiveState):NativeHouYiPassiveState {
 if(!Number.isSafeInteger(s.nextBrowserEffectId)||s.nextBrowserEffectId<1)throw new RangeError('invalid browser effect counter');
 const ids=new Set<number>();
 for(const e of s.effects){if(!Number.isSafeInteger(e.id)||e.id<1||e.id>=s.nextBrowserEffectId||ids.has(e.id)||![169920,169900].includes(e.combineId)||!Number.isInteger(e.actionCurrentMs)||e.actionCurrentMs<0||e.actionCurrentMs>3000||!Number.isInteger(e.layers)||e.layers<1||e.layers>(e.combineId===169920?3:1)||typeof e.pendingStop!=='boolean'||(e.combineId===169920&&e.pendingStop))throw new RangeError('unsupported prepared effect state');ids.add(e.id);}
 if(s.effects.filter(e=>e.combineId===169920).length>1||s.effects.filter(e=>e.combineId===169900&&!e.pendingStop).length>1)throw new RangeError('ordinary active context invariant');
 return {nextBrowserEffectId:s.nextBrowserEffectId,effects:s.effects.map(e=>({...e}))};
}
export function nativeHouYiPassivePreparedSnapshot(s:NativeHouYiPassiveState) {
 const v=clone(s); const as=v.effects.find(e=>e.combineId===169920);
 return {layers:as?.layers??0,flatAttackSpeedRaw:(as?.layers??0)*200,strengthened:nativeHouYiStrengthenedBulletPrepared(v.effects.filter(e=>e.combineId===169900).map(()=>1),0),pendingStopEffectIds:v.effects.filter(e=>e.pendingStop).map(e=>e.id)};
}
export function nativeHouYiPassiveAcceptMainHitPrepared(state:NativeHouYiPassiveState,input:NativeHouYiPassiveHitContract) {
 if(input.successfulOrdinarySelfAdmission!==true||input.sourceLiteralDefaults!==true||input.noReferenceOverrides!==true||input.synchronousOldAttackSpeedStopDepth0!==true||input.noReentrantCallbacks!==true)throw new RangeError('successful ordinary source branch required');
 if(!Object.hasOwn(NATIVE_HOU_YI_PASSIVE_PRODUCERS,input.producer)||!Number.isInteger(input.installedActionCurrentMs)||input.installedActionCurrentMs<1||input.installedActionCurrentMs>=1000)throw new RangeError('unsupported producer or resolved initial action time');
 const s=clone(state),events:NativeHouYiPassiveEvent[]=[];
 const install=(combineId:169920|169900,layers:number)=>{const effect={id:s.nextBrowserEffectId++,combineId,layers,actionCurrentMs:input.installedActionCurrentMs,pendingStop:false};s.effects.push(effect);events.push({operation:'install',combineId,effectId:effect.id,layers});};
 const applyLayers=()=>{const old=s.effects.find(e=>e.combineId===169920);const n=nativeHouYiPassiveNextOverlay(old?.layers??0);if(old){s.effects=s.effects.filter(e=>e.id!==old.id);events.push({operation:'remove',combineId:169920,effectId:old.id,layers:old.layers});}install(169920,n);};
 const check=()=>{const n=s.effects.find(e=>e.combineId===169920)?.layers??0;const admitted=nativeHouYiPassiveGatePrepared({sameActorAndGeneration:true,matchingBuffLayers:n,sourceLiteralDefaults:true,ordinaryHeroType0:true,noReferenceOverrides:true});events.push({operation:'check-three-layers',combineId:169910,layers:n,admitted});if(admitted){for(const old of s.effects.filter(e=>e.combineId===169900&&!e.pendingStop)){old.pendingStop=true;events.push({operation:'request-deferred-stop',combineId:169900,effectId:old.id});}install(169900,1);}};
 for(const combineId of NATIVE_HOU_YI_PASSIVE_PRODUCERS[input.producer]){if(combineId===169920)applyLayers();else check();}
 return {state:s,events};
}
/** Caller supplies the requested pre-clamp AGE time; stored Action148 alone cannot signal expiry. */
export function nativeHouYiPassiveSetActionCurrentPrepared(state:NativeHouYiPassiveState,id:number,currentMs:number) {
 const s=clone(state),e=s.effects.find(e=>e.id===id);if(!e||e.pendingStop)throw new RangeError('active non-pending effect required');
 if(!Number.isInteger(currentMs)||currentMs<e.actionCurrentMs||currentMs>2147483647)throw new RangeError('resolved action current must be nondecreasing signed32');
 if(currentMs>3000){if(e.combineId===169920)s.effects=s.effects.filter(v=>v.id!==id);else{e.actionCurrentMs=3000;e.pendingStop=true;}}else e.actionCurrentMs=currentMs;
 return s;
}
/** Corresponds to the own-context Duration.leave callback; no native queue-drain timing inferred. */
export function nativeHouYiPassiveCompleteDeferredStopPrepared(state:NativeHouYiPassiveState,id:number) {
 const s=clone(state),e=s.effects.find(v=>v.id===id);if(!e||!e.pendingStop)throw new RangeError('pending own context required');s.effects=s.effects.filter(v=>v.id!==id);return s;
}
