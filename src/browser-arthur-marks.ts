import {addNativeArthurCandidateMark,advanceNativeArthurCandidateMark,nativeArthurMarkMagicBaseline,
  type NativeArthurCandidateMark} from './native-arthur-s1-combat';
import {nativeArthurChargedStartupPrepared,nativeArthurChargedZeroTickPrepared,
  nativeArthurChargedTypePredicatesPrepared,NATIVE_ARTHUR_S1_CHARGED_PROFILE,
  type NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
import {nativeArthurMarkTriggerRequestPrepared,nativeArthurMarkP5StartupPrepared} from './native-arthur-mark-dispatch';
import {nativeArthurRule3ReadmissionPrepared} from './native-arthur-primary-readmission';
import {createNativeArthurAuraQueryClock,advanceNativeArthurAuraNormalQuery,nativeArthurAuraCandidatePrepared,
  nativeArthurAuraMovementEnterPrepared,nativeArthurAuraMovementLeavePrepared,nativeArthurAuraMovementClockPrepared} from './native-arthur-mark-aura';

type Combine=166120|166130|166140|166141|166170;
type MovementInstance={entered:boolean;left:boolean;savedApplied114:number};
export interface BrowserArthurMarkActor {
  category:NativeArthurPreparedTargetCategory;heroId?:number;alive:boolean;maxHp:number;
  positionRaw:{x:number;y:number;z:number};
}
export interface BrowserArthurAuraCandidate {
  targetId:number;candidateActorType:0|1|2;sameAttackerPointerAndGeneration:boolean;
  sameCamp:boolean;candidateControllerState:number;resolvedOverlap:boolean;
  ordinaryCategoryWithoutMonsterExceptions?:true;
}
export type BrowserArthurAuraSelection={status:'prepared';selectionPolicy:'caller-selected';candidates:readonly BrowserArthurAuraCandidate[]}
  |{status:'unsupported';reason:string};
export interface BrowserArthurMarkFrame {
  resolveActor(id:number):BrowserArthurMarkActor|undefined;
  /** Caller owns actual parent pose, sphere geometry, list/order/budget, visibility
   * and every unported query gate. A missing query is never an empty query. */
  auraCandidates(sourceId:number,ownerActor1Id:number,actionMs:number):BrowserArthurAuraSelection;
}
export type BrowserArthurMarkEvent=
  |{kind:'damage';sourceId:number;targetId:number;combineId:166141;rawAmount:number;damageType:'magical'}
  |{kind:'movement';targetId:number;previousPercentBasisPoints:number;nextPercentBasisPoints:number}
  |{kind:'mark-added';sourceId:number;targetId:number;combineId:166120;layers:1}
  |{kind:'p5-requested';sourceId:number;targetId:number;forwardedLayerCount:0}
  |{kind:'trigger-rejected';sourceId:number;targetId:number;reason:'absent'|'expired-or-immune'}
  |{kind:'visual-context';sourceId:number;targetId:number;combineId:166140}
  |{kind:'aura-query';sourceId:number;ownerActor1Id:number;actionMs:number;acceptedTargetIds:number[];selectionPolicy:'caller-selected'}
  |{kind:'unsupported';sourceId:number;targetId:number;reason:string};

interface Action {
  id:number;sourceId:number;targetId:number;kind:Combine|'p5';actionMs:number;entered:boolean;
  contextActive:boolean;stopRequested:boolean;disposed:boolean;
  markFilter?:boolean;query?:ReturnType<typeof createNativeArthurAuraQueryClock>;
  history?:Map<number,number>;movement?:MovementInstance;
}
const MARK_ADMISSION={ordinaryCandidateSourceGroupedMark16610:true,noMarkOverrideOrExternalRemoval:true} as const;
// Buff D73=false is selected browser policy; the separate P5 mark uses D72.
const STARTUP={actualOrdinaryBuffInitializationAndUnitRate:true,contextD730False:true,requestInsideCurrentManagerSnapshot:true,noStopOrReplacementDuringStartup:true} as const;
const AMOUNT={ordinaryUnchangedSourceRecord:true,resolvedOriginalGrowthAndSingleOverlay:true,noOptionalOrTargetAmountTerms:true,noSourceOrPayloadOverride:true} as const;
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 required');return n;};
const actorId=(n:number)=>{if(!Number.isSafeInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 actor ID required');return n;};

/** Prepared browser ActionManager composition, not native allocation/HP logic.
 * Root calls advance once BEFORE emitting this frame's new requests. Each call
 * takes a FIFO snapshot; actions born inside it wait for a later call. All
 * selected contexts use unit rate and no contextD72 override. Marks have their
 * own caller-driven actor clock, separate from their5000ms buff/aura action.
 *
 * Rule3 context matching is target+combine, across casters. Old context admission
 * closes immediately on replacement; its movement contribution remains until
 * the stopped action's next own cleanup pass. FIFO cleanup/replacement phase is
 * an explicit browser choice, not an asserted native manager insertion order.
 * Context replacement does not synthesize mark-unit removal here: absence of
 * an external removal callback is a browser policy, not a native negative proof. */
export class BrowserArthurMarks {
  private actions:Action[]=[];
  private marks=new Map<number,Map<number,NativeArthurCandidateMark>>();
  private movement=new Map<number,number>();
  private nextId=1;
  private advancing=false;
  private counts={markAdds:0,p5Requests:0,magicalRequests:0,auraQueries:0,movementEntries:0,movementLeaves:0,unsupportedQueries:0};

  request(combineId:166120|166130,sourceId:number,targetId:number,fullFrameDeltaMs=0){
    if(this.advancing)throw new Error('Reentrant external mark request is outside this composition');
    if(![166120,166130].includes(combineId))throw new RangeError('External requests are limited to mark-add/trigger contexts');
    integer(fullFrameDeltaMs);return this.enqueue(combineId,sourceId,targetId,fullFrameDeltaMs);
  }

  private enqueue(kind:Combine|'p5',sourceId:number,targetId:number,fullFrameDeltaMs:number){
    actorId(sourceId);actorId(targetId);
    if(kind==='p5'){
      nativeArthurMarkP5StartupPrepared(fullFrameDeltaMs,{actualSuccessfulP5CommonStart:true,originalMark16610Config:true,contextD720False:true,noReentrantStopOrOverride:true});
    }else{
      const startup=nativeArthurChargedStartupPrepared(kind,fullFrameDeltaMs,STARTUP);
      if(startup.initialUpdate)throw new Error('Mark manager only owns selected non-immediate contexts');
      // Original ordinary rule3/max1, empty caster filter. Mark units themselves
      // stay source-grouped even when a different source replaces this context.
      const previous=this.actions.filter(a=>!a.disposed&&a.kind!=='p5'&&a.targetId===targetId);
      const plan=nativeArthurRule3ReadmissionPrepared(kind,previous.map(old=>({combineId:old.kind as number,
        contextGenerationValid:true,actionHandleValid:old.contextActive,actionEnded231:false,alreadyStopped76:false,overlayCount:1})),{
        originalTargetBuffListAndSourceGetter:true,originalRule3ResolvedMaxOneAndStopFlagFalse:true,originalEmptyOriginatorFilter:true,noReentrantCallbacksDuringAdmission:true});
      for(const index of plan.stopIndicesInSourceOrder){const old=previous[index];old.contextActive=false;old.stopRequested=true;}
    }
    const action:Action={id:this.nextId++,sourceId,targetId,kind,actionMs:0,entered:false,contextActive:kind!=='p5',stopRequested:false,disposed:false};
    if(kind===166120){action.query=createNativeArthurAuraQueryClock();action.history=new Map();}
    this.actions.push(action);return action.id;
  }

  /** Call from the recipient actor's selected mark-update stage. Expiry clears
   * layers at>=5000 but retains the object, as the source generic mark does. */
  advanceActorMarks(targetId:number,deltaMs:number){
    actorId(targetId);integer(deltaMs);const groups=this.marks.get(targetId);if(!groups)return;
    for(const [sourceId,mark]of groups)groups.set(sourceId,advanceNativeArthurCandidateMark(mark,deltaMs,MARK_ADMISSION));
  }
  markState(targetId:number,sourceId:number){const mark=this.marks.get(targetId)?.get(sourceId);return mark?{...mark}:undefined;}
  movementPercent(targetId:number){return this.movement.get(targetId)??0;}

  private leave(action:Action,events:BrowserArthurMarkEvent[]){
    if(action.disposed)return;
    if(action.kind===166170&&action.movement?.entered&&!action.movement.left){
      const before=this.movementPercent(action.targetId);
      const result=nativeArthurAuraMovementLeavePrepared(before,action.movement,{
        property15Mode94True:true,admittedSameInstanceSSFState2:true,noDuplicateOrReentrantLeave:true});
      action.movement=result.state;this.setMovement(action.targetId,result.nextPercent64);this.counts.movementLeaves++;
      events.push({kind:'movement',targetId:action.targetId,previousPercentBasisPoints:before,nextPercentBasisPoints:result.nextPercent64});
    }
    action.contextActive=false;action.disposed=true;
  }
  private setMovement(targetId:number,value:number){if(value===0)this.movement.delete(targetId);else this.movement.set(targetId,value);}

  private updateAura(action:Action,frame:BrowserArthurMarkFrame,events:BrowserArthurMarkEvent[],deltaMs:number){
    const query=advanceNativeArthurAuraNormalQuery(action.query!,action.actionMs,true,{
      originalDurationReceiverAnd500Interval:true,actualNormalUpdateInside0To5000:true,entryExitDispatchHandledSeparately:true});
    action.query=query.state;if(!query.workerInvoked)return;
    this.counts.auraQueries++;
    const selection=frame.auraCandidates(action.sourceId,action.targetId,action.actionMs);
    if(selection.status==='unsupported'){
      this.counts.unsupportedQueries++;events.push({kind:'unsupported',sourceId:action.sourceId,targetId:action.targetId,reason:selection.reason});return;
    }
    if(selection.selectionPolicy!=='caller-selected'||selection.candidates.length>1024)throw new RangeError('Explicit bounded caller selection required');
    const acceptedTargetIds:number[]=[];
    for(const candidate of selection.candidates){
      actorId(candidate.targetId);
      const target=frame.resolveActor(candidate.targetId);if(!target||!target.alive)continue;
      if(candidate.candidateActorType===1&&candidate.ordinaryCategoryWithoutMonsterExceptions!==true){
        this.counts.unsupportedQueries++;events.push({kind:'unsupported',sourceId:action.sourceId,targetId:candidate.targetId,reason:'monster exception category not admitted'});continue;
      }
      const accepted=nativeArthurAuraCandidatePrepared(candidate,{
        validSourceAndCandidateHandles:true,originalDurationFlagsUnchanged:true,noAllianceOverride:true,ordinaryCategoryWithoutMonsterExceptions:true,otherCandidateGatesAdmitted:true});
      if(!accepted)continue;
      const last=action.history!.get(candidate.targetId);if(last!==undefined&&((action.actionMs-last)|0)<=30)continue;
      this.enqueue(166170,action.sourceId,candidate.targetId,deltaMs);action.history!.set(candidate.targetId,action.actionMs);acceptedTargetIds.push(candidate.targetId);
    }
    events.push({kind:'aura-query',sourceId:action.sourceId,ownerActor1Id:action.targetId,actionMs:action.actionMs,acceptedTargetIds,selectionPolicy:'caller-selected'});
  }

  advance(deltaMs:number,frame:BrowserArthurMarkFrame):BrowserArthurMarkEvent[]{
    integer(deltaMs);if(deltaMs>1000)throw new RangeError('Chosen manager frame must not skip a fresh1000ms movement Duration');
    if(this.advancing)throw new Error('Reentrant mark manager pass is outside this composition');
    const events:BrowserArthurMarkEvent[]=[],snapshot=[...this.actions];this.advancing=true;
    try{
      for(const action of snapshot){
        if(action.disposed)continue;
        if(action.stopRequested){this.leave(action,events);continue;}
        const source=frame.resolveActor(action.sourceId),target=frame.resolveActor(action.targetId);
        // Released contexts may survive source death while its identity remains.
        // Target death/removal cancels here by explicit browser cleanup policy.
        if(!source||!target||!target.alive){this.leave(action,events);continue;}
        if(source.category!=='hero'||source.heroId!==166){events.push({kind:'unsupported',sourceId:action.sourceId,targetId:action.targetId,reason:'source is not prepared ordinary Arthur'});this.leave(action,events);continue;}
        const row=action.kind==='p5'?undefined:NATIVE_ARTHUR_S1_CHARGED_PROFILE.rows.find(r=>r.combineId===action.kind)!;
        const duration=action.kind==='p5'?200:(row!.durationMs||row!.authoredActionMs);
        const requested=action.actionMs+deltaMs;integer(requested);action.actionMs=Math.min(requested,duration);
        if(!action.entered&&action.actionMs>0){
          action.entered=true;
          if(action.kind===166120){
            action.markFilter=nativeArthurChargedTypePredicatesPrepared(target.category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,sourceDefaultAggregateContextAndLiteralFlags:true}).markFilter;
            if(action.markFilter){
              const groups=this.marks.get(action.targetId)??new Map<number,NativeArthurCandidateMark>();
              groups.set(action.sourceId,addNativeArthurCandidateMark(groups.get(action.sourceId),MARK_ADMISSION));this.marks.set(action.targetId,groups);this.counts.markAdds++;
              events.push({kind:'mark-added',sourceId:action.sourceId,targetId:action.targetId,combineId:166120,layers:1});
            }
          }else if(action.kind===166130){
            const mark=this.marks.get(action.targetId)?.get(action.sourceId);
            if(!mark)events.push({kind:'trigger-rejected',sourceId:action.sourceId,targetId:action.targetId,reason:'absent'});
            else if(nativeArthurMarkTriggerRequestPrepared(mark.layers,0,{validSourceGroupedMark16610AndOriginalConfig:true,actualFunction29ContextResolved:true}).requestP5){
              this.enqueue('p5',action.sourceId,action.targetId,deltaMs);this.counts.p5Requests++;
              events.push({kind:'p5-requested',sourceId:action.sourceId,targetId:action.targetId,forwardedLayerCount:0});
            }else events.push({kind:'trigger-rejected',sourceId:action.sourceId,targetId:action.targetId,reason:'expired-or-immune'});
          }else if(action.kind==='p5'){
            for(const combineId of [166140,166141]as const)this.enqueue(combineId,action.sourceId,action.targetId,deltaMs);
          }else if(action.kind===166140){events.push({kind:'visual-context',sourceId:action.sourceId,targetId:action.targetId,combineId:166140});
          }else if(action.kind===166141){
            const tick=nativeArthurChargedZeroTickPrepared(action.actionMs,false,{actualClampedUnitRateActionClock:true,actualConditionAdmitted:true});
            if(tick.enter){this.counts.magicalRequests++;events.push({kind:'damage',sourceId:action.sourceId,targetId:action.targetId,combineId:166141,rawAmount:nativeArthurMarkMagicBaseline(target.maxHp,AMOUNT),damageType:'magical'});}
          }else if(action.kind===166170){
            const before=this.movementPercent(action.targetId);
            const result=nativeArthurAuraMovementEnterPrepared(before,{entered:false,left:false,savedApplied114:0},{property15Mode94True:true,ordinarySingleOverlayAmount1000:true,admittedSSFState0:true,noDuplicateOrReentrantEnter:true});
            action.movement=result.state;this.setMovement(action.targetId,result.nextPercent64);this.counts.movementEntries++;
            events.push({kind:'movement',targetId:action.targetId,previousPercentBasisPoints:before,nextPercentBasisPoints:result.nextPercent64});
          }
        }
        if(action.kind===166120&&action.markFilter&&action.actionMs>0)this.updateAura(action,frame,events,deltaMs);
        if(action.kind===166170){
          const clock=nativeArthurAuraMovementClockPrepared(requested,true);
          if(clock.naturalStopRequested)this.leave(action,events);
        }else if(requested>duration)this.leave(action,events);
      }
    }finally{this.advancing=false;this.actions=this.actions.filter(a=>!a.disposed);}
    return events;
  }

  removeTarget(targetId:number){
    actorId(targetId);if(this.advancing)throw new Error('Lifecycle cleanup must occur outside the manager pass');
    const events:BrowserArthurMarkEvent[]=[];for(const action of this.actions)if(action.targetId===targetId)this.leave(action,events);
    this.actions=this.actions.filter(a=>!a.disposed);this.marks.delete(targetId);return events;
  }
  reset(){
    if(this.advancing)throw new Error('Lifecycle cleanup must occur outside the manager pass');
    const events:BrowserArthurMarkEvent[]=[];for(const action of this.actions)this.leave(action,events);
    this.actions=[];this.marks.clear();return events;
  }
  presentation(){
    return{...this.counts,pendingActions:this.actions.length,activeMarkGroups:[...this.marks.values()].reduce((n,groups)=>n+[...groups.values()].filter(mark=>mark.layers>0).length,0),
      movementRecipients:this.movement.size,contextPolicy:'target-combine-rule3-fifo-cleanup' as const};
  }
}
