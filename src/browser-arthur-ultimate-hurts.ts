import {nativeArthur16630AmountPrepared,nativeArthur16630ChildStartupPrepared} from './native-arthur-16630';
import {nativeArthurUltimateHurtReadmissionPrepared,nativeArthurUltimateHurtControlCategoryPrepared} from './native-arthur-ultimate-hurts';
import {createNativeArthurSilenceDuration,nativeArthurSilenceDurationPrepared,nativeArthurSilenceLeavePrepared,type NativeArthurSilenceDurationState} from './native-arthur-silence';
import type {NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
type Combine=166300|166310;
export interface BrowserArthurUltimateHurtActor {alive:boolean;category:NativeArthurPreparedTargetCategory;maxHp:number;sourceSlot3RawRank:number;slot36:boolean}
export interface BrowserArthurUltimateHurtFrame {resolveActor(id:number):BrowserArthurUltimateHurtActor|undefined}
export type BrowserArthurUltimateHurtEvent=
 |{kind:'damage';actionId:number;sourceId:number;targetId:number;combineId:Combine;rawAmount:number;damageType:'magical'}
 |{kind:'behavior-request';actionId:number;sourceId:number;targetId:number;combineId:Combine;clearMove:true;stopCurSkill:true}
 |{kind:'control';actionId:number;sourceId:number;targetId:number;combineId:Combine;operation:'enter'|'leave';forbidMove:true;forbidSkill:true;forbidMoveRotate:true;nominalDurationMs:1000};
interface Action {id:number;combineId:Combine;sourceId:number;targetId:number;requestedMs:number;entered:boolean;contextActive:boolean;stopRequested:boolean;disposed:boolean;controlAllowed:boolean;control:NativeArthurSilenceDurationState}
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 required');return n;};
const id=(n:number)=>{if(!Number.isInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 actor ID required');return n;};
/** Isolated non-immediate ultimate child manager, unit rate/unmodified1000ms.
 * Advance before this frame's producers; FIFO snapshots are browser policy.
 * Exact target+combine rule3 replacement crosses casters. Base-stop closes old
 * admission immediately; old control leaves on its own next cleanup pass.
 * Events are recipient requests, never final HP/control/skill mutations. */
export class BrowserArthurUltimateHurts {
 private actions:Action[]=[];private nextId=1;private busy=false;
 request(combineId:Combine,sourceId:number,targetId:number,fullFrameDeltaMs=0){
  if(this.busy)throw new Error('Reentrant ultimate hurt request unsupported');id(sourceId);id(targetId);integer(fullFrameDeltaMs);
  if(![166300,166310].includes(combineId))throw new RangeError('Selected ultimate hurt combine required');
  nativeArthur16630ChildStartupPrepared(combineId,true);
  const old=this.actions.filter(a=>!a.disposed&&a.targetId===targetId);
  const plan=nativeArthurUltimateHurtReadmissionPrepared(combineId,old.map(a=>({combineId:a.combineId,contextGenerationValid:true,actionHandleValid:a.contextActive,actionEnded231:false,alreadyStopped76:false,overlayCount:1})),{originalTargetListGetterEmptyOriginatorAndRule3MaxOne:true,noReentrantCallbacks:true});
  for(const index of plan.stopIndicesInSourceOrder){old[index].contextActive=false;old[index].stopRequested=true;}
  const a:Action={id:this.nextId++,combineId,sourceId,targetId,requestedMs:0,entered:false,contextActive:true,stopRequested:false,disposed:false,controlAllowed:false,control:createNativeArthurSilenceDuration()};this.actions.push(a);return a.id;
 }
 private controlEvent(a:Action,operation:'enter'|'leave'):BrowserArthurUltimateHurtEvent{return{kind:'control',actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,combineId:a.combineId,operation,forbidMove:true,forbidSkill:true,forbidMoveRotate:true,nominalDurationMs:1000};}
 private leave(a:Action,out:BrowserArthurUltimateHurtEvent[]){if(a.disposed)return;const r=nativeArthurSilenceLeavePrepared(a.control,{actualStoppedOrCompletedActionCleanupDelivered:true});a.control=r.state;if(r.requestLeave)out.push(this.controlEvent(a,'leave'));a.disposed=true;a.contextActive=false;}
 /** A selected shared Action snapshot can advance one owned ID at a time.
  * Caller must deliver each ID at most once, in the shared snapshot's order. */
 advance(deltaMs:number,frame:BrowserArthurUltimateHurtFrame,selectedActionIds?:readonly number[]):BrowserArthurUltimateHurtEvent[]{
  integer(deltaMs);if(this.busy)throw new Error('Reentrant ultimate hurt pass unsupported');const out:BrowserArthurUltimateHurtEvent[]=[];
  const selected=selectedActionIds===undefined?null:new Set(selectedActionIds);
  if(selectedActionIds&&(selected!.size!==selectedActionIds.length||selectedActionIds.some(x=>!Number.isInteger(x)||x<1)))throw new RangeError('Distinct positive selected Action IDs required');
  this.busy=true;
  try{for(const a of [...this.actions]){
   if(selected&&!selected.has(a.id))continue;
   if(a.disposed)continue;if(a.stopRequested){this.leave(a,out);continue;}
   const source=frame.resolveActor(a.sourceId),target=frame.resolveActor(a.targetId);
   // Stable IDs represent one generation. Recipient death/missing handle cancels
   // by explicit browser policy; a released action can outlive source death.
   if(!source||!target||!target.alive){this.leave(a,out);continue;}
   const requested=a.requestedMs+deltaMs;integer(requested);a.requestedMs=requested;const now=Math.min(requested,1000);
   if(!a.entered&&now>0){
    a.controlAllowed=nativeArthurUltimateHurtControlCategoryPrepared(target.category,true);
    // Filter0 -> conditional SetBehaviour1 -> unconditional hurt5/6 ->
    // conditional ForbidDuration6/7 is the selected source gameplay order.
    if(a.controlAllowed)out.push({kind:'behavior-request',actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,combineId:a.combineId,clearMove:true,stopCurSkill:true});
    const amount=nativeArthur16630AmountPrepared({combineId:a.combineId,sourceSlot3RawRank:source.sourceSlot3RawRank,slot36:source.slot36,slotA4:false,targetMaximumHp:target.maxHp},{actualSourceSlot3Resolved:true,ordinarySingleOverlayNoGrowthOrAmountOverride:true,allOptionalDamageTermsZero:true});
    out.push({kind:'damage',actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,combineId:a.combineId,rawAmount:amount.rawBaseline,damageType:'magical'});a.entered=true;
   }
   if(a.controlAllowed){const r=nativeArthurSilenceDurationPrepared(a.control,now,1000,{actualConditionAdmitted:true,originalFreshOrContinuingTrackNoReset:true,noReentrantLifecycleMutation:true});a.control=r.state;for(const op of r.requests)out.push(this.controlEvent(a,op));}
   if(requested>1000)this.leave(a,out);
  }this.actions=this.actions.filter(a=>!a.disposed);return out;}finally{this.busy=false;}
 }
 removeTarget(targetId:number){id(targetId);if(this.busy)throw new Error('Reentrant cleanup unsupported');const out:BrowserArthurUltimateHurtEvent[]=[];for(const a of this.actions)if(a.targetId===targetId)this.leave(a,out);this.actions=this.actions.filter(a=>!a.disposed);return out;}
 /** Browser generation reset, distinct from source death: released actions can
  * outlive death, but must not bind to a later actor with a reused numeric ID. */
 removeSource(sourceId:number){id(sourceId);if(this.busy)throw new Error('Reentrant cleanup unsupported');const out:BrowserArthurUltimateHurtEvent[]=[];for(const a of this.actions)if(a.sourceId===sourceId)this.leave(a,out);this.actions=this.actions.filter(a=>!a.disposed);return out;}
 reset(){if(this.busy)throw new Error('Reentrant reset unsupported');const out:BrowserArthurUltimateHurtEvent[]=[];for(const a of this.actions)this.leave(a,out);this.actions=[];return out;}
 presentation(){return{pendingActions:this.actions.filter(a=>!a.disposed).length,activeContexts:this.actions.filter(a=>a.contextActive&&!a.disposed).length,activeControlContributions:this.actions.filter(a=>a.control.entered&&!a.control.left&&!a.disposed).length};}
 actionIds(){return this.actions.filter(a=>!a.disposed).map(a=>a.id);}
}
