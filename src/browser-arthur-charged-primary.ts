import {nativeArthurPrimaryReadmissionPrepared,type NativeArthurPrimaryCombine} from './native-arthur-primary-readmission';
import {nativeArthurChargedStartupPrepared,nativeArthurChargedZeroTickPrepared,NATIVE_ARTHUR_S1_CHARGED_PROFILE} from './native-arthur-s1-charged';

export interface BrowserArthurChargedPrimaryTick {
  actionId:number;combineId:NativeArthurPrimaryCombine;sourceId:number;targetId:number;actionMs:number;
}
export interface BrowserArthurChargedPrimaryFrame {
  /** Caller resolves the original amount at the actual admitted positive tick.
   * Includes any source/target/config modifiers; this manager applies no HP. */
  amountAtTick(tick:Readonly<BrowserArthurChargedPrimaryTick>):number;
}
export interface BrowserArthurChargedPrimaryDamage extends BrowserArthurChargedPrimaryTick {
  kind:'damage';damageType:'physical';rawAmount:number;
}
interface Action extends BrowserArthurChargedPrimaryTick {
  consumed:boolean;contextActive:boolean;stopRequested:boolean;disposed:boolean;
}
const admission={originalTargetBuffListAndSourceGetter:true,originalRule2AndResolvedMaxOne:true,originalEmptyOriginatorFilter:true,noReentrantCallbacksDuringAdmission:true} as const;
// Selected browser level policy: Buff overrideD73 false (generic D72 differs).
const startup={actualOrdinaryBuffInitializationAndUnitRate:true,contextD730False:true,requestInsideCurrentManagerSnapshot:true,noStopOrReplacementDuringStartup:true} as const;
const clock={actualClampedUnitRateActionClock:true,actualConditionAdmitted:true} as const;
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 clock required');return n;};
const actorId=(n:number)=>{if(!Number.isSafeInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 actor ID required');return n;};
function duration(combineId:NativeArthurPrimaryCombine){
  const row=NATIVE_ARTHUR_S1_CHARGED_PROFILE.rows.find(r=>r.combineId===combineId);
  if(!row||row.durationMs!==0||row.authoredActionMs!==500||!row.immediateExecute||row.immediateStop)throw new Error('Unchanged primary500ms immediate-execute/non-immediate-stop profile required');
  return row.authoredActionMs;
}

/** Prepared unit-rate ActionManager composition. Call advance once BEFORE new
 * requests for a frame; requests are born inside that manager snapshot and get
 * their own immediate update with the full frame delta. FIFO cleanup on the
 * next advance is a browser phase choice, not a proved native insertion order.
 * Admission membership closes on stop; deferred action disposal happens later.
 * Damage does not end its500ms context. There is no cast-ID or route history.
 * Caller owns valid actors, query/direct conditions and all early-stop causes. */
export class BrowserArthurChargedPrimary {
  private actions:Action[]=[];
  private nextId=1;
  private busy=false;
  private counts={admitted:0,rejected:0,damageRequests:0,stopped:0,expired:0};

  request(combineId:NativeArthurPrimaryCombine,sourceId:number,targetId:number,fullFrameDeltaMs:number,frame:BrowserArthurChargedPrimaryFrame){
    if(this.busy)throw new Error('Reentrant primary admission is outside this composition');
    actorId(sourceId);actorId(targetId);integer(fullFrameDeltaMs);duration(combineId);
    this.busy=true;
    try{
      const previous=this.actions.filter(a=>!a.disposed&&a.targetId===targetId);
      const plan=nativeArthurPrimaryReadmissionPrepared(combineId,previous.map(a=>({combineId:a.combineId,contextGenerationValid:true,actionHandleValid:a.contextActive,actionEnded231:false,alreadyStopped76:false,overlayCount:1})),admission);
      for(const index of plan.stopIndicesInSourceOrder){const old=previous[index];old.contextActive=false;old.stopRequested=true;this.counts.stopped++;}
      if(!plan.admitted){this.counts.rejected++;return{admitted:false as const,actionId:null,events:[] as BrowserArthurChargedPrimaryDamage[]};}
      const action:Action={actionId:this.nextId++,combineId,sourceId,targetId,actionMs:0,consumed:false,contextActive:true,stopRequested:false,disposed:false};
      this.actions.push(action);this.counts.admitted++;
      const initial=nativeArthurChargedStartupPrepared(combineId,fullFrameDeltaMs,startup),events:BrowserArthurChargedPrimaryDamage[]=[];
      if(initial.initialUpdate)this.update(action,initial.initialDeltaMs,frame,events);
      this.prune();return{admitted:true as const,actionId:action.actionId,events};
    }finally{this.busy=false;}
  }

  private update(action:Action,deltaMs:number,frame:BrowserArthurChargedPrimaryFrame,events:BrowserArthurChargedPrimaryDamage[]){
    const requested=integer(action.actionMs+deltaMs),end=duration(action.combineId);
    action.actionMs=Math.min(requested,end);
    const tick=nativeArthurChargedZeroTickPrepared(action.actionMs,action.consumed,clock);
    if(tick.enter){
      const request:BrowserArthurChargedPrimaryTick={actionId:action.actionId,combineId:action.combineId,sourceId:action.sourceId,targetId:action.targetId,actionMs:action.actionMs};
      const rawAmount=frame.amountAtTick(request);
      if(!Number.isInteger(rawAmount)||rawAmount< -2147483648||rawAmount>2147483647)throw new RangeError('Signed32 prepared damage amount required');
      action.consumed=tick.consumed;events.push({...request,kind:'damage',damageType:'physical',rawAmount});this.counts.damageRequests++;
    }
    // Source stop is strict beyond the end, with clamped own Action clock.
    if(requested>end){action.contextActive=false;action.disposed=true;this.counts.expired++;}
  }
  advance(deltaMs:number,frame:BrowserArthurChargedPrimaryFrame):BrowserArthurChargedPrimaryDamage[]{
    integer(deltaMs);if(this.busy)throw new Error('Reentrant primary snapshot is outside this composition');
    const snapshot=[...this.actions],events:BrowserArthurChargedPrimaryDamage[]=[];this.busy=true;
    try{for(const action of snapshot){if(action.disposed)continue;if(action.stopRequested){action.disposed=true;continue;}this.update(action,deltaMs,frame,events);}}
    finally{this.busy=false;this.prune();}
    return events;
  }
  private prune(){this.actions=this.actions.filter(a=>!a.disposed);}
  /** External actor/control cleanup is explicit caller policy. */
  removeTarget(targetId:number){actorId(targetId);if(this.busy)throw new Error('Lifecycle cleanup must occur outside the primary snapshot');for(const a of this.actions)if(a.targetId===targetId){a.contextActive=false;a.stopRequested=true;}}
  removeSource(sourceId:number){actorId(sourceId);if(this.busy)throw new Error('Lifecycle cleanup must occur outside the primary snapshot');for(const a of this.actions)if(a.sourceId===sourceId){a.contextActive=false;a.stopRequested=true;}}
  reset(){if(this.busy)throw new Error('Lifecycle cleanup must occur outside the primary snapshot');this.actions=[];}
  actionActive(actionId:number){return this.actions.some(a=>a.actionId===actionId&&a.contextActive&&!a.stopRequested&&!a.disposed);}
  inspect(){return this.actions.map(a=>({...a}));}
  presentation(){return{...this.counts,pendingActions:this.actions.length,activeContexts:this.actions.filter(a=>a.contextActive).length,contextPolicy:'target-combine-rule2-fifo-cleanup' as const};}
}
