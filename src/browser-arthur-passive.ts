import {nativeArthurPassiveHealBaselinePrepared,nativeArthurPassiveSpeedFilterPrepared,createNativeArthurPassivePeriodic,advanceNativeArthurPassivePeriodicPrepared,type NativeArthurPassivePeriodicState} from './native-arthur-passive';
type Passive=16600|16610|16620;type Combine=166900|166910|166920;
export interface BrowserArthurPassiveStats {property5Delta:number;property15Delta:number}
export interface BrowserArthurPassiveProvider {resolveSelf(ownerId:number):BrowserArthurPassiveStats|undefined}
export type BrowserArthurPassiveEvent=
 |{kind:'heal-request';ownerId:number;combineId:166900|166920;phase:0|1;rawAmount:number;actionMs:number}
 |{kind:'context-request';ownerId:number;combineId:Combine;admitted:boolean}
 |{kind:'remove-request';ownerId:number;combineId:166920}
 |{kind:'unsupported';ownerId:number;reason:string};
interface Action {id:number;kind:Passive|Combine;ms:number;entered:boolean;active:boolean;stop:boolean;disposed:boolean;periodic?:NativeArthurPassivePeriodicState}
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 clock required');return n;};
/** One explicit stable-generation owner. Caller delivers ACTUAL passive programs;
 * no event4 polling/cooldown inequality or birth/revive installation is invented.
 * FIFO snapshots and own-pass deferred cleanup are browser policies. Contexts
 *166900/910/920 perform source immediate full-frame initial updates; creations
 * inside an ordinary pass are excluded from that pass's captured snapshot. */
export class BrowserArthurPassive {
 private actions:Action[]=[];private nextId=1;private busy=false;private baseInstalled=false;
 constructor(readonly ownerId:number){if(!Number.isInteger(ownerId)||ownerId<1||ownerId>4294967295)throw new RangeError('Stable positive uint32 owner required');}
 requestPassiveProgram(passiveId:Passive,actualPassiveEventAndCooldownAdmitted:true){if(this.busy)throw new Error('Reentrant passive delivery unsupported');if(actualPassiveEventAndCooldownAdmitted!==true||![16600,16610,16620].includes(passiveId))throw new RangeError('Actual passive program delivery required');const a=this.fresh(passiveId);this.actions.push(a);return a.id;}
 private fresh(kind:Passive|Combine):Action{return{id:this.nextId++,kind,ms:0,entered:false,active:true,stop:false,disposed:false,...(kind===166900||kind===166920?{periodic:createNativeArthurPassivePeriodic()}:{})};}
 private stop(a:Action){a.active=false;a.stop=true;}
 private emitHeal(a:Action,phase:0|1,provider:BrowserArthurPassiveProvider,out:BrowserArthurPassiveEvent[]){const stats=provider.resolveSelf(this.ownerId);if(!stats){out.push({kind:'unsupported',ownerId:this.ownerId,reason:'actual-property5-delta-unavailable'});return;}out.push({kind:'heal-request',ownerId:this.ownerId,combineId:a.kind as 166900|166920,phase,rawAmount:nativeArthurPassiveHealBaselinePrepared(stats.property5Delta,{actualProperty5DeltaGetter:true,noWrapper300OverrideOrOtherAmountTerms:true}),actionMs:a.ms});}
 private enqueue(kind:Combine,fullFrame:number,provider:BrowserArthurPassiveProvider,out:BrowserArthurPassiveEvent[]){
  const prior=this.actions.filter(a=>a.kind===kind&&!a.disposed&&a.active);
  if(kind===166900&&this.baseInstalled){out.push({kind:'unsupported',ownerId:this.ownerId,reason:'repeated-base-rule4-reinstallation-unadmitted'});return;}
  if(kind===166920&&prior.length){out.push({kind:'context-request',ownerId:this.ownerId,combineId:kind,admitted:false});return;}
  if(kind===166910)for(let i=prior.length-1;i>=0;i--)this.stop(prior[i]);
  const a=this.fresh(kind);this.actions.push(a);if(kind===166900)this.baseInstalled=true;
  out.push({kind:'context-request',ownerId:this.ownerId,combineId:kind,admitted:true});this.update(a,fullFrame,fullFrame,provider,out);
 }
 private update(a:Action,delta:number,fullFrame:number,provider:BrowserArthurPassiveProvider,out:BrowserArthurPassiveEvent[]){
  if(a.disposed)return;if(a.stop){a.disposed=true;return;}
  const length=a.kind===166900?1073741823:a.kind===166910?2000:a.kind===166920?1900:a.kind===16610?500:200;
  const requested=a.ms+delta;ms(requested);a.ms=Math.min(requested,length);
  if(!a.entered&&a.ms>(a.kind===16620?66:0)){
   const stats=provider.resolveSelf(this.ownerId);if(!stats){out.push({kind:'unsupported',ownerId:this.ownerId,reason:'actual-self-property-snapshot-unavailable'});return;}
   a.entered=true;
   if(a.kind===16600)this.enqueue(166900,fullFrame,provider,out);
   else if(a.kind===16610)this.enqueue(166910,fullFrame,provider,out);
   else if(a.kind===16620){if(nativeArthurPassiveSpeedFilterPrepared(stats.property15Delta,true)){out.push({kind:'remove-request',ownerId:this.ownerId,combineId:166920});for(const old of this.actions)if(old.kind===166920&&!old.disposed)this.stop(old);}}
   else if(a.kind===166910){if(!nativeArthurPassiveSpeedFilterPrepared(stats.property15Delta,true))this.enqueue(166920,fullFrame,provider,out);}
   else this.emitHeal(a,0,provider,out);
  }
  if(a.entered&&a.periodic&&!a.stop){const r=advanceNativeArthurPassivePeriodicPrepared(a.periodic,a.ms,{actualOriginalNormalUpdateInsideActiveDuration:true,unchanged2000FrequencyAccurateFalseRenderFalse:true});a.periodic=r.state;if(r.dispatchPhase1)this.emitHeal(a,1,provider,out);}
  if(requested>length){a.active=false;a.disposed=true;}
 }
 advance(deltaMs:number,fullFrameDeltaMs:number,provider:BrowserArthurPassiveProvider){ms(deltaMs);ms(fullFrameDeltaMs);if(this.busy)throw new Error('Reentrant passive manager pass unsupported');const out:BrowserArthurPassiveEvent[]=[];this.busy=true;try{for(const a of [...this.actions])this.update(a,deltaMs,fullFrameDeltaMs,provider,out);this.actions=this.actions.filter(a=>!a.disposed);return out;}finally{this.busy=false;}}
 reset(){if(this.busy)throw new Error('Reentrant passive reset unsupported');this.actions=[];this.baseInstalled=false;}
 presentation(){return{pendingActions:this.actions.length,activeBaseContexts:this.actions.filter(a=>a.kind===166900&&a.active).length,activeBoostContexts:this.actions.filter(a=>a.kind===166920&&a.active).length};}
}
