import {NATIVE_ANGELA_R_LIFECYCLE_PROFILE as P} from './native-angela-r-lifecycle-profile';
export interface BrowserAngelaRCooldownAdmission {
 unchanged14230U1AndUnitActionRate:true;
 validActor0Slot3AndCurrentBase14230:true;
 ordinaryNoLoopDependencyOrReentrantActionCallbacks:true;
 successfulConfigLookupsAndNonmutatingNotifications:true;
}
export type BrowserAngelaRCooldownEvent=
 |{kind:'preferred-installed';skillId:14230|14231}
 |{kind:'activation'|'recovery';refreshButtonDown:false}
 |{kind:'combo';remainingMs:number;fullMs:number}
 |{kind:'stop-queued';phase:'external'|'natural';reason:number}
 |{kind:'cooldown-start';phase:'replacement-recovery'|'root-stop';ratio:0;elapsed:0;override:0}
 |{kind:'root-stopped';drain:'pre'|'post';stopTrackExecuted:boolean};
export interface BrowserAngelaRCooldownHost {
 startCooldown:(request:{ratio:0;elapsed:0;override:0},phase:'replacement-recovery'|'root-stop')=>void;
 cooldownReady:()=>boolean;
 onEvent?:(event:BrowserAngelaRCooldownEvent)=>void;
}
interface Root {
 ownerLifeId:string;requestedMs:number;currentMs:number;entered:boolean;contextActionAttached:boolean;
 stopQueued:boolean;stopped:boolean;allowStopTracks:boolean;
}
interface ChangeUnit {
 active:boolean;paused:boolean;remainingMs:number;comboRemainingMs:number;fullMs:number;
 recoverSkillId:0|14230;preferredSkillId:14230|14231|null;
}
const delta=(n:number,max=2147483647)=>{if(!Number.isInteger(n)||n<0||n>max)throw new RangeError('Prepared nonnegative signed32 clock required');return n;};
/** Selected U1 root, same-slot stop and independent ChangeUnit/CD requests.
 * Caller ticks the shared cooldown BEFORE advanceActors. Beam/shield/control
 * effects and current-slot promotion/U11 execution are separate consumers.
 */
export class BrowserAngelaRCooldownLifecycle {
 private root:Root|null=null;
 private change:ChangeUnit={active:false,paused:false,remainingMs:0,comboRemainingMs:0,fullMs:0,recoverSkillId:0,preferredSkillId:null};
 private diagnostics={accepted:0,activations:0,recoveries:0,cooldownRequests:0,stopTracks:0,aborts:0,deniedAborts:0};
 constructor(admission:BrowserAngelaRCooldownAdmission){
  for(const flag of [admission.unchanged14230U1AndUnitActionRate,admission.validActor0Slot3AndCurrentBase14230,
   admission.ordinaryNoLoopDependencyOrReentrantActionCallbacks,admission.successfulConfigLookupsAndNonmutatingNotifications])
   if(flag!==true)throw new RangeError('Prepared ordinary Angela U1 lifecycle required');
 }
 /** Caller has admitted a new ordinary14230 execution with no old active
  * replacement. This is not the preferred14231/recast execution path. */
 accept(ownerLifeId:string){
  if(!ownerLifeId)throw new RangeError('Stable browser owner life required');
  if((this.root&&!this.root.stopped)||this.change.active)return false;
  this.root={ownerLifeId,requestedMs:0,currentMs:0,entered:false,contextActionAttached:true,stopQueued:false,stopped:false,allowStopTracks:true};
  this.diagnostics.accepted++;return true;
 }
 private emit(event:BrowserAngelaRCooldownEvent,events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){events.push(event);host.onEvent?.({...event});}
 private startCooldown(phase:'replacement-recovery'|'root-stop',events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){
  this.diagnostics.cooldownRequests++;
  this.emit({kind:'cooldown-start',phase,...P.defaultCooldownRequest},events,host);
  host.startCooldown({...P.defaultCooldownRequest},phase);
 }
 private activate(events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){
  this.change={active:true,paused:this.change.paused,remainingMs:P.effectMs,comboRemainingMs:P.effectMs,fullMs:P.effectMs,recoverSkillId:P.recoverSkillId,preferredSkillId:P.preferredSkillId};
  this.diagnostics.activations++;this.emit({kind:'preferred-installed',skillId:14231},events,host);
  this.emit({kind:'activation',refreshButtonDown:false},events,host);
 }
 private recover(events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){
  this.change.active=false;
  if(this.change.recoverSkillId===0)return;
  this.change.preferredSkillId=14230;this.emit({kind:'preferred-installed',skillId:14230},events,host);
  this.startCooldown('replacement-recovery',events,host);
  this.diagnostics.recoveries++;this.emit({kind:'recovery',refreshButtonDown:false},events,host);
  if(this.change.comboRemainingMs>0){this.change.comboRemainingMs=0;this.emit({kind:'combo',remainingMs:0,fullMs:this.change.fullMs},events,host);}
  this.change.recoverSkillId=0;
 }
 private queueStop(reason:number,phase:'external'|'natural',events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){
  const root=this.root;if(!root||root.stopped)return;
  if(reason===1)root.allowStopTracks=false;
  if(root.stopQueued)return;
  root.stopQueued=true;this.emit({kind:'stop-queued',phase,reason},events,host);
 }
 private drain(where:'pre'|'post',events:BrowserAngelaRCooldownEvent[],host:BrowserAngelaRCooldownHost){
  const root=this.root;if(!root||!root.stopQueued||root.stopped)return;
  // The queue stores a handle, not the reason. Its forced cleanup supplies0;
  // reason1 suppression survives in the existing23a/allowStopTracks flag.
  if(root.allowStopTracks){this.diagnostics.stopTracks++;this.startCooldown('root-stop',events,host);}
  root.stopQueued=false;root.stopped=true;root.contextActionAttached=false;
  this.emit({kind:'root-stopped',drain:where,stopTrackExecuted:root.allowStopTracks},events,host);
 }
 advanceActions(deltaMs:number,host:BrowserAngelaRCooldownHost){
  delta(deltaMs,1000);const events:BrowserAngelaRCooldownEvent[]=[];this.drain('pre',events,host);
  const root=this.root;if(!root||root.stopped)return events;
  root.requestedMs+=deltaMs;root.currentMs=Math.min(root.requestedMs,P.declaredRootMs);
  if(!root.entered&&root.currentMs>0){root.entered=true;this.activate(events,host);}
  if(root.requestedMs>P.declaredRootMs)this.queueStop(0,'natural',events,host);
  this.drain('post',events,host);return events;
 }
 /** Independent ordinary unit clock. Exact0 remains active; recovery is
  * strictly negative. A recovery CD has no second CD tick in this phase. */
 advanceActors(deltaMs:number,host:BrowserAngelaRCooldownHost){
  delta(deltaMs);const events:BrowserAngelaRCooldownEvent[]=[];if(this.change.paused)return events;
  if(this.change.comboRemainingMs>0){this.change.comboRemainingMs=(this.change.comboRemainingMs-deltaMs)|0;
   this.emit({kind:'combo',remainingMs:this.change.comboRemainingMs,fullMs:this.change.fullMs},events,host);}
  if(this.change.active){this.change.remainingMs=(this.change.remainingMs-deltaMs)|0;if(this.change.remainingMs<0)this.recover(events,host);}
  return events;
 }
 canAbortSameSlot(){return !!this.root?.contextActionAttached&&!this.root.stopped&&this.root.entered&&this.root.currentMs>P.abortBoundaryMs;}
 /** The source same-slot route queues ActionStop(0,0), clears its context
  * handle, recovers ChangeUnit using original reason3, THEN asks readiness.
  * A later readytrue execution boundary is reported, never invented as U11. */
 requestSameSlot3(host:BrowserAngelaRCooldownHost){
  const events:BrowserAngelaRCooldownEvent[]=[];
  if(!this.root?.contextActionAttached||this.root.stopped)return{outcome:'no-current-action' as const,events};
  if(!this.canAbortSameSlot()){this.diagnostics.deniedAborts++;return{outcome:'forbidden' as const,events};}
  this.queueStop(0,'external',events,host);this.root.contextActionAttached=false;
  this.recover(events,host);this.diagnostics.aborts++;
  return{outcome:host.cooldownReady()?'execution-boundary' as const:'rejected-after-abort' as const,events};
 }
 /** Explicit original ActionStop caller seam. Death/control does not imply
  * a reason here; callers must resolve their own source or browser policy. */
 requestPreparedActionStop(reason:number,actualCallerReasonResolved:true,host:BrowserAngelaRCooldownHost){
  if(actualCallerReasonResolved!==true||!Number.isInteger(reason)||reason<0||reason>0xffffffff)throw new RangeError('Resolved native ActionStop reason required');
  const events:BrowserAngelaRCooldownEvent[]=[];this.queueStop(reason,'external',events,host);return events;
 }
 /** Reason13 controller -> ordinary context virtual78(0,0) -> ActionStop(0,0).
  * Detach the context now; no Slot-abort/replacement recovery is requested. */
 requestReactionStop(host:BrowserAngelaRCooldownHost){
  const events:BrowserAngelaRCooldownEvent[]=[];
  if(!this.root?.contextActionAttached||this.root.stopped)return events;
  this.queueStop(0,'external',events,host);this.root.contextActionAttached=false;return events;
 }
 get stopQueued(){return !!this.root?.stopQueued;}
 /** Shared manager drain, without another root clock update or activation. */
 flushStops(where:'pre'|'post',host:BrowserAngelaRCooldownHost){
  const events:BrowserAngelaRCooldownEvent[]=[];this.drain(where,events,host);return events;
 }
 installPreparedPause(paused:boolean,actualPausedByteResolved:true){
  if(actualPausedByteResolved!==true||typeof paused!=='boolean')throw new RangeError('Resolved ChangeUnit paused88 required');this.change.paused=paused;
 }
 inspect(){return{root:this.root?{...this.root}:null,change:{...this.change},...this.diagnostics};}
}
