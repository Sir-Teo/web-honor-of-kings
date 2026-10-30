import type {NativeArthurRawPosition as Point} from './native-arthur-s1-target-offset';
import {nativeArthurRealtimeTargetOffset} from './native-arthur-s1-target-offset';
import {nativeArthurPreOffsetProtection,nativeArthurProtectionStepClock,nativeArthurPostStepProtection,type NativeArthurMove12ProtectionState as NativeArthurUltimateMoveProtectionState,type NativeArthurMove12ProtectionAdmission} from './native-arthur-move12-protection';
import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
export {NATIVE_ARTHUR_ULTIMATE_MOVE_SOURCE} from './native-arthur-ultimate-move-profile';
export type {NativeArthurUltimateMoveProtectionState};
const check=(x:number)=>{if(!Number.isInteger(x)||x< -2147483648||x>2147483647)throw new RangeError('Native signed32 component required');return x;};
const point=(p:Readonly<Point>)=>{for(const k of['x','y','z']as const)check(p[k]);};
const sqrt=(n:bigint)=>{if(n<2n)return n;let a=n,b=(a+1n)/2n;while(b<a){a=b;b=(a+n/a)/2n;}return a;};
export interface NativeArthurUltimateMoveInitialTarget {
 sourceRaw:Point;requestedDestination94:Point;retainedDirection58:Point;initialDistance38:number;maxDistance194:16000;
}
/** Original3814998 pre-projection seam, not realtime target-offset. Source58 is
 * target-current with IgnoreY; scalar38 is XZlength-1000 capped at16000. Negative
 * signed length remains negative here; no realtime dot clamp is applied. */
export function nativeArthurUltimateMoveInitialTargetPrepared(input:{sourceRaw:Point;targetRaw:Point},g:{unchangedArthurU1Move9Type0Trajectory0Dest1:true;actualValidActor0Actor1CommonInitializedFrame:true;sourcePointAndEntityF4Enabled:true;noOptionalDistanceOrRecordPositionOverrides:true}) : NativeArthurUltimateMoveInitialTarget {
 for(const k of['unchangedArthurU1Move9Type0Trajectory0Dest1','actualValidActor0Actor1CommonInitializedFrame','sourcePointAndEntityF4Enabled','noOptionalDistanceOrRecordPositionOverrides']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(input.sourceRaw);point(input.targetRaw);
 const d={x:(input.targetRaw.x-input.sourceRaw.x)|0,y:0,z:(input.targetRaw.z-input.sourceRaw.z)|0};
 const sq=BigInt(d.x)*BigInt(d.x)+BigInt(d.z)*BigInt(d.z);
 if(sq>0x7fffffffffffffffn)throw new RangeError('Unproved native XZ squared length');
 const length=sqrt(sq);if(length>2147483647n||length===0n)throw new RangeError('Nonzero admitted initial direction required');
 const initialDistance38=Math.min(16000,Number(length)-1000);
 const scaled=[BigInt(d.x)*128n,0n,BigInt(d.z)*128n];const scaledSquare=scaled.reduce((n,v)=>n+v*v,0n);
 if(scaledSquare>0x7fffffffffffffffn)throw new RangeError('Unproved normalizer signed64 domain');
 const den=sqrt(scaledSquare);if(den>2147483647n)throw new RangeError('Unproved native normalizer sqrt domain');
 const normalized=scaled.map(v=>{const n=v*BigInt(initialDistance38);return Number(BigInt.asIntN(32,(n+(n<0n?-(den/2n):den/2n))/den));});
 return{sourceRaw:{...input.sourceRaw},requestedDestination94:{x:(input.sourceRaw.x+normalized[0])|0,y:input.sourceRaw.y,z:(input.sourceRaw.z+normalized[2])|0},retainedDirection58:d,initialDistance38,maxDistance194:16000};
}
/** Finalize only AFTER the real selected point/world providers accept the
 * initial destination unchanged. Changed projection/recovery is unsupported.
 * Resetzero is not substituted for Enter's calculated94. The successful Enter
 * branch later estimates time from38 and setsCC because literal templatee8=0. */
export function nativeArthurUltimateMoveAcceptedEnterStatePrepared(prepared:NativeArthurUltimateMoveInitialTarget,g:{actualInitialTargetHelperOutputUnmutated:true;actualInitialPointAndWorldAcceptedUnchanged:true;ordinaryC6C7FalseSameFrame0:true;allEnterActorCommandCallbacksNonMutating:true;freshResetAndLiteralSpeed25000Acceleration0CurveEmpty:true;literalEnterCCConditionE8Zero:true}){
 for(const k of['actualInitialTargetHelperOutputUnmutated','actualInitialPointAndWorldAcceptedUnchanged','ordinaryC6C7FalseSameFrame0','allEnterActorCommandCallbacksNonMutating','freshResetAndLiteralSpeed25000Acceleration0CurveEmpty','literalEnterCCConditionE8Zero']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(prepared.sourceRaw);point(prepared.requestedDestination94);point(prepared.retainedDirection58);check(prepared.initialDistance38);
 if(prepared.maxDistance194!==16000||prepared.initialDistance38< -1000||prepared.initialDistance38>16000||prepared.retainedDirection58.y!==0)throw new RangeError('Unchanged initial target state required');
 const time=Math.max(1,Math.trunc(Math.imul(prepared.initialDistance38,1000)/25000));
 const protection:NativeArthurUltimateMoveProtectionState={locked80:false,destination94:[prepared.requestedDestination94.x,prepared.requestedDestination94.y,prepared.requestedDestination94.z],direction58:[prepared.retainedDirection58.x,0,prepared.retainedDirection58.z],directionReadyCC:true,remainingTravelMs19c:time,maxMoveDistance194:16000};
 return{protection,initialTime1a0:time,initialDistance38:prepared.initialDistance38,completion1a4:false as const};
}

const stepI32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 value required');return n;};
const stepSqrt=(n:bigint)=>{if(n<2n)return n;let x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;};
/** Shared original3813ac0 arithmetic after its exact realtime/CC branch is resolved by the guarded caller. No clock capping, destination solving or physical mutation. */
function ultimateStepCore(input:{resolvedDirectionRaw:Point;deltaMs:number;resolvedArrivalClamp:boolean}){const {resolvedDirectionRaw:v,deltaMs}=input;for(const k of['x','y','z']as const)stepI32(v[k]);stepI32(deltaMs);if(deltaMs<0||deltaMs>200||v.y!==0||typeof input.resolvedArrivalClamp!=='boolean')throw new RangeError('Admitted flat direction and event delta0..200 required');const step=Math.trunc(Math.imul(deltaMs,25000)/1000),distanceSquared=BigInt(v.x)*BigInt(v.x)+BigInt(v.z)*BigInt(v.z);if(distanceSquared>(1n<<63n)-1n)throw new RangeError('XZ squaredlength overflow');if(input.resolvedArrivalClamp&&BigInt(step)*BigInt(step)>=distanceSquared)return{requestedDeltaRaw:{...v},completionSetterRequested:true,actorPositionCommitted:false as const};const scaled=[BigInt(v.x)*128n,BigInt(v.z)*128n],sum=scaled[0]*scaled[0]+scaled[1]*scaled[1];if(sum>(1n<<63n)-1n)throw new RangeError('Scaled squaredlength overflow');const norm=stepSqrt(sum);if(norm>2147483647n)throw new RangeError('Native sqrt outside admitted subset');const component=(c:bigint)=>{if(!norm)return 0;const product=c*BigInt(step),n=product+(product<0n?-(norm/2n):norm/2n);if(n<-(1n<<63n)||n>(1n<<63n)-1n)throw new RangeError('Normalize overflow');return Number(BigInt.asIntN(32,n/norm));};return{requestedDeltaRaw:{x:component(scaled[0]),y:0,z:component(scaled[1])},completionSetterRequested:false,actorPositionCommitted:false as const};}

import type {NativeRawInt3} from './native-navigation-wall-kernels';
import {NATIVE_ARTHUR_SEARCH_TRIG as trig} from './native-arthur-search-trig-profile';
export interface NativeArthurUltimateOptimizedSearchAdmission {
  selectedForceProjectionFailed: true;
  selectedFlushOptimization16a: true;
  radius1000NoFieldReferences: true;
  actualNavReceiverAndEntityMasksResolved: true;
  sameInitializedFrame0: true;
  currentFrozenTrigTables: true;
  allowedFramesEmptyResolved: true;
  noInterveningProviderMutation: true;
}
export interface NativeArthurUltimateOptimizedProbe {
  index:number;angleDegrees:number;radiusRaw:number;
  trial:NativeRawInt3;center:NativeRawInt3;
  includeMask:129;excludedFrameMask:0;secondaryMask:0;flags:0;
  excludedFrameKeys:readonly [];
}
export type NativeArthurUltimateOptimizedProviderResult={status:'resolved';positionRaw:NativeRawInt3;success:boolean}|{status:'unsupported';reason:string};
function tuplePoint(p:NativeRawInt3){for(const v of p)if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 point required');}
const s64=(n:bigint)=>BigInt.asIntN(64,n);
const searchI32=(n:bigint)=>Number(BigInt.asIntN(32,n));
function round(n:bigint,d:bigint){if(d===0n)return 0n;const half=d/2n;return s64(n+(((n<0n)!==(d<0n))?-half:half))/d;}
function root(n:bigint){if(n<0n||n>0x7fffffffffffffffn)throw new RangeError('Unproved signed64 length');let a=n,b=(n+1n)/2n;while(b<a){a=b;b=(b+n/b)/2n;}return a;}
function normalize(v:NativeRawInt3,length:number):NativeRawInt3 {
  const scaled=v.map(n=>BigInt(n)*128n),sum=scaled.reduce((n,v)=>n+v*v,0n);
  if(sum===0n)return [...v];
  const magnitude=root(sum);if(magnitude>2147483647n)throw new RangeError('Unproved positive signed32 sqrt');
  return scaled.map(n=>searchI32(round(s64(n*BigInt(length)),magnitude)))as unknown as NativeRawInt3;
}
function distanceXZ(a:NativeRawInt3,b:NativeRawInt3){const x=BigInt((a[0]-b[0])|0),z=BigInt((a[2]-b[2])|0);const d=x*x+z*z;if(d>0x7fffffffffffffffn)throw new RangeError('Unproved squared distance');return d;}
/** Complete ordered-search/controller seam. The supplied35b5654 provider must
 * resolve actual projection geometry. This function never substitutes point
 * acceptance, unchanged position, or an identity projection for that callback. */
export function nativeArthurUltimateOptimizedDestinationSearch(
  input:{current:NativeRawInt3;requested:NativeRawInt3},
  provider:(probe:NativeArthurUltimateOptimizedProbe)=>NativeArthurUltimateOptimizedProviderResult,
  admission:NativeArthurUltimateOptimizedSearchAdmission,
){
  for(const key of ['selectedForceProjectionFailed','selectedFlushOptimization16a','radius1000NoFieldReferences','actualNavReceiverAndEntityMasksResolved','sameInitializedFrame0','currentFrozenTrigTables','allowedFramesEmptyResolved','noInterveningProviderMutation']as const)
    if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
  tuplePoint(input.current);tuplePoint(input.requested);
  const delta:NativeRawInt3=[(input.requested[0]-input.current[0])|0,(input.requested[1]-input.current[1])|0,(input.requested[2]-input.current[2])|0];
  let best:NativeRawInt3=[...input.current],success=false;
  const probes:NativeArthurUltimateOptimizedProbe[]=[];
  for(let index=0;index<37;index++){
    if(index===9&&success)break;
    const pass=index+1,angleDegrees=Math.trunc(pass/2)*10*(index%2?-1:1);
    const angleNumerator=Math.imul(angleDegrees,31416);
    const tableIndex=Number(s64(BigInt(trig.multiplier)*BigInt(angleNumerator))/(1800000n*62832n))&4095;
    const sin=BigInt(trig.sine[tableIndex]),cos=BigInt(trig.cosine[tableIndex]);
    const rotated:NativeRawInt3=[searchI32(round(s64(cos*10000n*BigInt(delta[0])+sin*10000n*BigInt(delta[2])),100000000n)),0,searchI32(round(s64(cos*10000n*BigInt(delta[2])-sin*10000n*BigInt(delta[0])),100000000n))];
    const radiusRaw=index>=9&&index<=35?2000:1000;
    const offset=normalize(normalize(rotated,1000),radiusRaw);
    const trial:NativeRawInt3=[(input.requested[0]+offset[0])|0,input.requested[1],(input.requested[2]+offset[2])|0];
    const center:NativeRawInt3=[...(index>=9&&index<=35?input.requested:input.current)];
    const probe:NativeArthurUltimateOptimizedProbe={index,angleDegrees,radiusRaw,trial,center,includeMask:129,excludedFrameMask:0,secondaryMask:0,flags:0,excludedFrameKeys:[]};probes.push(probe);
    const result=provider(probe);
    if(result.status==='unsupported')return{status:'unsupported' as const,reason:result.reason,probes,geometryResolved:false as const};
    tuplePoint(result.positionRaw);
    if(index<9&&distanceXZ(result.positionRaw,input.current)<distanceXZ(input.requested,input.current))continue;
    if(!result.success)continue;
    success=true;
    const bestIsCurrent=best.every((n,i)=>n===input.current[i]);
    if(bestIsCurrent||distanceXZ(result.positionRaw,input.requested)<distanceXZ(best,input.requested))best=[...result.positionRaw];
  }
  return{status:'resolved' as const,success,positionRaw:success?best:[...input.current] as NativeRawInt3,probes,geometryResolved:true as const,groundHeightResolved:false as const,actorPositionCommitted:false as const};
}
/** Complete original25k displacement core, after the caller has resolved the
 * actual realtime predicate/CC and any locked travel-clock cap. */
export function nativeArthurUltimateMoveRequestedStep(input:{resolvedDirectionRaw:Point;deltaMs:number;resolvedArrivalClamp:boolean},g:{actualOriginalMove9ContextAndFields:true;actualResolvedRealtimeGateAndCC:true;actualCappedDeltaAndDirection:true;curveEmptyAndAccelerationZero:true;maxPursuitFalseAndCommonFlatFrame:true}){
 for(const k of['actualOriginalMove9ContextAndFields','actualResolvedRealtimeGateAndCC','actualCappedDeltaAndDirection','curveEmptyAndAccelerationZero','maxPursuitFalseAndCommonFlatFrame']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);return ultimateStepCore(input);
}
export function nativeArthurUltimateMoveRealtimeOffset(current:Point,target:Point,actualOriginalSetupAndNoInterveningOffsetMutation:true){if(actualOriginalSetupAndNoInterveningOffsetMutation!==true)throw new RangeError('Actual Move9 Context3c minus1000 required');return nativeArthurRealtimeTargetOffset(current,target,-1000,{ordinaryMoveType0RealtimeBranch:true,alreadyResolvedCurrentTargetAndContext3c:true,initializedCommonNativeFrame:true});}
export function nativeArthurUltimateMovePreOffsetProtection(state:NativeArthurUltimateMoveProtectionState,input:{currentPhysical:NativeRawInt3;candidateOffset:NativeRawInt3},admission:NativeArthurMove12ProtectionAdmission){if(state.maxMoveDistance194!==16000)throw new RangeError('Actual unchanged Move9 maxdistance16000 required');return nativeArthurPreOffsetProtection(state,{...input,speed28:25000,protectDistance10000:10000},admission);}
export function nativeArthurUltimateMoveProtectionStepClock(state:NativeArthurUltimateMoveProtectionState,eventDeltaMs:number,admission:NativeArthurMove12ProtectionAdmission){if(state.maxMoveDistance194!==16000)throw new RangeError('Actual unchanged Move9 maxdistance16000 required');return nativeArthurProtectionStepClock(state,{eventDeltaMs},admission);}
export function nativeArthurUltimateMovePostStepProtection(state:NativeArthurUltimateMoveProtectionState,input:{currentPhysicalAfterStep:NativeRawInt3;currentEventRelativeMs:number;actionRateNumerator:bigint;actionRateDenominator:bigint;validTargetHandle:true;moveOutcome1a6:false},admission:NativeArthurMove12ProtectionAdmission){if(state.maxMoveDistance194!==16000)throw new RangeError('Actual unchanged Move9 maxdistance16000 required');return nativeArthurPostStepProtection(state,{...input,speed28:25000,protectTimeMs66:66,eventDurationE4:200},admission);}
/** Actual NORMAL event update only. Root age150 equality does not enter. This
 * maps the unchanged authored window; duration rescaling requires another seam.
 * Timestamp delta is consumed before direction refresh, not reset from root0. */
export function nativeArthurUltimateMoveEventClock(actualRootMs:number,previousEventRelativeMs:number,g:{actualOriginalUnscaledMove9NormalUpdate:true;actualPreviousContextE0Resolved:true}){
 if(g.actualOriginalUnscaledMove9NormalUpdate!==true||g.actualPreviousContextE0Resolved!==true||check(actualRootMs)<=150||actualRootMs>350||check(previousEventRelativeMs)<0||previousEventRelativeMs>actualRootMs-150)throw new RangeError('Actual normal U1 Move9 window150..350 and previousE0 required');const currentEventRelativeMs=actualRootMs-150;return{currentEventRelativeMs,uncappedEventDeltaMs:currentEventRelativeMs-previousEventRelativeMs};
}
/** Literal checkType0 common getter/publication. No automatic AGE dirty-result
 * propagation, distance10 activation or Tick14 delivery is performed. */
export function nativeArthurUltimateMovePublicationPrepared(completion1a4:boolean,actualOriginalCheckType0GetterAndPublicationNonMutating:true){if(actualOriginalCheckType0GetterAndPublicationNonMutating!==true||typeof completion1a4!=='boolean')throw new RangeError('Actual stored Move9 completion and source publication required');return{value:completion1a4,valid:true as const,conditionalResultSchedulingRequired:true as const};}

function rateI32(x:number,name:string){if(!Number.isInteger(x)||x< -2147483648||x>2147483647)throw new RangeError(`${name}: signed32 required`);return x;}
function rate(x:NativeActionRate){if(x.numerator<=0n||x.denominator<=0n||x.numerator>0x7fffffffffffffffn||x.denominator>0x7fffffffffffffffn)throw new RangeError('Positive signed64 ordinary rate required');}
/** Exact16630 source row under the original ordinary producer; no alias to16600.
 * Inputs are resolved getter/stage returns, not raw baselines or CD ratios.
 * Slot override is the actual selected head120; no current source values implied. */
export function nativeArthurUltimateRootRatePrepared(input:{
 skillId:16630;ordinaryConfigAndZeroContextC8:true;noLaterRateMutation:true;
 slotDurationOverrideMs:number;effectiveProperty18:number;effectiveProperty27:number;
 decodedPropertyB4:number;configCoefficient14:number;configBase18:number;
 auxiliary150Return:number;minimumRate:NativeActionRate;
}):NativeActionRate{
 if(input.skillId!==16630||input.ordinaryConfigAndZeroContextC8!==true||input.noLaterRateMutation!==true)throw new RangeError('Prepared original16630 ordinary-config c8zero required');
  const override = rateI32(input.slotDurationOverrideMs, 'slot120');
  rate(input.minimumRate);
  let candidate: NativeActionRate;
  if (override !== 0) {
    candidate = { numerator: BigInt(2000), denominator: BigInt(override) };
  } else {
    const p18 = rateI32(input.effectiveProperty18, 'property18');
    const p27 = rateI32(input.effectiveProperty27, 'property27');
    const b4 = rateI32(input.decodedPropertyB4, 'propertyB4');
    const coefficient = rateI32(input.configCoefficient14, 'config14');
    const base = rateI32(input.configBase18, 'config18');
    const denom = ((Math.imul(coefficient, b4) + p27) + base) | 0;
    const normalized27 = denom === 0 ? 0 : Math.trunc(Math.imul(p27, 10000) / denom) | 0;
    
    const stats = (p18 + normalized27) | 0;
    const numerator = ((stats + rateI32(input.auxiliary150Return, 'auxiliary150')) + 10000) | 0;
    candidate = { numerator: BigInt(numerator), denominator: 10000n };
  }
  // Native numerator0 takes a separate absolute-evaluation/pause branch.
  rate(candidate);
  const left = BigInt.asIntN(64, candidate.numerator * input.minimumRate.denominator);
  const right = BigInt.asIntN(64, input.minimumRate.numerator * candidate.denominator);
  return left < right ? { ...input.minimumRate } : candidate;
}

/** Selected integer unit/update stage only. Initial update and frame scheduler
 * are caller-owned; per-update fractions are discarded by original code. */
export function nativeArthurUltimateRootClockStep(currentMs:number,deltaMs:number,installedRate:NativeActionRate){return nativeBasicActionClockStep(currentMs,deltaMs,installedRate);}
export function nativeArthurUltimateMoveZeroInitialDirectionPrepared(input:{sourceRaw:Point;targetRaw:Point},g:{unchangedU1Move9Type0Dest1IgnoreYAndNoOverrides:true;actualValidActorsCommonFrameAndEntityF4Enabled:true;actualFreshResetAndNonMutatingCompletionCallback:true}){
 for(const k of['unchangedU1Move9Type0Dest1IgnoreYAndNoOverrides','actualValidActorsCommonFrameAndEntityF4Enabled','actualFreshResetAndNonMutatingCompletionCallback']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);point(input.sourceRaw);point(input.targetRaw);if(input.sourceRaw.x!==input.targetRaw.x||input.sourceRaw.z!==input.targetRaw.z)return null;
 return{initializerReturned:false as const,completion1a4:true as const,skipFurtherEnter1a5:true as const,directionReadyCC:false as const,positionRequest:null,protectedStepRequired:false as const};
}
export function nativeArthurUltimateMoveAcceptedEnterFlagsPrepared(g:{actualWholeType0SetupLiteralIgnoreCollisionTrue:true;actualFreshResetAndNoInterveningFlagMutation:true;actualInitialPointAndWorldAcceptedUnchangedNoRecovery:true;allEnterActorCallbacksNonMutating:true}){
 for(const k of['actualWholeType0SetupLiteralIgnoreCollisionTrue','actualFreshResetAndNoInterveningFlagMutation','actualInitialPointAndWorldAcceptedUnchangedNoRecovery','allEnterActorCallbacksNonMutating']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);return{ignoreCollisionC5:true as const,special1ac:false as const};
}
