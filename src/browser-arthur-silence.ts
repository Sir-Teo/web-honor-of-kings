import {nativeArthurSilenceReadmissionPrepared,nativeArthurSilenceStartupPrepared,nativeArthurSilenceCategoryPrepared,
 createNativeArthurSilenceDuration,nativeArthurSilenceDurationPrepared,nativeArthurSilenceLeavePrepared,
 type NativeArthurSilenceDurationState} from './native-arthur-silence';
import type {NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';

interface SilenceIdentity {actionId:number;sourceId:number;targetId:number;combineId:166190}
export type BrowserArthurSilenceEvent=SilenceIdentity&(
 |{kind:'silence-enter'|'silence-leave';skillSlots:readonly[1,2,3];forbidMove:false}
 |{kind:'behaviour-request';stopMove:false;clearMove:false;stopCurSkill:false;delayStopCurSkill:true;delayStopSkillIgnoreSlotParam:1}
);
interface Action {
 actionId:number;sourceId:number;targetId:number;actionMs:number;effectiveDurationMs:number;
 categoryAdmitted:boolean;duration:NativeArthurSilenceDurationState;
 contextActive:boolean;stopRequested:boolean;disposed:boolean;contributing:boolean;behaviourConsumed:boolean;
}
const admission={originalTargetListGetterAndEmptyOriginatorFilter:true,original166190Rule3MaxOneNoDisableStop:true,noReentrantCallbacks:true} as const;
// Selected browser Buff overrideD73=false; no all-native-mode assertion.
const startup={ordinaryUnitRateInitializationD730FalseInsideSnapshot:true,noStopReplacementOrDurationMutationDuringStartup:true} as const;
const lifecycle={actualConditionAdmitted:true,originalFreshOrContinuingTrackNoReset:true,noReentrantLifecycleMutation:true} as const;
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 clock required');return n;};
const actorId=(n:number)=>{if(!Number.isSafeInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 actor ID required');return n;};

/** Prepared ordinary unit-rate166190 composition. Call advance once BEFORE this
 * frame's requests, which initialize inside that already captured snapshot and
 * receive its full delta. Target+combine rule3 replacement closes old admission
 * immediately; its contribution leaves on the old action's next cleanup pass.
 * FIFO deferred cleanup is explicit browser policy, not native insertion order.
 * Each action owns its own contribution; old leave cannot clear new silence.
 * Caller supplies effective post-resistance duration and actual category/actor
 * validity. The positive track1 Tick emits its separate delayed mask1 request
 * before Duration entry; the caller resolves the actual current context. */
export class BrowserArthurSilence {
 private actions:Action[]=[];
 private contributors=new Map<number,Set<number>>();
 private nextId=1;
 private busy=false;
 private counts={admitted:0,replacements:0,entries:0,leaves:0,expired:0,behaviourRequests:0};

 request(sourceId:number,targetId:number,fullFrameDeltaMs:number,preparedCategory:NativeArthurPreparedTargetCategory,effectiveDurationMs:number){
  if(this.busy)throw new Error('Reentrant silence admission is outside this composition');
  actorId(sourceId);actorId(targetId);integer(fullFrameDeltaMs);integer(effectiveDurationMs);
  if(effectiveDurationMs===0)throw new RangeError('Positive selected effective silence duration required');
  const categoryAdmitted=nativeArthurSilenceCategoryPrepared(preparedCategory,{ordinaryLiteralCategoryAndNoOverrides:true});
  this.busy=true;
  try{
   const previous=this.actions.filter(a=>!a.disposed&&a.targetId===targetId);
   const plan=nativeArthurSilenceReadmissionPrepared(previous.map(a=>({combineId:166190,contextGenerationValid:true,actionHandleValid:a.contextActive,actionEnded231:false,alreadyStopped76:false,overlayCount:1})),admission);
   for(const i of plan.stopIndicesInSourceOrder){const old=previous[i];old.contextActive=false;old.stopRequested=true;this.counts.replacements++;}
   const action:Action={actionId:this.nextId++,sourceId,targetId,actionMs:0,effectiveDurationMs,categoryAdmitted,duration:createNativeArthurSilenceDuration(),contextActive:true,stopRequested:false,disposed:false,contributing:false,behaviourConsumed:false};
   this.actions.push(action);this.counts.admitted++;
   const initial=nativeArthurSilenceStartupPrepared(fullFrameDeltaMs,startup),events:BrowserArthurSilenceEvent[]=[];
   if(initial.initialUpdate)this.update(action,initial.initialDeltaMs,events);
   this.prune();return{admitted:true as const,actionId:action.actionId,events};
  }finally{this.busy=false;}
 }
 private event(action:Action,kind:'silence-enter'|'silence-leave'):BrowserArthurSilenceEvent{return{kind,actionId:action.actionId,sourceId:action.sourceId,targetId:action.targetId,combineId:166190,skillSlots:[1,2,3],forbidMove:false};}
 private enter(action:Action,events:BrowserArthurSilenceEvent[]){
  if(action.contributing)throw new Error('Duplicate same-instance silence entry');
  const set=this.contributors.get(action.targetId)??new Set<number>();set.add(action.actionId);this.contributors.set(action.targetId,set);action.contributing=true;this.counts.entries++;events.push(this.event(action,'silence-enter'));
 }
 private leaveContribution(action:Action,events:BrowserArthurSilenceEvent[]){
  if(!action.contributing)return;
  const set=this.contributors.get(action.targetId);set?.delete(action.actionId);if(set?.size===0)this.contributors.delete(action.targetId);
  action.contributing=false;this.counts.leaves++;events.push(this.event(action,'silence-leave'));
 }
 private cleanup(action:Action,events:BrowserArthurSilenceEvent[]){
  if(action.disposed)return;
  const leave=nativeArthurSilenceLeavePrepared(action.duration,{actualStoppedOrCompletedActionCleanupDelivered:true});action.duration=leave.state;
  if(leave.requestLeave)this.leaveContribution(action,events);
  action.contextActive=false;action.disposed=true;
 }
 private update(action:Action,deltaMs:number,events:BrowserArthurSilenceEvent[]){
  const requested=integer(action.actionMs+deltaMs);action.actionMs=Math.min(requested,action.effectiveDurationMs);
  if(action.categoryAdmitted){
   if(!action.behaviourConsumed&&action.actionMs>0){
    action.behaviourConsumed=true;this.counts.behaviourRequests++;
    events.push({kind:'behaviour-request',actionId:action.actionId,sourceId:action.sourceId,targetId:action.targetId,combineId:166190,
      stopMove:false,clearMove:false,stopCurSkill:false,delayStopCurSkill:true,delayStopSkillIgnoreSlotParam:1});
   }
   const result=nativeArthurSilenceDurationPrepared(action.duration,action.actionMs,action.effectiveDurationMs,lifecycle);action.duration=result.state;
   for(const request of result.requests)if(request==='enter')this.enter(action,events);else this.leaveContribution(action,events);
  }
  // The Action clamps before the Duration runner; strict crossing then delivers
  // completion cleanup leave, including fresh whole-action skips in one pass.
  if(requested>action.effectiveDurationMs){this.counts.expired++;this.cleanup(action,events);}
 }
 advance(deltaMs:number):BrowserArthurSilenceEvent[]{
  integer(deltaMs);if(this.busy)throw new Error('Reentrant silence snapshot is outside this composition');
  const snapshot=[...this.actions],events:BrowserArthurSilenceEvent[]=[];this.busy=true;
  try{for(const action of snapshot){if(action.disposed)continue;if(action.stopRequested){this.cleanup(action,events);continue;}this.update(action,deltaMs,events);}}
  finally{this.busy=false;this.prune();}
  return events;
 }
 /** Core active-skill1/2/3 gate only; caller checks slot0 separately. */
 skillsForbidden(targetId:number){actorId(targetId);return(this.contributors.get(targetId)?.size??0)>0;}
 /** Explicit old-life/target removal policy delivers cleanup immediately. */
 private removeMatching(predicate:(action:Action)=>boolean){
  if(this.busy)throw new Error('Lifecycle cleanup must occur outside the silence snapshot');
  const events:BrowserArthurSilenceEvent[]=[];for(const action of this.actions)if(predicate(action))this.cleanup(action,events);this.prune();return events;
 }
 removeTarget(targetId:number){actorId(targetId);return this.removeMatching(a=>a.targetId===targetId);}
 removeSource(sourceId:number){actorId(sourceId);return this.removeMatching(a=>a.sourceId===sourceId);}
 reset(){return this.removeMatching(()=>true);}
 private prune(){this.actions=this.actions.filter(a=>!a.disposed);}
 inspect(){return this.actions.map(a=>({...a,duration:{...a.duration},remainingMs:a.disposed?0:Math.max(0,a.effectiveDurationMs-a.actionMs)}));}
 presentation(){return{...this.counts,pendingActions:this.actions.length,activeContexts:this.actions.filter(a=>a.contextActive).length,forbiddenRecipients:this.contributors.size,contextPolicy:'target-combine-rule3-fifo-cleanup' as const,behaviorTick:'delayed-mask1' as const};}
}
