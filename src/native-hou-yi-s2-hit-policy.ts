/** Corrected ordinary Afterglow hit cadence. Historical baseprofile's
 * triggerIntervalMs300 label confused per-target spacing with query cadence. */
export const NATIVE_HOU_YI_S2_HIT_POLICY_PROOF={url:'/reference/native-combat/hou-yi-s2-hit-policy.json',sha256:'1e21c654f0980152110f46e5e02e63fdbc5b26836a0e64fe05e9183758baa675'} as const;
export const NATIVE_HOU_YI_S2_HIT_POLICY={queryIntervalMs:66,perTargetIntervalMs:300,perTargetAcceptedLimit:1,candidateBudget:32,childWindowStartMs:500,childWindowEndMs:700,endInclusive:true,forceQueryOnLeave:false,firstEligibleQueryImmediate:true,firstOvershootAddedToAccumulator:false,catchUpLoop:false,historyPerTrack:true,correctsHistoricalBaseField:'configuredHitPolicy.triggerIntervalMs=300'} as const;
export interface NativeHouYiS2HitClock {first:boolean;previousRelativeMs:number;accumulatorMs:number;previousChildMs:number;ended:boolean}
export function createNativeHouYiS2HitClock():NativeHouYiS2HitClock{return{first:true,previousRelativeMs:0,accumulatorMs:0,previousChildMs:0,ended:false};}
/** Child AGE action time is already resolved by caller (not root/button time).
 * Use separate clock/history objects for outertrack4 and innertrack10.
 * This schedules workers only; no successful hit or combine is inferred. */
export function advanceNativeHouYiS2HitClock(previous:NativeHouYiS2HitClock,childActionMs:number,eligible:boolean){
 if(!Number.isInteger(childActionMs)||childActionMs<0||childActionMs>1000||childActionMs<previous.previousChildMs||typeof eligible!=='boolean')throw new RangeError('Monotonic admitted child action milliseconds0..1000 required');
 if(typeof previous.first!=='boolean'||typeof previous.ended!=='boolean'||!Number.isInteger(previous.previousRelativeMs)||previous.previousRelativeMs<0||previous.previousRelativeMs>200||!Number.isInteger(previous.accumulatorMs)||previous.accumulatorMs<0||previous.accumulatorMs>200)throw new RangeError('Admitted source hit clock required');
 const state={...previous,previousChildMs:childActionMs};
 if(previous.ended||childActionMs>700){state.ended=true;return{state,workerInvoked:false,acceptedFlagReset:false,relativeEventMs:null,windowActive:false};}
 if(childActionMs<500)return{state,workerInvoked:false,acceptedFlagReset:false,relativeEventMs:null,windowActive:false};
 const relative=childActionMs-500;
 if(!eligible)return{state,workerInvoked:false,acceptedFlagReset:false,relativeEventMs:relative,windowActive:true};
 let accumulator=state.accumulatorMs,invoke=state.first;
 if(!state.first){accumulator=(accumulator+relative-state.previousRelativeMs)|0;invoke=accumulator>=66;if(invoke)accumulator=(accumulator-66)|0;}
 state.first=false;state.previousRelativeMs=relative;state.accumulatorMs=accumulator;
 return{state,workerInvoked:invoke,acceptedFlagReset:true,relativeEventMs:relative,windowActive:true};
}
export interface NativeHouYiS2AcceptedHistory {lastAcceptedRelativeMs:number;acceptedCount:number}
/** Two original rejection stages only. Caller records history AFTER successful
 * native-style combine dispatch, never merely a query, overlap or HP change. */
export function nativeHouYiS2TargetHistoryRejects(history:NativeHouYiS2AcceptedHistory|null,relativeEventMs:number){
 if(!Number.isInteger(relativeEventMs)||relativeEventMs<0||relativeEventMs>200)throw new RangeError('Active event-relative clock0..200 required');
 if(history===null)return false;
 if(!Number.isInteger(history.lastAcceptedRelativeMs)||history.lastAcceptedRelativeMs<0||history.lastAcceptedRelativeMs>relativeEventMs||!Number.isInteger(history.acceptedCount)||history.acceptedCount<0||history.acceptedCount>2147483647)throw new RangeError('Admitted per-track target history required');
 return ((relativeEventMs-history.lastAcceptedRelativeMs)|0)<=300||history.acceptedCount>=1;
}
