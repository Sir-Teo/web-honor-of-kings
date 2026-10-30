/** Eligibility/request boundary only; does not allocate a P5 action or apply HP. */
import {NATIVE_ARTHUR_MARK_DISPATCH_PROFILE as P} from './native-arthur-mark-dispatch-profile';
export {NATIVE_ARTHUR_MARK_DISPATCH_PROFILE} from './native-arthur-mark-dispatch-profile';
const yes=(x:unknown,n:string)=>{if(x!==true)throw new RangeError(`Unproved ${n}`);};
export function nativeArthurMarkTriggerRequestPrepared(layers:0|1,immuneTimerRaw:number,a:{validSourceGroupedMark16610AndOriginalConfig:true;actualFunction29ContextResolved:true}){
 yes(a.validSourceGroupedMark16610AndOriginalConfig,'source-grouped mark');yes(a.actualFunction29ContextResolved,'function29 context');
 if((layers!==0&&layers!==1)||!Number.isInteger(immuneTimerRaw)||immuneTimerRaw<0||immuneTimerRaw>2147483647)throw new RangeError('Prepared native layer/immunity state required');
 return {requestP5:layers>=1&&immuneTimerRaw===0,nextLayers:layers,forwardedLayerCount:0 as const,directDamage:false as const,autoTrigger:false as const};
}
/** Source16610 row108=false; contextD72=false. No initial update at any delta.
 * Caller's manager phase must separately admit a later ordinary action pass. */
export function nativeArthurMarkP5StartupPrepared(fullFrameDeltaMs:number,a:{actualSuccessfulP5CommonStart:true;originalMark16610Config:true;contextD720False:true;noReentrantStopOrOverride:true}){
 yes(a.actualSuccessfulP5CommonStart,'successful P5 common start');yes(a.originalMark16610Config,'mark16610 config');yes(a.contextD720False,'contextD72 false');yes(a.noReentrantStopOrOverride,'successful ordinary setup');
 if(!Number.isInteger(fullFrameDeltaMs)||fullFrameDeltaMs<0||fullFrameDeltaMs>2147483647)throw new RangeError('Nonnegative signed32 frame delta required');
 return {initialUpdate:false as const,initialDeltaMs:0 as const,ordinaryUpdateRequiresManagerPhaseAdmission:true as const,p5TargetCombines:P.p5TargetCombines,targetCombinesAreNotImmediateHP:true as const};
}
