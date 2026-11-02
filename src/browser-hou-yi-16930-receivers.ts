import {nativeHouYi16930ReceiverStartupPrepared,nativeHouYi16930ReceiverReadmissionPrepared,nativeHouYi16930ReceiverControlCategoryPrepared,type NativeHouYi16930ReceiverCombine as Combine} from './native-hou-yi-16930-receivers';
import {nativeHouYi16930GrowthPrepared,nativeHouYi16930PhysicalAmountPrepared,nativeHouYi16930SlowContributionPrepared} from './native-hou-yi-16930-impact';
import {nativeHouYiS2PreparedSlowExit} from './native-hou-yi-s2-slow-state';
import type {NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
export interface BrowserHouYi16930ReceiverActor{
 alive:boolean;category:NativeArthurPreparedTargetCategory;sourceSlot3RawRank:number;slot36PlusOne:boolean;currentExtraPhysicalAD:number;resistanceProperty44:number;
 slow?:{sameEffectSnapshotAndRoleDispatchAdmitted:boolean;controllerSuppressed:boolean;ordinaryPercentMode94:boolean;auxiliaryControllerAndExecutionHandlesAdmitted:boolean};
}
export interface BrowserHouYi16930ReceiverFrame{resolveActor(id:number):BrowserHouYi16930ReceiverActor|undefined;durationMs?(targetId:number,combineId:Combine,nominalMs:number):number}
interface Identity{actionId:number;sourceId:number;targetId:number;combineId:Combine}
export type BrowserHouYi16930ReceiverEvent=Identity&(
 |{kind:'damage-request';damageType:'physical';rawAmount:number}
 |{kind:'behaviour-request';stopMove:true;clearMove:false;stopCurSkill:false;delayStopCurSkill:true;delayStopSkillIgnoreSlotParam:0}
 |{kind:'animation-request';operation:'enter'|'leave';clip:'Stun';layer:5;applyActionSpeed:false;playNextAnim:true;nominalDurationMs:number}
 |{kind:'control-request';operation:'enter'|'leave';forbidMove:true;forbidSkill:true;forbidMoveRotate:true;nominalDurationMs:number}
 |{kind:'movement-percent-request';operation:'enter'|'leave';deltaPercent64:number;savedAppliedAmount114:number}
 |{kind:'secondary-combine-request';operation:'add'|'remove-one-layer';secondaryCombineId:11002}
 |{kind:'camera-request';operation:'enter'|'leave';sourceActor:0;targetActor:1;nominalDurationMs:2000}
 |{kind:'skill-function-request';operation:'enter'|'leave';functionType:75;receiverImplementation:'unresolved'}
 |{kind:'unsupported';reason:string}
);
type Payload<T=BrowserHouYi16930ReceiverEvent>=T extends unknown?Omit<T,keyof Identity>:never;
interface Action{ id:number;sourceId:number;targetId:number;combineId:Combine;slot:number;nominalMs:number;effectiveMs?:number;requestedMs:number;entered:boolean;contextActive:boolean;stopRequested:boolean;disposed:boolean;controlActive:boolean;cameraActive:boolean;function75Active:boolean;slowSetup:boolean;savedSlow:number|null;}
const nonnegative=(v:number)=>{if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Actual nonnegative signed32 clock required');};
const actorId=(v:number)=>{if(!Number.isInteger(v)||v<1||v>4294967295)throw new RangeError('Stable positive generation ID required');};
/** Prepared unit-rate receiver model with an optional initialization-time
 * effective duration provider. Nominal startup defaults remain source-owned. It emits requests,
 * never HP/controller/camera writes. IDs represent a single actor generation.
 * Actual acceptance, same-effect slow snapshot/role and auxiliary handles stay
 * explicit providers. Default own pass uses shared-manager stop-drain phases;
 * selected-ID callers own flushStops before/after their complete shared pass. */
export class BrowserHouYi16930Receivers{
 private actions:Action[]=[];private nextId=1;private busy=false;
 private identity(a:Action):Identity{return{actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,combineId:a.combineId};}
 private emit(a:Action,event:Payload,out:BrowserHouYi16930ReceiverEvent[]){out.push({...this.identity(a),...event}as BrowserHouYi16930ReceiverEvent);}
 request(input:{combineId:Combine;sourceId:number;targetId:number;actualExecutionSlotC8:number;currentFrameDeltaMs:number;actualLevelD73:boolean},frame:BrowserHouYi16930ReceiverFrame){
  if(this.busy)throw new Error('Reentrant receiver request unsupported');actorId(input.sourceId);actorId(input.targetId);if(!Number.isInteger(input.actualExecutionSlotC8)||input.actualExecutionSlotC8<0||input.actualExecutionSlotC8>2147483647)throw new RangeError('Actual inherited execution slot required');
  const start=nativeHouYi16930ReceiverStartupPrepared(input.combineId,input.currentFrameDeltaMs,input.actualLevelD73,{ordinaryUnmodifiedUnitRateFreshBuffContext:true,requestInsideExistingSnapshot:true,noStopReplacementOrOverrideDuringStartup:true});
  const old=this.actions.filter(a=>!a.disposed&&a.targetId===input.targetId),plan=nativeHouYi16930ReceiverReadmissionPrepared(input.combineId,old.map(a=>({combineId:a.combineId,contextGenerationValid:true,actionHandleValid:a.contextActive,actionEnded231:a.stopRequested,alreadyStopped76:false,overlayCount:1})),{originalTargetListGetterEmptyOriginatorRule3MaxOne:true,noReentrantStopOrListMutation:true});
  for(const i of plan.stopIndicesInSourceOrder){old[i].contextActive=false;old[i].stopRequested=true;}
  const effectiveMs=frame.durationMs?.(input.targetId,input.combineId,start.nominalMs)??start.nominalMs;nonnegative(effectiveMs);
  if(effectiveMs===0)throw new RangeError('Positive effective receiver duration required');
  const a:Action={...(effectiveMs===start.nominalMs?{}:{effectiveMs}),id:this.nextId++,sourceId:input.sourceId,targetId:input.targetId,combineId:input.combineId,slot:input.actualExecutionSlotC8,nominalMs:start.nominalMs,requestedMs:0,entered:false,contextActive:true,stopRequested:false,disposed:false,controlActive:false,cameraActive:false,function75Active:false,slowSetup:false,savedSlow:null};this.actions.push(a);
  const events:BrowserHouYi16930ReceiverEvent[]=[];this.busy=true;try{if(start.initialUpdateDeltaMs!==null)this.step(a,start.initialUpdateDeltaMs,frame,events);}finally{this.busy=false;}this.compact();return{actionId:a.id,events};
 }
 private rank(a:Action,source:BrowserHouYi16930ReceiverActor,out:BrowserHouYi16930ReceiverEvent[]){if(a.slot!==3||!Number.isInteger(source.sourceSlot3RawRank)||source.sourceSlot3RawRank<1||source.sourceSlot3RawRank>65535||typeof source.slot36PlusOne!=='boolean'){this.emit(a,{kind:'unsupported',reason:'actual-slot3-positive-raw-rank-or-storage-unresolved'},out);return null;}return nativeHouYi16930GrowthPrepared({actualExecutionSlotC8:a.slot,resolvedSlotRank:source.sourceSlot3RawRank,slot36PlusOne:source.slot36PlusOne,slotA4OverrideFalse:true,ordinaryGrowthType0:true});}
 private secondary(a:Action,operation:'add'|'remove-one-layer',frame:BrowserHouYi16930ReceiverFrame,out:BrowserHouYi16930ReceiverEvent[]){const target=frame.resolveActor(a.targetId);if(target?.slow?.auxiliaryControllerAndExecutionHandlesAdmitted===true)this.emit(a,{kind:'secondary-combine-request',operation,secondaryCombineId:11002},out);else this.emit(a,{kind:'unsupported',reason:'11002-'+operation+'-actual-auxiliary-handles-unresolved'},out);}
 private leave(a:Action,frame:BrowserHouYi16930ReceiverFrame,out:BrowserHouYi16930ReceiverEvent[]){if(a.disposed)return;
  if(a.controlActive){this.emit(a,{kind:'animation-request',operation:'leave',clip:'Stun',layer:5,applyActionSpeed:false,playNextAnim:true,nominalDurationMs:a.nominalMs},out);this.emit(a,{kind:'control-request',operation:'leave',forbidMove:true,forbidSkill:true,forbidMoveRotate:true,nominalDurationMs:a.nominalMs},out);a.controlActive=false;}
  if(a.savedSlow!==null){const amount=a.savedSlow;this.emit(a,{kind:'movement-percent-request',operation:'leave',deltaPercent64:nativeHouYiS2PreparedSlowExit({previousPercent64:0,recordedAppliedAmount114:amount,ordinaryPercentMode:true,admittedSingleEffectExit:true}),savedAppliedAmount114:amount},out);a.savedSlow=null;}
  if(a.slowSetup){this.secondary(a,'remove-one-layer',frame,out);a.slowSetup=false;}
  if(a.cameraActive){this.emit(a,{kind:'camera-request',operation:'leave',sourceActor:0,targetActor:1,nominalDurationMs:2000},out);a.cameraActive=false;}
  if(a.function75Active){this.emit(a,{kind:'skill-function-request',operation:'leave',functionType:75,receiverImplementation:'unresolved'},out);a.function75Active=false;}
  a.disposed=true;a.contextActive=false;
 }
 private step(a:Action,delta:number,frame:BrowserHouYi16930ReceiverFrame,out:BrowserHouYi16930ReceiverEvent[]){if(a.disposed||a.stopRequested)return;const source=frame.resolveActor(a.sourceId),target=frame.resolveActor(a.targetId);
  // Browser generation/death policy; released effects can outlive source death.
  if(!source||!target||!target.alive){this.leave(a,frame,out);return;}nonnegative(a.requestedMs+delta);a.requestedMs+=delta;const now=Math.min(a.requestedMs,a.effectiveMs??a.nominalMs);
  if(!a.entered&&now>0){a.entered=true;
   if(a.combineId>=169390){if(nativeHouYi16930ReceiverControlCategoryPrepared(target.category,true)){this.emit(a,{kind:'behaviour-request',stopMove:true,clearMove:false,stopCurSkill:false,delayStopCurSkill:true,delayStopSkillIgnoreSlotParam:0},out);this.emit(a,{kind:'animation-request',operation:'enter',clip:'Stun',layer:5,applyActionSpeed:false,playNextAnim:true,nominalDurationMs:a.nominalMs},out);this.emit(a,{kind:'control-request',operation:'enter',forbidMove:true,forbidSkill:true,forbidMoveRotate:true,nominalDurationMs:a.nominalMs},out);a.controlActive=true;}}
   else if(a.combineId===169320){this.emit(a,{kind:'camera-request',operation:'enter',sourceActor:0,targetActor:1,nominalDurationMs:2000},out);a.cameraActive=true;}
   else if(a.combineId===169300){const currentSource=frame.resolveActor(a.sourceId);if(currentSource){const level=this.rank(a,currentSource,out);if(level!==null){const amount=nativeHouYi16930PhysicalAmountPrepared({resolvedOrdinaryLevel:level,actualCurrentExtraPhysicalAD:currentSource.currentExtraPhysicalAD,ordinarySelector0NoOtherTerms:true});this.emit(a,{kind:'damage-request',damageType:'physical',rawAmount:amount.preparedPhysicalAmount},out);}}this.emit(a,{kind:'skill-function-request',operation:'enter',functionType:75,receiverImplementation:'unresolved'},out);a.function75Active=true;}
   else if(a.combineId===169310){const currentSource=frame.resolveActor(a.sourceId),currentTarget=frame.resolveActor(a.targetId),slow=currentTarget?.slow;
    if(currentSource&&currentTarget&&slow?.sameEffectSnapshotAndRoleDispatchAdmitted===true&&slow.ordinaryPercentMode94===true&&typeof slow.controllerSuppressed==='boolean'){
     a.slowSetup=true;if(!slow.controllerSuppressed){const level=this.rank(a,currentSource,out);if(level!==null){const r=nativeHouYi16930SlowContributionPrepared({resolvedOrdinaryLevel:level,resistanceProperty44:currentTarget.resistanceProperty44,previousPercent64:0,ordinaryOverlay1PercentModeControllerAllows:true});a.savedSlow=r.removedAmount;this.emit(a,{kind:'movement-percent-request',operation:'enter',deltaPercent64:r.nextPercent64,savedAppliedAmount114:r.removedAmount},out);}}
     this.secondary(a,'add',frame,out);
    }else this.emit(a,{kind:'unsupported',reason:'same-effect-slow-snapshot-role-controller-or-percent-mode-unresolved'},out);
   }
  }
  // Ordinary Action end forwards the clamped final sample, then queues
  // Stop(false,false). Shared-manager postfix forces the actual leave/undo;
  // later snapshot entries must still observe this contribution until then.
  if(a.requestedMs>(a.effectiveMs??a.nominalMs))a.stopRequested=true;
 }
 /** Source selected queued stop cleanup at manager prefix/postfix. No implicit
  * immediate undo occurs inside request/replacement. Depth/reentrancy excluded. */
 flushStops(frame:BrowserHouYi16930ReceiverFrame){if(this.busy)throw new Error('Reentrant receiver stop drain unsupported');const out:BrowserHouYi16930ReceiverEvent[]=[];this.busy=true;try{for(const a of [...this.actions])if(a.stopRequested)this.leave(a,frame,out);}finally{this.busy=false;}this.compact();return out;}
 advanceActions(delta:number,frame:BrowserHouYi16930ReceiverFrame,selectedActionIds?:readonly number[]){nonnegative(delta);if(this.busy)throw new Error('Reentrant receiver update unsupported');if(selectedActionIds&&(new Set(selectedActionIds).size!==selectedActionIds.length||selectedActionIds.some(x=>!Number.isInteger(x)||x<1)))throw new RangeError('Distinct positive selected Action IDs required');const out:BrowserHouYi16930ReceiverEvent[]=selectedActionIds===undefined?this.flushStops(frame):[];const snapshot=selectedActionIds===undefined?[...this.actions]:selectedActionIds.map(id=>this.actions.find(a=>a.id===id)).filter((a):a is Action=>a!==undefined);this.busy=true;try{for(const a of snapshot)this.step(a,delta,frame,out);}finally{this.busy=false;}this.compact();if(selectedActionIds===undefined)out.push(...this.flushStops(frame));return out;}
 private compact(){this.actions=this.actions.filter(a=>!a.disposed);}
 private remove(test:(a:Action)=>boolean,frame:BrowserHouYi16930ReceiverFrame){if(this.busy)throw new Error('Reentrant generation cleanup unsupported');const out:BrowserHouYi16930ReceiverEvent[]=[];this.busy=true;try{for(const a of [...this.actions])if(test(a))this.leave(a,frame,out);}finally{this.busy=false;}this.compact();return out;}
 removeTarget(id:number,frame:BrowserHouYi16930ReceiverFrame){actorId(id);return this.remove(a=>a.targetId===id,frame);}
 removeSource(id:number,frame:BrowserHouYi16930ReceiverFrame){actorId(id);return this.remove(a=>a.sourceId===id,frame);}
 reset(frame:BrowserHouYi16930ReceiverFrame){return this.remove(()=>true,frame);}
 actionIds(){return this.actions.filter(a=>!a.disposed).map(a=>a.id);}
 presentation(){return{pendingActions:this.actions.length,activeContexts:this.actions.filter(a=>a.contextActive).length,activeControls:this.actions.filter(a=>a.controlActive).length,activeSlowContributions:this.actions.filter(a=>a.savedSlow!==null).length};}
}
