import {nativeFrameSynchrSchedulePrepared,type NativeFrameSynchrState,type NativeFrameSynchrEvent} from './native-frame-synchr-schedule';
import {nativeFrameSynchrOuterRoutePrepared,nativeFrameSynchrUnitRateRunPrepared} from './native-frame-synchr-outer';

/** Selected captured SoloPVP16 worker profile, not a universal mode clock.
 * Active bi: step/input66, rate1/1, receivedINTMAX, limit100/divisor4/CDtrue.
 * Paused bk/bl: installed worker2/root315zero, root321/322zero => wall route,
 * no catchup adjustment and no forced immediate actor phase. */
export const BROWSER_NATIVE_FRAME_PROFILE={stepMs:66,inputStepMs:66,outerState:2,root315:0,contextD74:false,
 forceImmediateMicrophase:false,batchLimit:100,batchDivisor:4,deferEnabled:true}as const;
const admission={actualOriginalFrameAndRouteResolved:true,actualTimestampOriginAndRateResolved:true,
 noCallbackMutationExceptCounterAndPhaseFlags:true,originalObservedSentinelAndCatchupConstants:true}as const;

/** Browser performance timestamps are floored to integer milliseconds and
 * replace the native timestamp service. Source run transitions rebase the wall
 * origin; ordinary stalls retain lag and the sentinel permits one logical step
 * per outer call. The result deliberately has no invented interpolation alpha. */
export class BrowserNativeFrameClock{
 private frame:NativeFrameSynchrState={running:false,inputStepMs:66,stepMs:66,completedFrames:0,receivedFrames:2147483647,
  logicalMs:0,batchLimit:100,batchDivisor:4,speedNumerator:1n,speedDenominator:1n,deferEnabled:true,
  pendingMicrophase:false,lastDeltaMs:66};
 private originMs=0n;private previousTimestampMs=-1;
 advance(timestampMs:number,running:boolean){
  if(!Number.isFinite(timestampMs)||timestampMs<0||timestampMs>Number.MAX_SAFE_INTEGER||typeof running!=='boolean')throw new RangeError('Monotonic browser timestamp and explicit run state required');
  const stamp=Math.floor(timestampMs);if(stamp<this.previousTimestampMs)throw new RangeError('Browser timestamp moved backwards');
  this.previousTimestampMs=stamp;
  const transition=nativeFrameSynchrUnitRateRunPrepared({...this.frame,originMs:this.originMs},running,BigInt(stamp),true);
  this.frame={...this.frame,running:transition.state.running,pendingMicrophase:transition.state.pendingMicrophase};this.originMs=transition.state.originMs;
  const events:NativeFrameSynchrEvent[]=transition.events.flatMap(event=>event.kind==='micro'?[{kind:'micro' as const,delta:event.delta}]:[]);
  const selected=nativeFrameSynchrOuterRoutePrepared(BROWSER_NATIVE_FRAME_PROFILE.outerState,BROWSER_NATIVE_FRAME_PROFILE.root315,true);
  const scheduled=nativeFrameSynchrSchedulePrepared(this.frame,{route:selected.route,wallElapsedMs:BigInt(stamp)-this.originMs,
   adjustCatchup:selected.adjustCatchup,forceImmediateMicrophase:BROWSER_NATIVE_FRAME_PROFILE.forceImmediateMicrophase,battle391:false},admission);
  this.frame=scheduled.state;events.push(...scheduled.events);
  return{events,rebased:transition.rebased,renderInterpolationBound:false as const};
 }
 inspect(){return{...this.frame,originMs:this.originMs,previousTimestampMs:this.previousTimestampMs};}
}
