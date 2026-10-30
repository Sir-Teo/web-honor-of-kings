import {nativeArthurRealtimeTargetOffset,type NativeArthurRawPosition} from './native-arthur-s1-target-offset';
import {nativeArthurDashRequestedStep} from './native-arthur-s1-dash-step';
import {nativeArthurLockedRequestedStep} from './native-arthur-move12-locked-step';
import {nativeArthurMove12PoststepGatePrepared} from './native-arthur-move12-poststep-gate';
import {advanceNativeArthurDashCompletion,createNativeArthurDashCompletion} from './native-arthur-s1-dash-profile';
import {nativeArthurPreOffsetProtection,nativeArthurProtectionStepClock,nativeArthurPostStepProtection,type NativeArthurMove12ProtectionState} from './native-arthur-move12-protection';
import type {NativeActionRate} from './native-basic-attack-action-speed';
import type{nativeArthurMove12ZeroEnterLifecyclePrepared}from'./native-arthur-move12-zero-leave';

type Point=NativeArthurRawPosition;
export type BrowserArthurMove12Resolution={status:'resolved';positionRaw:Point}|{status:'unsupported';reason:string};
export interface BrowserArthurMove12Frame{
 currentPositionRaw:Point;targetPositionRaw:Point|null;
 /** Actual successful fresh Enter state, including initial target/cap and
  * destination projection. Constructor zero/default is not an Enter result. */
 resolveEnter?(current:Readonly<Point>,target:Readonly<Point>):
  |{status:'resolved';protection:NativeArthurMove12ProtectionState;ignoreCollisionC5:boolean;special1ac:boolean}
  |{status:'zero-enter-completed';lifecycle:ReturnType<typeof nativeArthurMove12ZeroEnterLifecyclePrepared>}
  |{status:'unsupported';reason:string};
 resolveDestination(requested:Readonly<Point>,current:Readonly<Point>,previousC5:boolean,context:{previousDestination94:Point;special1ac:boolean;failedWorldProjection1ad:boolean}):
  |{status:'resolved';positionRaw:Point;ignoreCollisionC5:boolean;special1ac:boolean;failedWorldProjection1ad?:boolean}
  |{status:'unsupported';reason:string};
 resolveStep(input:{current:Readonly<Point>;candidate:Readonly<Point>;requestedDelta:Readonly<Point>;navigationRequested:boolean;ignoreCollisionC5:boolean}):BrowserArthurMove12Resolution;
 resolveLeave(current:Readonly<Point>,lastResolvedDestination:Readonly<Point>):BrowserArthurMove12Resolution;
}
export interface BrowserArthurMove12State{
 rootMs:number;entered:boolean;previousUpdateMs:number;
 completion:ReturnType<typeof createNativeArthurDashCompletion>;
 destination:Point|null;ignoreCollisionC5:boolean;special1ac:boolean;failedWorldProjection1ad:boolean;zeroEnterCompleted:boolean;
 protection:NativeArthurMove12ProtectionState|null;
}
export interface BrowserArthurMove12Result{
 status:'waiting'|'updated'|'completed'|'left'|'unsupported';completionResult:boolean;
 positionRequest:Point|null;requestedDelta:Point|null;eventDeltaMs:number;effectiveDeltaMs:number;reason?:string;
}
const offsetGuard={ordinaryMoveType0RealtimeBranch:true,alreadyResolvedCurrentTargetAndContext3c:true,initializedCommonNativeFrame:true} as const;
const stepGuard={ordinaryRealtimeMoveType0:true,actualResolvedFlatCommonFrameDirection:true,unchangedSpeed30000CurveEmptyAndContext198Zero:true,maxPursuitDisabledAndNoOverrides:true,actualNativeEventClockAndLiveReceiver:true,noInterveningCompletionCallbackMutation:true} as const;
const lockedGuard={actualLocked80AndOriginal38108e8False:true,actualRetainedDirection58AndTravelCappedDelta:true,unchangedSpeed30000CurveEmptyAndContext198Zero:true,maxPursuitDisabledNoOverridesAndCommonFlatFrame:true}as const;
const protectionGuard={actualEnteredStateResolved:true,selectedNormalMove0:true,noMoveForwardWhenRot:true,zeroAcceleration:true,sameInitializedFrame:true,templateReferencesResolved:true,noInterveningStateMutation:true}as const;
const gateGuard={actualCurrentContextBytesAndRequestedDeltaResolved:true,originalGateAndNoInterveningMutation:true} as const;
const completionGuard={originalUnscaledTrack12StartedAndEnabled:true,actualLiveActorAndControllerGenerationsValid:true,sourceErrorFlag1a5Clear:true,ordinaryCommonLeaveCleanupAdmitted:true,noCallbackMutationOrExternalStop:true} as const;
const copy=(p:Readonly<Point>):Point=>({x:p.x,y:p.y,z:p.z});
const arr=(p:Readonly<Point>):[number,number,number]=>[p.x,p.y,p.z];
const obj=(p:readonly number[]):Point=>({x:p[0],y:p[1],z:p[2]});
const clone=(s:NativeArthurMove12ProtectionState):NativeArthurMove12ProtectionState=>({...s,destination94:[...s.destination94],direction58:[...s.direction58]});
function point(p:Readonly<Point>){for(const n of Object.values(p))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 movement point required');}

/** Selected A4 Move12 composition with explicit source Enter, direction-lock
 * and remaining-travel clock. Providers own projection/ground/storage/Leave.
 * Unsupported providers commit no browser driver state or position. Source
 * completion skips later normal updates; strict crossing200 delivers Leave. */
export class BrowserArthurMove12{
 private state:BrowserArthurMove12State={rootMs:0,entered:false,previousUpdateMs:0,completion:createNativeArthurDashCompletion(),destination:null,ignoreCollisionC5:true,special1ac:false,failedWorldProjection1ad:false,zeroEnterCompleted:false,protection:null};
 private busy=false;private readonly rate:NativeActionRate;
 constructor(rate:NativeActionRate={numerator:1n,denominator:1n}){
  if(typeof rate.numerator!=='bigint'||typeof rate.denominator!=='bigint'||rate.numerator<=0n||rate.denominator<=0n)throw new RangeError('Actual positive source Action rate required');this.rate={...rate};
 }
 advance(rootMs:number,frame:BrowserArthurMove12Frame):BrowserArthurMove12Result{
  if(this.busy)throw new Error('Reentrant Move12 provider is outside this composition');
  if(!Number.isInteger(rootMs)||rootMs<this.state.rootMs||rootMs>1200)throw new RangeError('Monotonic clamped root0..1200 required');
  point(frame.currentPositionRaw);if(frame.targetPositionRaw)point(frame.targetPositionRaw);
  const out=(status:BrowserArthurMove12Result['status'],extra:Partial<BrowserArthurMove12Result>={}):BrowserArthurMove12Result=>({status,completionResult:this.state.completion.completed,positionRequest:null,requestedDelta:null,eventDeltaMs:0,effectiveDeltaMs:0,...extra});
  if(this.state.completion.eventEnded){this.state.rootMs=rootMs;return out('left');}
  if(!this.state.entered&&rootMs===0)return out('waiting');
  if(!this.state.entered&&rootMs>200)return out('unsupported',{reason:'fresh-Move12-window-skipped'});
  this.busy=true;
  try{
   if(rootMs>200){
    if(this.state.zeroEnterCompleted){this.state={...this.state,rootMs,completion:{...this.state.completion,lastActionMs:rootMs,eventEnded:true}};return out('left');}
    if(!this.state.destination)return out('unsupported',{reason:'missing-resolved-leave-destination'});
    const leave=frame.resolveLeave(copy(frame.currentPositionRaw),copy(this.state.destination));
    if(leave.status==='unsupported')return out('unsupported',{reason:leave.reason});point(leave.positionRaw);
    const done=advanceNativeArthurDashCompletion(this.state.completion,rootMs,false,completionGuard);
    this.state={...this.state,rootMs,completion:done.state};return out('left',{positionRequest:copy(leave.positionRaw),completionResult:done.publishedResult});
   }
   if(this.state.completion.completed){this.state.rootMs=rootMs;return out('completed');}
   if(!frame.targetPositionRaw)return out('unsupported',{reason:'invalid-target-Move11-fallback-unresolved'});
   const current=copy(frame.currentPositionRaw);let c5=this.state.ignoreCollisionC5,special=this.state.special1ac,failed=this.state.failedWorldProjection1ad;
   let protection=this.state.protection?clone(this.state.protection):null;
   if(!protection){
    const entered=frame.resolveEnter?.(copy(current),copy(frame.targetPositionRaw));
    if(!entered)return out('unsupported',{reason:'fresh-Enter-state-unresolved'});
    if(entered.status==='unsupported')return out('unsupported',{reason:entered.reason});
    if(entered.status==='zero-enter-completed'){
     if(entered.lifecycle.completionValue!==true||entered.lifecycle.resultValid!==true||entered.lifecycle.protectedStepRequired!==false)throw new RangeError('Actual zero Enter lifecycle required');
     this.state={...this.state,rootMs,entered:true,zeroEnterCompleted:true,completion:{lastActionMs:rootMs,completed:true,eventEnded:false}};
     return out('completed',{completionResult:true});
    }
    protection=clone(entered.protection);c5=entered.ignoreCollisionC5;special=entered.special1ac;
    if(protection.locked80!==false||protection.directionReadyCC!==true)return out('unsupported',{reason:'fresh-Enter-state-outside-selected-CC-path'});
   }
   if(!protection.locked80){
    const requested=nativeArthurRealtimeTargetOffset(current,frame.targetPositionRaw,-1500,offsetGuard).requestedBeforeProjection;
    const pre=nativeArthurPreOffsetProtection(protection,{currentPhysical:arr(current),candidateOffset:arr(requested),speed28:30000,protectDistance10000:10000},protectionGuard);protection=pre.state;
    if(pre.runDestinationResolution){
     const destination=frame.resolveDestination(obj(pre.candidateForProjection),copy(current),c5,{previousDestination94:obj(protection.destination94),special1ac:special,failedWorldProjection1ad:failed});
     if(destination.status==='unsupported')return out('unsupported',{reason:destination.reason});point(destination.positionRaw);
     protection.destination94=[destination.positionRaw.x,0,destination.positionRaw.z];c5=destination.ignoreCollisionC5;special=destination.special1ac;failed=destination.failedWorldProjection1ad??failed;
    }
   }
   // Selected unlocked realtime/no-forward-rotation path refreshes58/CC and
   // returns before the NON-realtime19c recomputation. Locked+CC retains58.
   if(!protection.locked80){protection.direction58=[(protection.destination94[0]-current.x)|0,0,(protection.destination94[2]-current.z)|0];protection.directionReadyCC=true;}
   if(!protection.directionReadyCC)return out('unsupported',{reason:'locked-direction-CC-unresolved'});
   if(protection.direction58[1]!==0)return out('unsupported',{reason:'retained-nonflat-locked-direction-unresolved'});
   const deltaMs=rootMs-this.state.previousUpdateMs;
   const clock=nativeArthurProtectionStepClock(protection,{eventDeltaMs:deltaMs},protectionGuard);protection=clock.state;
   const step=clock.realtimeArrivalClampAllowed?nativeArthurDashRequestedStep({resolvedDirectionRaw:obj(protection.direction58),deltaMs:clock.effectiveDeltaMs,resolvedArrivalClamp:true},stepGuard):
    nativeArthurLockedRequestedStep({retainedDirection58:obj(protection.direction58),effectiveDeltaMs:clock.effectiveDeltaMs},lockedGuard);
   const gate=nativeArthurMove12PoststepGatePrepared({ignoreCollisionC5:c5,special1ac:special,requestedDeltaRaw:step.requestedDeltaRaw},gateGuard);
   if(gate.status==='unsupported')return out('unsupported',{reason:gate.reason});
   const candidate={x:(current.x+step.requestedDeltaRaw.x)|0,y:current.y,z:(current.z+step.requestedDeltaRaw.z)|0};
   const physical=frame.resolveStep({current:copy(current),candidate,requestedDelta:copy(step.requestedDeltaRaw),navigationRequested:gate.navigationRequested,ignoreCollisionC5:gate.ignoreCollisionAfter});
   if(physical.status==='unsupported')return out('unsupported',{reason:physical.reason});point(physical.positionRaw);
   const post=nativeArthurPostStepProtection(protection,{currentPhysicalAfterStep:arr(physical.positionRaw),speed28:30000,protectTimeMs66:66,eventDurationE4:200,currentEventRelativeMs:rootMs,actionRateNumerator:this.rate.numerator,actionRateDenominator:this.rate.denominator,validTargetHandle:true,moveOutcome1a6:false},protectionGuard);
   const completion=advanceNativeArthurDashCompletion(this.state.completion,rootMs,step.completionSetterRequested||post.completionRequested19c,completionGuard);
   this.state={rootMs,entered:true,previousUpdateMs:rootMs,completion:completion.state,destination:obj(post.state.destination94),ignoreCollisionC5:gate.ignoreCollisionAfter,special1ac:special,failedWorldProjection1ad:failed,zeroEnterCompleted:false,protection:post.state};
   return out('updated',{positionRequest:copy(physical.positionRaw),requestedDelta:copy(step.requestedDeltaRaw),eventDeltaMs:deltaMs,effectiveDeltaMs:clock.effectiveDeltaMs,completionResult:completion.publishedResult});
  }finally{this.busy=false;}
 }
 inspect():BrowserArthurMove12State{return{...this.state,completion:{...this.state.completion},destination:this.state.destination?copy(this.state.destination):null,protection:this.state.protection?clone(this.state.protection):null};}
}
