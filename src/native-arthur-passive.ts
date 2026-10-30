export {NATIVE_ARTHUR_PASSIVE_SOURCE} from './native-arthur-passive-profile';
const i32=(v:number)=>{if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Actual native signed32 required');return v;};
/** Literal function3 normal request only: actual property5 current-base delta,
 * optional override300 disabled, no other amount terms or final heal modifiers. */
export function nativeArthurPassiveHealBaselinePrepared(property5Delta:number,g:{actualProperty5DeltaGetter:true;noWrapper300OverrideOrOtherAmountTerms:true}){if(g.actualProperty5DeltaGetter!==true||g.noWrapper300OverrideOrOtherAmountTerms!==true)throw new RangeError('Actual property5 delta required');return 100+Math.trunc(i32(property5Delta)*250/10000);}
/** Filter true means NOT reduced. Reads net current-minus-base property15,
 * rather than an arbitrary slow timer or movement-forbid early return. */
export function nativeArthurPassiveSpeedFilterPrepared(property15Delta:number,actualProperty15DeltaGetter:true){if(actualProperty15DeltaGetter!==true)throw new RangeError('Actual property15 delta required');return i32(property15Delta)>=0;}
export interface NativeArthurPassivePeriodicState {previousRelativeMs:number;accumulatorMs:number}
export function createNativeArthurPassivePeriodic(){return{previousRelativeMs:0,accumulatorMs:0};}
/** Entry independently dispatches phase0. This is only normal update: at most
 * one phase1, equality2000 admitted; omitted accurate=false discards overshoot. */
export function advanceNativeArthurPassivePeriodicPrepared(s:NativeArthurPassivePeriodicState,relativeMs:number,g:{actualOriginalNormalUpdateInsideActiveDuration:true;unchanged2000FrequencyAccurateFalseRenderFalse:true}){
 if(g.actualOriginalNormalUpdateInsideActiveDuration!==true||g.unchanged2000FrequencyAccurateFalseRenderFalse!==true||i32(relativeMs)<0||i32(s.previousRelativeMs)<0||relativeMs<s.previousRelativeMs||i32(s.accumulatorMs)<0)throw new RangeError('Actual monotonic ordinary Periodic clock required');
 const added=s.accumulatorMs+relativeMs-s.previousRelativeMs;i32(added);const dispatch=added>=2000;
 return{state:{previousRelativeMs:relativeMs,accumulatorMs:dispatch?0:added},dispatchPhase1:dispatch};
}
/** New root source action dispatches only after its actual selected Tick entry.
 * Passive event/cooldown producer eligibility is intentionally caller supplied. */
export const NATIVE_ARTHUR_PASSIVE_DELIVERY_BOUNDARIES={16600:{eventType:1,rawCooldownMs:0,programMs:200},16610:{eventType:4,rawCooldownMs:500,programMs:500},16620:{eventType:4,rawCooldownMs:2000,programMs:200}} as const;
