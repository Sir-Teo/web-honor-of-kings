import {nativeHouYi16930ReleasePrepared,nativeHouYi16930ChildStartupPrepared,prepareNativeHouYi16930Motion,advanceNativeHouYi16930Motion,nativeHouYi16930FlightWindowPrepared,createNativeHouYi16930QueryClock,advanceNativeHouYi16930QueryClock,evaluateNativeHouYi16930QueryPrepared,type NativeHouYi16930MotionAdmission,type NativeHouYi16930MotionState,type NativeHouYi16930QueryClock,type NativeHouYi16930QueryRequest,type NativeHouYi16930QueryPublication} from './native-hou-yi-16930-flight';
import {nativeHouYi16930ActionEndPrepared,nativeHouYi16930RemovalDrainPrepared,nativeHouYi16930StopTargetsPrepared} from './native-hou-yi-16930-cleanup';
export interface BrowserHouYi16930Point{x:number;y:number;z:number}
export interface BrowserHouYi16930Pose{positionRaw:BrowserHouYi16930Point;forwardRaw:BrowserHouYi16930Point}
export interface BrowserHouYi16930Actor extends BrowserHouYi16930Pose{identity:string;actorId:2|3;removalRequested:boolean;removed:boolean}
export interface BrowserHouYi16930Collider{actorId:2|3;requestedKind:1|2;localCenterRaw:BrowserHouYi16930Point;boxSizeRaw?:BrowserHouYi16930Point;radiusRaw?:3500}
export interface BrowserHouYi16930Dispatch{targetIdentity:string;combineId:number;route:'flight'|'burst';childMs:number;componentMs:number}
export interface BrowserHouYi16930Diagnostic{kind:string;childMs?:number;track?:number;targetTrack?:number;actorId?:2|3;identity?:string;localMs?:number;reason?:string;collider?:BrowserHouYi16930Collider}
export interface BrowserHouYi16930Result{status:'ok'|'unsupported';dispatches:BrowserHouYi16930Dispatch[];diagnostics:BrowserHouYi16930Diagnostic[];actors:BrowserHouYi16930Actor[];childMs:number;remainingChildMs:number;burstLocalMs:number|null;childEnded:boolean;actionStopRequested:boolean}
/** Providers are pure preparation callbacks. Returning null means unsupported,
 * never empty/nohit. Actual combine startup/controller/Hurt execution is caller
 * owned; returned dispatches are ordered requests, not successful damage. */
export interface BrowserHouYi16930Provider{
 admitUpdate(sample:{requestedChildMs:number;previousChildMs:number;effectiveDeltaMs:number;phase:'normal'|'initialization'}):{actualIndependentClockAndManagerSnapshot:true;ordinaryEventDriverAndRetainedCondition:true;unchangedTemplatesControllersNoExternalStops:true;nonCoreEventCallbacksHandledSeparately:true}|null;
 birth(sample:{actorId:2|3;objectSpaceId:0|2;translationRaw:BrowserHouYi16930Point;spacePose:BrowserHouYi16930Pose|null}):({identity:string}&BrowserHouYi16930Pose)|null;
 sourcePoseAtMovementEnter():BrowserHouYi16930Pose|null;
 installCollider(sample:{actor:Readonly<BrowserHouYi16930Actor>;collider:BrowserHouYi16930Collider}):true|null;
 acceptMotion(sample:{actor:Readonly<BrowserHouYi16930Actor>;expectedPositionRaw:BrowserHouYi16930Point;storedDirectionRaw:BrowserHouYi16930Point}):BrowserHouYi16930Pose|null;
 queryEligible(request:NativeHouYi16930QueryRequest):boolean|null;
 query(request:NativeHouYi16930QueryRequest):NativeHouYi16930QueryPublication|null;
}
interface State{rootMs:number;releaseConsumed:boolean;initialized:boolean;initialUpdateAllowed:boolean;childMs:number;ended:boolean;actionStopRequested:boolean;actors:BrowserHouYi16930Actor[];motion:NativeHouYi16930MotionState|null;flightStopped:boolean;flightEvent:number|null;flightClock:NativeHouYi16930QueryClock|null;flightHistory:string[];impactOrigin:number|null;burstClock:NativeHouYi16930QueryClock|null;burstHistory:string[];burstQueryEnded:boolean;stopsDelivered:boolean;pending:{actorId:2|3;identity:string;counter:number}[]}
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new Error('Actual nonnegative signed32 clock required');return n;};
function point(p:BrowserHouYi16930Point){for(const n of[p.x,p.y,p.z])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new Error('Physical signed32 point required');return {...p};}
function pose(p:BrowserHouYi16930Pose|null){if(!p)throw new Error('Actual physical pose provider unresolved');return{positionRaw:point(p.positionRaw),forwardRaw:point(p.forwardRaw)};}
function identity(s:string){if(typeof s!=='string'||!s)throw new Error('Stable actor generation identity required');return s;}
const same=(a:BrowserHouYi16930Point,b:BrowserHouYi16930Point)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
/** Selected ordinary 16930 composition. Root and child clocks/snapshot phases
 * are supplied independently. Native actor removal requires an explicit drain;
 * no endpoint teleport, timeout damage, automatic hit or synchronous deletion. */
export class BrowserHouYi16930{
 private state:State={rootMs:0,releaseConsumed:false,initialized:false,initialUpdateAllowed:false,childMs:0,ended:false,actionStopRequested:false,actors:[],motion:null,flightStopped:false,flightEvent:null,flightClock:null,flightHistory:[],impactOrigin:null,burstClock:null,burstHistory:[],burstQueryEnded:false,stopsDelivered:false,pending:[]};
 constructor(private readonly motionAdmission:NativeHouYi16930MotionAdmission){}
 private result(s:State,diagnostics:BrowserHouYi16930Diagnostic[],dispatches:BrowserHouYi16930Dispatch[]=[],status:'ok'|'unsupported'='ok'):BrowserHouYi16930Result{return{status,diagnostics,dispatches,actors:structuredClone(s.actors),childMs:s.childMs,remainingChildMs:12500-s.childMs,burstLocalMs:s.impactOrigin===null?null:s.childMs-s.impactOrigin,childEnded:s.ended,actionStopRequested:s.actionStopRequested};}
 advanceRootTo(actualClampedRootMs:number){if(ms(actualClampedRootMs)<this.state.rootMs)throw new Error('Root clock regressed');const r=nativeHouYi16930ReleasePrepared(actualClampedRootMs,this.state.releaseConsumed,true);this.state.rootMs=actualClampedRootMs;this.state.releaseConsumed=r.consumed;return{releaseRequested:r.enter,childStartupStillRequired:r.enter};}
 initializeChild(actualLevelD72:boolean,actualFrame58:number){if(!this.state.releaseConsumed||this.state.initialized)throw new Error('One actual released child initialization required');const r=nativeHouYi16930ChildStartupPrepared(actualLevelD72,actualFrame58,true);this.state.initialized=true;this.state.initialUpdateAllowed=r.initializationUpdateRequestedDeltaMs!==null;return r;}
 advanceChildTo(requestedChildMs:number,provider:BrowserHouYi16930Provider,phase:'normal'|'initialization'='normal'):BrowserHouYi16930Result{
  const old=this.state,s=structuredClone(old),diagnostics:BrowserHouYi16930Diagnostic[]=[],dispatches:BrowserHouYi16930Dispatch[]=[];
  try{
   if(!s.initialized)throw new Error('Actual child initialization absent');if(s.ended||s.actionStopRequested)return this.result(s,[]);
   if(!['normal','initialization'].includes(phase)||phase==='initialization'&&!s.initialUpdateAllowed||phase==='normal'&&s.initialUpdateAllowed)throw new Error('Initialization update was not requested by actual startup');
   const clock=nativeHouYi16930ActionEndPrepared(s.childMs,requestedChildMs,true),admission=provider.admitUpdate({requestedChildMs,previousChildMs:s.childMs,effectiveDeltaMs:clock.effectiveDeltaMs,phase});
   if(!admission||admission.actualIndependentClockAndManagerSnapshot!==true||admission.ordinaryEventDriverAndRetainedCondition!==true||admission.unchangedTemplatesControllersNoExternalStops!==true||admission.nonCoreEventCallbacksHandledSeparately!==true)throw new Error('Actual source update/condition/controller admissions unresolved');
   if(clock.effectiveDeltaMs>250)throw new Error('This composition excludes skipped flight-bin/object/query windows; supply actual bounded source updates');
   s.initialUpdateAllowed=false;s.childMs=clock.childMs;
   const actor=(id:2|3)=>s.actors.find(a=>a.actorId===id);
   const remove=(id:2|3,reason:string)=>{const a=actor(id);if(a&&!a.removalRequested&&!a.removed){a.removalRequested=true;s.pending.push({actorId:id,identity:a.identity,counter:0});diagnostics.push({kind:'actor-removal-requested',actorId:id,identity:a.identity,childMs:s.childMs,reason});}};
   const birth=(id:2|3,space:0|2,translation:BrowserHouYi16930Point,spacePose:BrowserHouYi16930Pose|null)=>{const b=provider.birth({actorId:id,objectSpaceId:space,translationRaw:translation,spacePose});if(!b)throw new Error('Actual SpawnObject birth unresolved');const a:BrowserHouYi16930Actor={...pose(b),identity:identity(b.identity),actorId:id,removed:false,removalRequested:false};if(s.actors.some(x=>x.identity===a.identity))throw new Error('Birth identity reused');s.actors.push(a);diagnostics.push({kind:'actor-born',actorId:id,identity:a.identity,childMs:s.childMs});return a;};
   const collider=(a:BrowserHouYi16930Actor,c:BrowserHouYi16930Collider)=>{if(provider.installCollider({actor:structuredClone(a),collider:c})!==true)throw new Error('Actual collider installation unresolved');diagnostics.push({kind:'collider-installed',actorId:a.actorId,childMs:s.childMs,collider:c});};
   const query=(kind:'flight'|'burst',local:number,a:BrowserHouYi16930Actor,combines:readonly number[])=>{
    const request:NativeHouYi16930QueryRequest={kind,actualLocalMs:local,position:{...a.positionRaw},orderedTargetCombines:combines,candidateBudget:kind==='flight'?1:32,acceptedPerTargetLimit:1};
    const eligible=provider.queryEligible(request);if(typeof eligible!=='boolean')throw new Error('Actual query eligibility unresolved');
    const previous=kind==='flight'?s.flightClock:s.burstClock;if(!previous)throw new Error('Entered query component clock absent');const q=advanceNativeHouYi16930QueryClock(previous,kind,local,eligible,true);if(kind==='flight')s.flightClock=q.state;else s.burstClock=q.state;
    diagnostics.push({kind:q.workerInvoked?'query-worker':'query-wait',childMs:s.childMs,localMs:local,track:kind==='flight'?4:11});if(!q.workerInvoked)return false;
    const publication=evaluateNativeHouYi16930QueryPrepared(request,r=>provider.query(r),true),history=kind==='flight'?s.flightHistory:s.burstHistory;
    for(const target of publication.orderedAcceptedTargetIds){identity(target);if(history.includes(target))throw new Error('Provider violated source accepted-per-target cap1');history.push(target);for(const combineId of combines)dispatches.push({targetIdentity:target,combineId,route:kind,childMs:s.childMs,componentMs:local});}
    return publication.actualPublishedTrackResult;
   };
   if(!s.flightStopped&&s.childMs>0&&s.childMs<=12000){
    let a=actor(2);if(!a){a=birth(2,0,{x:0,y:0,z:500},null);collider(a,{actorId:2,requestedKind:1,localCenterRaw:{x:0,y:0,z:-500},boxSizeRaw:{x:3500,y:8000,z:3500}});const source=pose(provider.sourcePoseAtMovementEnter());s.motion=prepareNativeHouYi16930Motion(a.positionRaw,source.forwardRaw,this.motionAdmission);}
    if(!s.motion)throw new Error('Actual movement entry missing');const m=advanceNativeHouYi16930Motion(s.motion,s.childMs,this.motionAdmission);s.motion=m.state;
    if(m.coreInvoked){const accepted=pose(provider.acceptMotion({actor:structuredClone(a),expectedPositionRaw:m.state.position,storedDirectionRaw:m.state.storedDirection}));if(!same(accepted.positionRaw,m.state.position))throw new Error('Physical receiver changed prepared motion position');Object.assign(a,accepted);diagnostics.push({kind:'motion',childMs:s.childMs,actorId:2});}
    const window=nativeHouYi16930FlightWindowPrepared(s.childMs,true);
    if(window){if(s.flightEvent!==window.eventIndex){s.flightEvent=window.eventIndex;s.flightClock=createNativeHouYi16930QueryClock();s.flightHistory=[];diagnostics.push({kind:'flight-query-entered',track:4,childMs:s.childMs,localMs:s.childMs-window.windowStartMs});}
     if(query('flight',s.childMs-window.windowStartMs,a,window.orderedTargetCombines)){
      if(s.impactOrigin!==null)throw new Error('Unsupported condition reentry');s.impactOrigin=s.childMs-clock.effectiveDeltaMs;const local=clock.effectiveDeltaMs;
      if(local<=0||local>500)throw new Error('Fresh conditional Tick/Duration entry outside admitted positive query window');
      const b=birth(3,2,{x:0,y:1200,z:0},a);collider(b,{actorId:3,requestedKind:2,localCenterRaw:{x:0,y:0,z:0},radiusRaw:3500});s.burstClock=createNativeHouYi16930QueryClock();query('burst',local,b,[169300,169310]);
      for(const stop of nativeHouYi16930StopTargetsPrepared(true))diagnostics.push({kind:stop.targetTrack===-1?'stop-invalid-index-noop':'track-stopped',track:stop.stopTrack,targetTrack:stop.targetTrack,childMs:s.childMs});
      s.stopsDelivered=true;s.flightStopped=true;remove(2,'StopTrack12→SpawnObject1');
     }
    }
   }else if(!s.flightStopped&&s.childMs>12000){s.flightStopped=true;remove(2,'SpawnObject1 duration crossed12000');diagnostics.push({kind:'flight-window-ended',childMs:s.childMs});}
   if(s.impactOrigin!==null){const local=s.childMs-s.impactOrigin,b=actor(3);if(!b)throw new Error('Conditional actor missing');
    if(local>500&&!s.burstQueryEnded){s.burstQueryEnded=true;diagnostics.push({kind:'burst-query-left',track:11,childMs:s.childMs,localMs:local});}
    else if(local>0&&local<=500&&old.impactOrigin!==null&&!s.burstQueryEnded)query('burst',local,b,[169300,169310]);
    if(local>2500)remove(3,'SpawnObject8 duration crossed2500');
   }
   if(clock.stopAfterForward){s.actionStopRequested=true;diagnostics.push({kind:'child-action-stop-queued',childMs:s.childMs});}
   this.state=s;return this.result(s,diagnostics,dispatches);
  }catch(error){return this.result(old,[{kind:'unsupported',reason:error instanceof Error?error.message:String(error)}],[],'unsupported');}
 }
 /** Normal Action.Stop(false,false) queues a stop. The manager forces it
  * after the complete snapshot, before the separately admitted actor phase. */
 drainActionStops(actualManagerPostSnapshotStopDrain:true):BrowserHouYi16930Result{
  if(actualManagerPostSnapshotStopDrain!==true)throw new Error('Actual ActionManager post-snapshot stop drain required');
  const s=structuredClone(this.state),diagnostics:BrowserHouYi16930Diagnostic[]=[];
  if(s.actionStopRequested&&!s.ended){for(const a of s.actors)if(!a.removalRequested&&!a.removed){a.removalRequested=true;s.pending.push({actorId:a.actorId,identity:a.identity,counter:0});diagnostics.push({kind:'actor-removal-requested',actorId:a.actorId,identity:a.identity,childMs:s.childMs,reason:'forced Action.Stop active SpawnObject leave'});}s.ended=true;diagnostics.push({kind:'child-action-stopped',childMs:s.childMs});}
  this.state=s;return this.result(s,diagnostics);
 }
 /** Called only at the admitted actor update/drain phase. Removal callback
  * is a pure prepared admission for selected actor/container teardown. Commit
  * browser removals from the returned ok diagnostics; pixel timing is separate. */
 drainActorRemovals(actualDeltaMs:number,actualLevelGate:boolean,provider:(request:{actorId:2|3;identity:string})=>true|null):BrowserHouYi16930Result{
  const s=structuredClone(this.state),diagnostics:BrowserHouYi16930Diagnostic[]=[];
  try{const remaining:State['pending']=[];for(const r of s.pending){const next=nativeHouYi16930RemovalDrainPrepared(r.counter,actualDeltaMs,actualLevelGate);if(!next.invokeRemoveById){remaining.push({...r,counter:next.counterAfter});continue;}if(provider({actorId:r.actorId,identity:r.identity})!==true)throw new Error('Actual actor removal receiver unresolved');const a=s.actors.find(a=>a.identity===r.identity);if(a)a.removed=true;diagnostics.push({kind:'actor-removed',actorId:r.actorId,identity:r.identity});}s.pending=remaining;this.state=s;return this.result(s,diagnostics);}catch(error){return this.result(this.state,[{kind:'unsupported',reason:error instanceof Error?error.message:String(error)}],[],'unsupported');}
 }
 snapshot(){return this.result(this.state,[]);}
}
