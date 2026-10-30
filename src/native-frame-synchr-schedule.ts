export {NATIVE_FRAME_SYNCHR_SCHEDULE_SOURCE} from './native-frame-synchr-schedule-profile';
const uint=(n:number)=>{if(!Number.isInteger(n)||n<0||n>4294967295)throw new RangeError('Native uint32 required');return n;};
function positive(n:number){if(uint(n)===0)throw new RangeError('Positive native scheduler divisor required');return n;}
const i64=(n:bigint)=>BigInt.asIntN(64,n);
function scaled(value:bigint,n:bigint,d:bigint){const product=i64(value*n);if(product<0n)throw new RangeError('Prepared nonnegative signed64 product required');return i64(product+d/2n)/d;}
export interface NativeFrameSynchrState{running:boolean;inputStepMs:number;stepMs:number;completedFrames:number;receivedFrames:number;logicalMs:number;batchLimit:number;batchDivisor:number;speedNumerator:bigint;speedDenominator:bigint;deferEnabled:boolean;pendingMicrophase:boolean;lastDeltaMs:number}
export interface NativeFrameSynchrEvent{kind:'counter'|'logic'|'micro';completed?:number;delta?:number}
/** +58 is set by this source configuration stage, not by rendering FPS. */
export function nativeFrameSynchrConfigurePrepared(arg1:number,arg2:number,actualOriginalConfigureStage:true){if(actualOriginalConfigureStage!==true)throw new RangeError('Actual FrameSynchr configure stage required');uint(arg1);uint(arg2);const inputStepMs=arg1||66;return{inputStepMs,stepMs:arg2||inputStepMs};}
/** Original35441c4 affects CD/C0 only. rawInput is deliberately not named FPS;
 * its producer/unit and runtime changes remain separate from +58. */
export function nativeFrameSynchrMicroControlsPrepared(stepMs:number,rawInput:number,sourceGlobalEnabled:boolean,actualOriginalControlInputs:true){if(actualOriginalControlInputs!==true||typeof sourceGlobalEnabled!=='boolean')throw new RangeError('Original micro-control inputs required');positive(stepMs);positive(rawInput);const twice=(stepMs*2)>>>0,deferEnabled=sourceGlobalEnabled&&twice>=(Math.imul(rawInput,3)>>>0);return{stepMs,deferEnabled,batchDivisor:deferEnabled?Math.min(4,Math.floor(twice/rawInput)):1};}
/** Actual incoming d74 selects where the shared ActionManager runs. These are
 * only the named actor/action/battle consumers, not a complete phase inventory.
 * ActorManager virtual90 reaches physical movement/mark clocks, not just views. */
export function nativeFrameSynchrConsumerOrderPrepared(contextD74:boolean,actualOriginalRootAndContextGetter:true){if(actualOriginalRootAndContextGetter!==true||typeof contextD74!=='boolean')throw new RangeError('Actual root/contextd74 required');return{logic:contextD74?['battle']as const:['actions','battle']as const,micro:contextD74?['actors','actions']as const:['actors']as const,renderInterpolationBound:false as const};}
/** Prepared original scheduling boundary3543dd0/3544014. wallElapsedMs is the
 * actual timestamp minus Frame98 origin, not a render delta or browser clock.
 * The source command queue, downstream callbacks and loop-time mutations are
 * admitted unchanged. Bounded arithmetic excludes target-counter wrap paths. */
export function nativeFrameSynchrSchedulePrepared(previous:NativeFrameSynchrState,input:{route:'wall-paced'|'drain-received';wallElapsedMs:bigint;adjustCatchup:boolean;forceImmediateMicrophase:boolean;battle391:boolean},g:{actualOriginalFrameAndRouteResolved:true;actualTimestampOriginAndRateResolved:true;noCallbackMutationExceptCounterAndPhaseFlags:true;originalObservedSentinelAndCatchupConstants:true}){
 for(const k of['actualOriginalFrameAndRouteResolved','actualTimestampOriginAndRateResolved','noCallbackMutationExceptCounterAndPhaseFlags','originalObservedSentinelAndCatchupConstants']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 for(const n of[previous.inputStepMs,previous.stepMs,previous.batchLimit,previous.batchDivisor])positive(n);for(const n of[previous.completedFrames,previous.receivedFrames,previous.logicalMs,previous.lastDeltaMs])uint(n);
 if([previous.running,previous.deferEnabled,previous.pendingMicrophase,input.adjustCatchup,input.forceImmediateMicrophase,input.battle391].some(x=>typeof x!=='boolean')||!['wall-paced','drain-received'].includes(input.route)||input.wallElapsedMs<0n||input.wallElapsedMs>0x7fffffffffffffffn||previous.speedNumerator<=0n||previous.speedDenominator<=0n||previous.speedNumerator>0x7fffffffffffffffn||previous.speedDenominator>0x7fffffffffffffffn||previous.batchLimit>10000)throw new RangeError('Prepared positive/bounded FrameSynchr state required');
 const s={...previous},events:NativeFrameSynchrEvent[]=[],oldPending=s.pendingMicrophase;
 if(s.pendingMicrophase){events.push({kind:'micro',delta:s.lastDeltaMs});s.pendingMicrophase=false;}
 if(!s.running)return{state:s,events,returnBit:input.route==='wall-paced'&&oldPending,renderInterpolationBound:false as const};
 const sentinel=s.receivedFrames===2147483647;
 let target=Math.floor((Math.imul(s.inputStepMs,s.receivedFrames)>>>0)/s.stepMs);
 if(input.route==='wall-paced'&&sentinel){if(s.completedFrames===4294967295)throw new RangeError('Counter-wrap path outside prepared subset');target=s.completedFrames+1;}
 if(input.route==='wall-paced'&&target<s.completedFrames)throw new RangeError('Wrapped backlog outside prepared subset');
 let budget=1;
 if(input.route==='wall-paced'){
  const backlog=target-s.completedFrames;
  budget=backlog>=s.batchDivisor?Math.min(Math.floor(backlog/s.batchDivisor),s.batchLimit):1;
  if(input.adjustCatchup&&!input.battle391&&backlog<=300){if(backlog>15)budget=4;else if(backlog>8)budget=2;}
  budget=Math.max(1,Math.min(s.batchLimit,Number(scaled(BigInt(budget),s.speedNumerator,s.speedDenominator))));
 }else budget=sentinel?1:Math.max(0,target-s.completedFrames);
 if(budget>10000)throw new RangeError('Bounded drain fixture contract exceeded');
 const elapsed=scaled(input.wallElapsedMs,s.speedNumerator,s.speedDenominator);let ran=0;
 for(let pass=0;pass<budget;pass++){
  const elapsedCompleted=BigInt((Math.imul(s.stepMs,s.completedFrames)>>>0)),lag=elapsed-elapsedCompleted;
  if(input.route==='wall-paced'&&lag<BigInt(s.stepMs))break;if(s.completedFrames>=target)break;
  s.completedFrames=(s.completedFrames+1)>>>0;s.logicalMs=(s.logicalMs+s.stepMs)>>>0;events.push({kind:'counter',completed:s.completedFrames},{kind:'logic',delta:s.stepMs});ran++;
  if(input.route==='wall-paced')s.lastDeltaMs=s.stepMs;
  if(input.route==='drain-received'){events.push({kind:'micro',delta:s.stepMs});continue;}
  const defer=!input.forceImmediateMicrophase&&s.deferEnabled&&pass===budget-1&&lag*3n<BigInt(s.stepMs)*5n;s.pendingMicrophase=true;
  if(!defer){events.push({kind:'micro',delta:s.stepMs});s.pendingMicrophase=false;}
 }
 return{state:s,events,returnBit:ran>0||(input.route==='wall-paced'&&oldPending),renderInterpolationBound:false as const};
}
