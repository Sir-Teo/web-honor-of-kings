import {BrowserHouYi16930,type BrowserHouYi16930Provider,type BrowserHouYi16930Result} from './browser-hou-yi-16930';
import {createBrowserHouYi16930Root,advanceBrowserHouYi16930Root,requestBrowserHouYi16930RootStop,stopBrowserHouYi16930Root,type BrowserHouYi16930Root,type BrowserHouYi16930RootGuards} from './browser-hou-yi-16930-root';
import {BrowserHouYi16930Receivers,type BrowserHouYi16930ReceiverFrame,type BrowserHouYi16930ReceiverEvent} from './browser-hou-yi-16930-receivers';
import type {NativeHouYi16930ReceiverCombine} from './native-hou-yi-16930-receivers';
import type {NativeHouYi16930MotionAdmission} from './native-hou-yi-16930-flight';
import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';

export interface BrowserHouYi16930Cast {
 readonly id:number;readonly sourceId:number;readonly ownerLifeId:string;readonly root:BrowserHouYi16930Root;
 readonly childRate:NativeActionRate;readonly graph:BrowserHouYi16930;
 childInitialized:boolean;rootCancelled:boolean;refundPending:boolean;unsupported?:string;
}
export interface BrowserHouYi16930RuntimeHost {
 sourceState(sourceId:number):{alive:boolean;slotReady:boolean}|undefined;
 provider(cast:Readonly<BrowserHouYi16930Cast>):BrowserHouYi16930Provider;
 receiverFrame:BrowserHouYi16930ReceiverFrame;
 rootStep(cast:Readonly<BrowserHouYi16930Cast>,step:ReturnType<typeof advanceBrowserHouYi16930Root>):void;
 rootStopped(cast:Readonly<BrowserHouYi16930Cast>,step:ReturnType<typeof stopBrowserHouYi16930Root>):void;
 subtractEarlyStopCooldown(cast:Readonly<BrowserHouYi16930Cast>):void;
 childResult(cast:Readonly<BrowserHouYi16930Cast>,result:BrowserHouYi16930Result):void;
 receiverEvents(events:readonly BrowserHouYi16930ReceiverEvent[]):void;
 auxiliaryActionIds():readonly number[];
 advanceAuxiliary(actionId:number,deltaMs:number):void;
 flushAuxiliaryStops():void;
 removeActor(cast:Readonly<BrowserHouYi16930Cast>,request:{actorId:2|3;identity:string}):true|null;
}
type Entry={key:number;kind:'root'|'child'|'receiver'|'auxiliary';id:number};
/** Selected owned subset of a shared Action map. Ordinal keys preserve fresh
 * successful creation order without wrap/reuse; other Game families remain
 * separately scheduled. Callbacks commit only after pure graph preparation.
 * Receiver immediate startup runs inside request, while new normal Actions
 * wait for the next fixed snapshot. Stops drain around the complete snapshot. */
export class BrowserHouYi16930Runtime {
 readonly receivers=new BrowserHouYi16930Receivers();
 private casts:BrowserHouYi16930Cast[]=[];private entries:Entry[]=[];private nextKey=0;private nextCast=1;
 constructor(private readonly motionAdmission:NativeHouYi16930MotionAdmission,
  private readonly profile:{levelD72:boolean;levelD73:boolean;actorRemovalEnabled:boolean}){}
 private register(kind:Entry['kind'],id:number){if(this.nextKey>=0xffffffff)throw new RangeError('Selected nonwrapping Action keys exhausted');this.entries.push({kind,id,key:++this.nextKey});}
 request(sourceId:number,ownerLifeId:string,rootRate:NativeActionRate,childRate:NativeActionRate,guards:BrowserHouYi16930RootGuards){
  if(!Number.isInteger(sourceId)||sourceId<1||sourceId>0xffffffff)throw new RangeError('Stable source generation ID required');
  if(!ownerLifeId)throw new RangeError('Stable owner life required');
  nativeBasicActionClockStep(0,0,childRate);
  const cast:BrowserHouYi16930Cast={id:this.nextCast++,sourceId,ownerLifeId,root:createBrowserHouYi16930Root(rootRate,guards),childRate:{...childRate},
   graph:new BrowserHouYi16930(this.motionAdmission),childInitialized:false,rootCancelled:false,refundPending:false};
  this.casts.push(cast);this.register('root',cast.id);return cast.id;
 }
 rootForCast(id:number){return this.casts.find(c=>c.id===id)?.root;}
 get rootStopsPending(){return this.casts.some(c=>c.root.stopQueued||c.refundPending);}
 requestRootStop(id:number,delayed:boolean){const cast=this.casts.find(c=>c.id===id);return cast&&!cast.rootCancelled?requestBrowserHouYi16930RootStop(cast.root,delayed):'inactive' as const;}
 /** Prepared ordinary context stop. Accepted children and receiver entries stay
  * registered. Immediate11018 waits for positive startup when the drain is0. */
 flushRootStops(deltaMs:number,host:BrowserHouYi16930RuntimeHost){
  for(const cast of this.casts){
   if(cast.root.stopQueued&&!cast.rootCancelled){const step=stopBrowserHouYi16930Root(cast.root);cast.rootCancelled=true;cast.refundPending=step.refundRequested;host.rootStopped(cast,step);}
   if(cast.refundPending&&deltaMs>0){cast.refundPending=false;host.subtractEarlyStopCooldown(cast);}
  }
 }
 requestReceiver(input:{sourceId:number;targetId:number;combineId:NativeHouYi16930ReceiverCombine;currentFrameDeltaMs:number},host:BrowserHouYi16930RuntimeHost){
  const result=this.receivers.request({...input,actualExecutionSlotC8:3,actualLevelD73:this.profile.levelD73},host.receiverFrame);
  this.register('receiver',result.actionId);host.receiverEvents(result.events);return result.actionId;
 }
 registerAuxiliary(actionId:number){if(!Number.isInteger(actionId)||actionId<1)throw new RangeError('Owned auxiliary Action ID required');this.register('auxiliary',actionId);}
 private updateChild(cast:BrowserHouYi16930Cast,deltaMs:number,host:BrowserHouYi16930RuntimeHost,phase:'normal'|'initialization'='normal'){
  if(cast.unsupported)return;
  const current=cast.graph.snapshot().childMs;
  const requested=nativeBasicActionClockStep(current,deltaMs,cast.childRate);
  const result=cast.graph.advanceChildTo(requested,host.provider(cast),phase);
  if(result.status==='unsupported')cast.unsupported=result.diagnostics.find(d=>d.kind==='unsupported')?.reason??'unresolved16930child';
  host.childResult(cast,result);
 }
 advanceActions(deltaMs:number,host:BrowserHouYi16930RuntimeHost){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded whole Action delta required');
  this.flushRootStops(deltaMs,host);
  host.receiverEvents(this.receivers.flushStops(host.receiverFrame));
  host.flushAuxiliaryStops();
  for(const entry of [...this.entries]){
   if(entry.kind==='receiver'){host.receiverEvents(this.receivers.advanceActions(deltaMs,host.receiverFrame,[entry.id]));continue;}
   if(entry.kind==='auxiliary'){host.advanceAuxiliary(entry.id,deltaMs);continue;}
   const cast=this.casts.find(c=>c.id===entry.id);if(!cast)continue;
   if(entry.kind==='child'){if(cast.childInitialized)this.updateChild(cast,deltaMs,host);continue;}
   if(cast.root.ended||cast.rootCancelled)continue;
   const source=host.sourceState(cast.sourceId);
   // Browser life policy: cancel a prerelease root on source death. Released
   // children/receiver contexts survive until explicit generation reset.
   if(!source||!source.alive){cast.rootCancelled=true;continue;}
   const step=advanceBrowserHouYi16930Root(cast.root,deltaMs,{contextGenerationValid:true,slotGenerationValid:true,slotReady:source.slotReady});
   const release=cast.graph.advanceRootTo(cast.root.rootMs);
   if(release.releaseRequested!==step.releaseRequested)throw new Error('Source root/child release drivers disagree');
   host.rootStep(cast,step);
   if(step.releaseRequested){
    const startup=cast.graph.initializeChild(this.profile.levelD72,deltaMs);cast.childInitialized=true;this.register('child',cast.id);
    if(startup.initializationUpdateRequestedDeltaMs!==null)this.updateChild(cast,startup.initializationUpdateRequestedDeltaMs,host,'initialization');
   }
  }
  for(const cast of this.casts)if(cast.childInitialized)host.childResult(cast,cast.graph.drainActionStops(true));
  host.receiverEvents(this.receivers.flushStops(host.receiverFrame));host.flushAuxiliaryStops();this.flushRootStops(deltaMs,host);this.compact(host);
 }
 advanceActors(deltaMs:number,host:BrowserHouYi16930RuntimeHost){
  for(const cast of this.casts)if(cast.childInitialized){
   const result=cast.graph.drainActorRemovals(deltaMs,this.profile.actorRemovalEnabled,request=>host.removeActor(cast,request));
   host.childResult(cast,result);
  }
  this.compact(host);
 }
 removeActorGeneration(actorId:number,host:BrowserHouYi16930RuntimeHost){
  host.receiverEvents(this.receivers.removeTarget(actorId,host.receiverFrame));
  host.receiverEvents(this.receivers.removeSource(actorId,host.receiverFrame));
  this.casts=this.casts.filter(c=>c.sourceId!==actorId);host.flushAuxiliaryStops();this.compact(host);
 }
 private compact(host:BrowserHouYi16930RuntimeHost){
  const receiverIds=new Set(this.receivers.actionIds());
  const auxiliaryIds=new Set(host.auxiliaryActionIds());
  this.casts=this.casts.filter(c=>{const s=c.graph.snapshot();return c.refundPending||!(c.root.ended||c.rootCancelled)||c.childInitialized&&(!s.childEnded||s.actors.some(a=>!a.removed));});
  this.entries=this.entries.filter(e=>{if(e.kind==='receiver')return receiverIds.has(e.id);if(e.kind==='auxiliary')return auxiliaryIds.has(e.id);const c=this.casts.find(c=>c.id===e.id);return !!c&&(e.kind==='root'?!c.root.ended&&!c.rootCancelled:c.childInitialized&&!c.graph.snapshot().childEnded);});
 }
 movementForbidden(sourceId:number){return this.casts.some(c=>c.sourceId===sourceId&&!c.rootCancelled&&!c.root.ended&&[2,3].some(t=>c.root.duration[t].entered&&!c.root.duration[t].left));}
 /** Browser windup admission; native cache/replay is not synthesized. */
 inputBlocked(sourceId:number){return this.casts.some(c=>c.sourceId===sourceId&&!c.rootCancelled&&!c.root.ended&&c.root.rootMs<=700);}
 snapshots(){return this.casts.map(c=>({castId:c.id,sourceId:c.sourceId,rootMs:c.root.rootMs,rootEnded:c.root.ended||c.rootCancelled,delayAD:c.root.delayAD,pendingAC:c.root.pendingAC,stopQueued:c.root.stopQueued,refundPending:c.refundPending,unsupported:c.unsupported??null,...c.graph.snapshot()}));}
 presentation(){return{casts:this.casts.length,actionEntries:this.entries.length,receivers:this.receivers.presentation()};}
}
