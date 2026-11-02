import {nativeArthurKnockupReadmissionPrepared} from './native-arthur-knockup';
import {createNativeArthurSilenceDuration,nativeArthurSilenceDurationPrepared,nativeArthurSilenceLeavePrepared,type NativeArthurSilenceDurationState} from './native-arthur-silence';
export interface BrowserArthurKnockupTarget {
 alive:boolean;
 /** Actual recipient callback/context outcome; no category-name substitute. */
 forbidCallbacksAdmitted:boolean;
 /** A Game receiver can resolve motion when this ordered request is delivered,
  * after preceding stop/control callbacks. This does not admit installation. */
 pickFly:'prepared-ordinary-motion'|'physical-unavailable'|'controller-unresolved'|'resolve-on-delivery';
}
export interface BrowserArthurKnockupFrame {resolveTarget(id:number):BrowserArthurKnockupTarget|undefined}
export type BrowserArthurKnockupEvent=
 |{kind:'control-request';actionId:number;sourceId:number;targetId:number;operation:'enter'|'leave';forbidMove:true;forbidSkill:true;forbidMoveRotate:true;nominalDurationMs:500;effectiveDurationMs?:number}
 |{kind:'flight-request';actionId:number;sourceId:number;targetId:number;operation:'enter'|'leave';nominalDurationMs:400;effectiveDurationMs?:number;gravity:-45;distance:0;applyActionSpeed:false}
 |{kind:'animation-request';actionId:number;targetId:number;operation:'enter'|'leave';clip:'Stun';layer:5;applyActionSpeed:false;playNextAnim:true}
 |{kind:'behaviour-request';actionId:number;targetId:number;delayStopCurSkill:true;omittedFieldsRequireActualDefaults:true}
 |{kind:'unsupported';actionId:number;targetId:number;reason:string};
interface Action {id:number;sourceId:number;targetId:number;requestedMs:number;effectiveDurationMs?:number;active:boolean;stopped:boolean;disposed:boolean;behaviourConsumed:boolean;controlAdmitted:boolean;flightAdmitted:boolean;control:NativeArthurSilenceDurationState;flight:NativeArthurSilenceDurationState;animation:NativeArthurSilenceDurationState}
const integer=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 source clock required');};
const id=(n:number)=>{if(!Number.isInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 identity required');};
const admission={actualConditionAdmitted:true,originalFreshOrContinuingTrackNoReset:true,noReentrantLifecycleMutation:true}as const;
/** Ordinary500ms child request manager with an explicit post-recipient Action
 * duration. Duration tracks rescale with it, including PickFly’s event interval. Row166390 is
 * non-immediate; requests never run an initial update. Target+ID rule3 replaces
 * across casters; deferred old leave occurs on this manager's next FIFO pass.
 * Actual controller admission, Actor motion clock/worldY/HP are never invented.
 * Flight requests do not imply a completed native motion/context acquisition. */
export class BrowserArthurKnockup {
 private actions:Action[]=[];private nextId=1;private busy=false;
 request(sourceId:number,targetId:number,actualSuccessfulOrdinaryInitializationWithNominal500Duration:true,effectiveDurationMs:number=500){if(this.busy)throw new Error('Reentrant knockup request unsupported');if(actualSuccessfulOrdinaryInitializationWithNominal500Duration!==true)throw new RangeError('Actual unmodified166390 initialization required');if(!Number.isInteger(effectiveDurationMs)||effectiveDurationMs<200||effectiveDurationMs>500)throw new RangeError('Admitted effective knockup Action duration200..500 required');id(sourceId);id(targetId);const old=this.actions.filter(a=>!a.disposed&&a.targetId===targetId),plan=nativeArthurKnockupReadmissionPrepared(old.map(a=>({combineId:166390,contextGenerationValid:true,actionHandleValid:a.active,actionEnded231:false,alreadyStopped76:false,overlayCount:1})),{original166390TargetListRule3MaxOneAndEmptyOriginator:true,noReentrantCallbacks:true});for(const i of plan.stopIndicesInSourceOrder){old[i].active=false;old[i].stopped=true;}const a:Action={...(effectiveDurationMs===500?{}:{effectiveDurationMs}),id:this.nextId++,sourceId,targetId,requestedMs:0,active:true,stopped:false,disposed:false,behaviourConsumed:false,controlAdmitted:false,flightAdmitted:false,control:createNativeArthurSilenceDuration(),flight:createNativeArthurSilenceDuration(),animation:createNativeArthurSilenceDuration()};this.actions.push(a);return a.id;}
 private control(a:Action,operation:'enter'|'leave'):BrowserArthurKnockupEvent{return{kind:'control-request',actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,operation,forbidMove:true,forbidSkill:true,forbidMoveRotate:true,nominalDurationMs:500,...(a.effectiveDurationMs===undefined?{}:{effectiveDurationMs:a.effectiveDurationMs})};}
 private flight(a:Action,operation:'enter'|'leave'):BrowserArthurKnockupEvent{return{kind:'flight-request',actionId:a.id,sourceId:a.sourceId,targetId:a.targetId,operation,nominalDurationMs:400,...(a.effectiveDurationMs===undefined?{}:{effectiveDurationMs:Math.trunc(400*a.effectiveDurationMs/500)}),gravity:-45,distance:0,applyActionSpeed:false};}
 private animation(a:Action,operation:'enter'|'leave'):BrowserArthurKnockupEvent{return{kind:'animation-request',actionId:a.id,targetId:a.targetId,operation,clip:'Stun',layer:5,applyActionSpeed:false,playNextAnim:true};}
 private cleanup(a:Action,out:BrowserArthurKnockupEvent[]){for(const k of['animation','control','flight']as const){const r=nativeArthurSilenceLeavePrepared(a[k],{actualStoppedOrCompletedActionCleanupDelivered:true});a[k]=r.state;if(r.requestLeave){if(k==='animation')out.push(this.animation(a,'leave'));else if(k==='control'&&a.controlAdmitted)out.push(this.control(a,'leave'));else if(k==='flight'&&a.flightAdmitted)out.push(this.flight(a,'leave'));}}a.active=false;a.disposed=true;}
 advanceActions(deltaMs:number,frame:BrowserArthurKnockupFrame,selectedActionIds?:readonly number[]){integer(deltaMs);const selected=selectedActionIds===undefined?null:new Set(selectedActionIds);if(selectedActionIds&&(selected!.size!==selectedActionIds.length||selectedActionIds.some(x=>!Number.isInteger(x)||x<1)))throw new RangeError('Distinct positive selected Action IDs required');if(this.busy)throw new Error('Reentrant knockup pass unsupported');const out:BrowserArthurKnockupEvent[]=[];this.busy=true;try{for(const a of[...this.actions]){if(selected&&!selected.has(a.id))continue;if(a.disposed)continue;if(a.stopped){this.cleanup(a,out);continue;}const target=frame.resolveTarget(a.targetId);if(!target||!target.alive){this.cleanup(a,out);continue;}if(typeof target.forbidCallbacksAdmitted!=='boolean'||!['prepared-ordinary-motion','physical-unavailable','controller-unresolved','resolve-on-delivery'].includes(target.pickFly))throw new RangeError('Actual knockup recipient/context outcome required');const requested=a.requestedMs+deltaMs;integer(requested);a.requestedMs=requested;const actionDuration=a.effectiveDurationMs??500,current=Math.min(requested,actionDuration);
 if(!a.behaviourConsumed&&current>Math.round(6*actionDuration/500)){a.behaviourConsumed=true;out.push({kind:'behaviour-request',actionId:a.id,targetId:a.targetId,delayStopCurSkill:true,omittedFieldsRequireActualDefaults:true});}
 for(const k of['animation','control','flight']as const){const r=nativeArthurSilenceDurationPrepared(a[k],current,k==='flight'?Math.trunc(400*actionDuration/500):actionDuration,admission);a[k]=r.state;for(const operation of r.requests){if(k==='animation'){out.push(this.animation(a,operation));continue;}if(k==='control'){if(operation==='enter'){a.controlAdmitted=target.forbidCallbacksAdmitted;if(!a.controlAdmitted)out.push({kind:'unsupported',actionId:a.id,targetId:a.targetId,reason:'forbid-recipient-callback-unadmitted'});}if(a.controlAdmitted)out.push(this.control(a,operation));}else{if(operation==='enter'){a.flightAdmitted=target.pickFly==='prepared-ordinary-motion'||target.pickFly==='resolve-on-delivery';if(target.pickFly==='controller-unresolved')out.push({kind:'unsupported',actionId:a.id,targetId:a.targetId,reason:'PickFly-controller-context-unresolved'});}if(a.flightAdmitted)out.push(this.flight(a,operation));}}}
 if(requested>actionDuration)this.cleanup(a,out);
 }this.actions=this.actions.filter(a=>!a.disposed);return out;}finally{this.busy=false;}}
 actionIds(){return this.actions.filter(a=>!a.disposed).map(a=>a.id);}
 presentation(){return{pendingActions:this.actions.length,activeContexts:this.actions.filter(a=>a.active).length};}
 /** Explicit browser generation cleanup. Returned old-generation recipient
  * requests must be handled/discarded before reusing an actor ID. Source death
  * alone does not call removeSource: released native actions may outlive it. */
 removeTarget(targetId:number){id(targetId);return this.remove(a=>a.targetId===targetId);}
 removeSource(sourceId:number){id(sourceId);return this.remove(a=>a.sourceId===sourceId);}
 private remove(matches:(a:Action)=>boolean){if(this.busy)throw new Error('Reentrant knockup generation cleanup unsupported');const out:BrowserArthurKnockupEvent[]=[];for(const a of this.actions)if(!a.disposed&&matches(a))this.cleanup(a,out);this.actions=this.actions.filter(a=>!a.disposed);return out;}
}
