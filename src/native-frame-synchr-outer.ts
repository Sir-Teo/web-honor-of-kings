export {NATIVE_FRAME_SYNCHR_OUTER_SOURCE} from './native-frame-synchr-outer-profile';
const uint=(n:number)=>{if(!Number.isInteger(n)||n<0||n>4294967295)throw new RangeError('Native uint32 required');return n;};
/** Actual published state0 main producer and state2 worker producer both pass
 * route=true. root315 selects a different implementation when nonzero. This
 * does not manufacture a current runtime publication from an arbitrary mode. */
export function nativeFrameSynchrOuterRoutePrepared(outerState:number,root315:number,actualInstalledProducerAndPublication:true){
 if(actualInstalledProducerAndPublication!==true||root315!==0||![0,2].includes(outerState))throw new RangeError('Installed state0/state2 producer with root315=0 required');
 return{route:'wall-paced' as const,adjustCatchup:outerState===0,forceImmediateStillRequiresRootFlags:true as const,renderInterpolationBound:false as const};
}
export interface NativeFrameObservedSample{monotonicBeforeNs:number;monotonicAfterNs:number;running48:boolean;pending4a:boolean;lastDelta4c:number;input54:number;step58:number;completed5c:number;received60:number;speed70_78:readonly number[];logical80:number}
/** Bracket sequential, non-atomic field reads. These are observation windows,
 * never per-tick timestamps or a native outer-call frequency measurement. */
export function nativeFrameSynchrObservationPrepared(samples:readonly NativeFrameObservedSample[],generationMapsAndSourceGuardsAccepted:true){
 if(generationMapsAndSourceGuardsAccepted!==true||samples.length<2)throw new RangeError('Two guarded sequential observations required');
 const first=samples[0]!,last=samples[samples.length-1]!;
 for(let i=0;i<samples.length;i++){
  const s=samples[i]!;for(const n of[s.monotonicBeforeNs,s.monotonicAfterNs])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Safe monotonic nanosecond stamp required');
  if(s.monotonicAfterNs<s.monotonicBeforeNs||(i>0&&s.monotonicBeforeNs<samples[i-1]!.monotonicAfterNs))throw new RangeError('Non-overlapping sequential read windows required');
  for(const n of[s.lastDelta4c,s.input54,s.step58,s.completed5c,s.received60,s.logical80])uint(n);
  if(s.step58===0||s.speed70_78.length!==2||s.speed70_78.some(n=>!Number.isSafeInteger(n)||n<=0))throw new RangeError('Positive observed configuration required');
  if(s.completed5c<first.completed5c||s.logical80<first.logical80)throw new RangeError('Counter-wrap observation outside prepared subset');
 }
 const unchanged=samples.every(s=>s.input54===first.input54&&s.step58===first.step58&&s.received60===first.received60&&s.speed70_78.every((n,i)=>n===first.speed70_78[i]));
 const completedDelta=last.completed5c-first.completed5c,logicalDeltaMs=last.logical80-first.logical80;
 return{allRunning:samples.every(s=>s.running48),allStopped:samples.every(s=>!s.running48),completedDelta,logicalDeltaMs,configurationUnchanged:unchanged,logicalCountConsistent:unchanged&&samples.every(s=>s.logical80-first.logical80===(s.completed5c-first.completed5c)*first.step58),observationPointSpanNs:{minimum:last.monotonicBeforeNs-first.monotonicAfterNs,maximum:last.monotonicAfterNs-first.monotonicBeforeNs},counterChangeWindows:samples.flatMap((s,i)=>i>0&&s.completed5c!==samples[i-1]!.completed5c?[{afterNs:samples[i-1]!.monotonicBeforeNs,throughNs:s.monotonicAfterNs,completedDelta:s.completed5c-samples[i-1]!.completed5c}]:[]),exactTickInstantsEstablished:false as const,renderInterpolationBound:false as const};
}
export interface NativeFrameRunState{running:boolean;pendingMicrophase:boolean;lastDeltaMs:number;logicalMs:number;originMs:bigint;speedNumerator:bigint;speedDenominator:bigint}
/** Source354374c+3544280, admitted unit rate only. Flush occurs before the run
 * store; rebase after. A same-value call does neither, even with pending work.
 * Downstream micro callback is admitted not to mutate these prepared fields. */
export function nativeFrameSynchrUnitRateRunPrepared(previous:NativeFrameRunState,requested:boolean,actualNativeTimestampMs:bigint,actualRunSetterAndUnchangedCallback:true){
 if(actualRunSetterAndUnchangedCallback!==true||previous.speedNumerator!==1n||previous.speedDenominator!==1n||typeof requested!=='boolean'||typeof previous.running!=='boolean'||typeof previous.pendingMicrophase!=='boolean')throw new RangeError('Actual unit-rate Run setter required');
 uint(previous.lastDeltaMs);uint(previous.logicalMs);if(actualNativeTimestampMs<0n||actualNativeTimestampMs>0x7fffffffffffffffn||previous.originMs< -0x8000000000000000n||previous.originMs>0x7fffffffffffffffn)throw new RangeError('Signed64 native time required');
 const state={...previous},events:({kind:'micro';runningAtCall:boolean;delta:number}|{kind:'timestamp';runningAtCall:boolean})[]=[];
 if(state.running===requested)return{state,events,rebased:false};
 if(state.pendingMicrophase){events.push({kind:'micro',runningAtCall:state.running,delta:state.lastDeltaMs});state.pendingMicrophase=false;}
 state.running=requested;events.push({kind:'timestamp',runningAtCall:state.running});state.originMs=actualNativeTimestampMs-BigInt(state.logicalMs);
 return{state,events,rebased:true};
}
