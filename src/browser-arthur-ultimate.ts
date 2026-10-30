import {NATIVE_ARTHUR_16630_PROFILE as P,nativeArthur16630RootTickPrepared,createNativeArthur16630QueryClock,advanceNativeArthur16630FieldQuery,nativeArthur16630FieldRepeatRejected,type NativeArthur16630FieldTrack} from './native-arthur-16630';
import {nativeArthurUltimateDeliveredDirectRequestsPrepared} from './native-arthur-ultimate-direct';
export interface BrowserArthurUltimatePoint{x:number;y:number;z:number}
export interface BrowserArthurUltimatePose{positionRaw:BrowserArthurUltimatePoint;forwardRaw:BrowserArthurUltimatePoint}
export interface BrowserArthurUltimateSector{
 positionRaw:BrowserArthurUltimatePoint;forwardRaw:BrowserArthurUltimatePoint;centerRaw:BrowserArthurUltimatePoint;
 radiusRaw:3500;heightRaw:10000;degreeRaw:360;rotationRaw:0;innerRadiusRaw:0;requestedKind:3;
 policy:'frozen-provider-grounded-birth';
}
/** Actual published source results and Tick deliveries, not browser distance or
 * an elapsed-time approximation of Move9. Delivery is one-shot in this manager.
 * Controller interruption/reentry must be resolved externally. Returning this
 * state also admits the unchanged original root Tick6/17 drivers, their actual
 * clock and no external stop/override suppressing those ticks. */
export interface BrowserArthurUltimateRootState{
 controllerAdmitted:true;move9Result:boolean;distance10Result:boolean;conditionalTick14Delivered:boolean;
 targetId:number|null;tick18Delivered:boolean;
}
export interface BrowserArthurUltimateRootProvider{
 rootState?(sample:{rootMs:number;previousRootMs:number}):BrowserArthurUltimateRootState|null;
}
export interface BrowserArthurUltimateFieldSample{fieldMs:number;sector:Readonly<BrowserArthurUltimateSector>}
/** Physical birth resolver owns onGround projection and ignored-forward-Y
 * semantics of the exact SpawnBullet/SpawnObject context. The manager does not
 * calculate a leap, terrain snap, installed collider or native broadphase.
 * Candidate IDs are already narrowphase/filter admitted, with stable generation
 * identity and an explicit chosen browser order. */
export interface BrowserArthurUltimateFieldProvider{
 admitUpdate?(fieldMs:number):{normalUpdateAdmitted:true;nonQueryCallbacksHandledSeparately:true;controllerAdmitted:true}|null;
 sourcePoseAtEnter?():BrowserArthurUltimatePose|null;
 groundedBirth?(sample:{sourcePose:BrowserArthurUltimatePose;translationRaw:BrowserArthurUltimatePoint;onGround:true;ignoreForwardY:true}):BrowserArthurUltimatePose|null;
 queryEligible?(track:NativeArthur16630FieldTrack,sample:BrowserArthurUltimateFieldSample):boolean|null;
 acceptedCandidateIds?(track:NativeArthur16630FieldTrack,sample:BrowserArthurUltimateFieldSample):readonly number[]|null;
 /** Source damage budget is raw−1. Caller must choose a finite browser policy;
  * no unlimited/all-target meaning is inferred. Knockup source budget is32. */
 damageBudget?(sample:BrowserArthurUltimateFieldSample):number|null;
}
export interface BrowserArthurUltimateDispatch{
 combineId:11018|166300|166310|166390|166130;targetId:number|null;
 route:'root-self'|'direct'|'knockup'|'damage';rootMs?:number;fieldMs?:number;
}
export interface BrowserArthurUltimateDiagnostic{kind:'root-advance'|'track18-stopped'|'field-requested'|'direct-delivered'|'root-ended'|'field-born'|'normal-query'|'knockup-ended'|'field-ended'|'unsupported';rootMs?:number;fieldMs?:number;reason?:string;track?:NativeArthur16630FieldTrack;workerInvoked?:boolean;eligible?:boolean;acceptedTargets?:number;providedCandidates?:number;budget?:number;sector?:BrowserArthurUltimateSector}
export interface BrowserArthurUltimateResult{status:'ok'|'unsupported';dispatches:BrowserArthurUltimateDispatch[];diagnostics:BrowserArthurUltimateDiagnostic[];sector:BrowserArthurUltimateSector|null}
const point=(p:BrowserArthurUltimatePoint)=>{for(const n of[p.x,p.y,p.z])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 physical common-frame point required');return{x:p.x,y:p.y,z:p.z};};
const pose=(p:BrowserArthurUltimatePose):BrowserArthurUltimatePose=>({positionRaw:point(p.positionRaw),forwardRaw:point(p.forwardRaw)});
const copySector=(s:BrowserArthurUltimateSector):BrowserArthurUltimateSector=>({...s,positionRaw:point(s.positionRaw),centerRaw:point(s.centerRaw),forwardRaw:point(s.forwardRaw)});
const id=(n:number)=>{if(!Number.isSafeInteger(n)||n<1||n>4294967295)throw new RangeError('Stable positive uint32 target ID required');return n;};
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 source clock required');return n;};
const guard={actualOriginalFieldTrackNormalUpdate:true,ordinaryFixedIntervalAndUnitRate:true,entryExitHandledSeparately:true}as const;
/** One U1 root plus one independently driven U1B1 field. advance() consumes
 * actual clamped ROOT age0..2000. advanceField() consumes the actual independent
 * field requested age, clamps at5000 and stops only on a strict crossing.
 * Field never advances implicitly during root requests. Provider publication
 * order and firstN distinct history-eligible candidate order are browser policy.
 * Dispatches are requests; no immediate child action, control or HP is applied. */
export class BrowserArthurUltimate{
 private busy=false;
 private rootMs=0;private rootEnded=false;private stop18Consumed=false;private tick18Consumed=false;private directConsumed=false;private fieldRequested=false;
 private fieldMs=0;private fieldRequestedMs=0;private fieldEnded=false;private knockupEnded=false;private sector:BrowserArthurUltimateSector|null=null;
 private clocks={knockup:createNativeArthur16630QueryClock(),damage:createNativeArthur16630QueryClock()};
 private histories={knockup:new Map<number,{acceptedCount:number;lastAcceptedFieldMs:number}>(),damage:new Map<number,{acceptedCount:number;lastAcceptedFieldMs:number}>()};
 static create(){return new BrowserArthurUltimate();}
 private result(status:'ok'|'unsupported',dispatches:BrowserArthurUltimateDispatch[],diagnostics:BrowserArthurUltimateDiagnostic[]):BrowserArthurUltimateResult{return{status,dispatches,diagnostics,sector:this.sector?copySector(this.sector):null};}
 private unsupported(reason:string,clock:{rootMs?:number;fieldMs?:number}){return this.result('unsupported',[],[{kind:'unsupported',reason,...clock}]);}
 advance(actualClampedRootMs:number,provider:BrowserArthurUltimateRootProvider={}):BrowserArthurUltimateResult{
  if(this.busy)throw new Error('Reentrant ultimate provider is outside this composition');const now=ms(actualClampedRootMs);if(now>2000||now<this.rootMs)throw new RangeError('Monotonic actual clamped U1 root age0..2000 required');
  if(this.rootEnded)return this.result('ok',[],[]);if(now===0)return this.result('ok',[],[]);this.busy=true;
  try{
   const state=provider.rootState?.({rootMs:now,previousRootMs:this.rootMs});if(!state)return this.unsupported('root-results-unknown',{rootMs:now});
   if(state.controllerAdmitted!==true)return this.unsupported('controller-interruption-unresolved',{rootMs:now});
   if([state.move9Result,state.distance10Result,state.conditionalTick14Delivered,state.tick18Delivered].some(x=>typeof x!=='boolean'))throw new RangeError('Actual source result table and Tick deliveries required');
   if(this.stop18Consumed&&state.tick18Delivered&&!this.tick18Consumed)return this.unsupported('tick18-after-stop-unresolved',{rootMs:now});
   if(state.conditionalTick14Delivered&&now<=150)throw new RangeError('Move9 cannot admit direct impact at or before its strict150 entry');
   if(state.conditionalTick14Delivered&&(!state.distance10Result||state.targetId===null))throw new RangeError('Delivered conditional impact requires retained distance10 and target');
   if(state.targetId!==null)id(state.targetId);
   if(state.tick18Delivered&&now<=0)throw new RangeError('Positive actual Tick18 delivery required');
   const dispatches:BrowserArthurUltimateDispatch[]=[],diagnostics:BrowserArthurUltimateDiagnostic[]=[{kind:'root-advance',rootMs:now}];
   // Actual delivery resolves StopTrack-vs-initialTick ordering; elapsed age
   // never fabricates a self cooldown event after a fresh whole-frame skip.
   if(state.tick18Delivered&&!this.tick18Consumed){dispatches.push({combineId:11018,targetId:null,route:'root-self',rootMs:now});this.tick18Consumed=true;}
   const stop=nativeArthur16630RootTickPrepared(6,now,this.stop18Consumed,true);if(stop.enter){this.stop18Consumed=stop.consumed;diagnostics.push({kind:'track18-stopped',rootMs:now});}
   if(state.conditionalTick14Delivered&&!this.directConsumed){for(const combineId of nativeArthurUltimateDeliveredDirectRequestsPrepared(state.distance10Result,true,true))dispatches.push({combineId,targetId:state.targetId,route:'direct',rootMs:now});this.directConsumed=true;diagnostics.push({kind:'direct-delivered',rootMs:now});}
   const spawn=nativeArthur16630RootTickPrepared(17,now,this.fieldRequested,true);if(spawn.enter){this.fieldRequested=spawn.consumed;diagnostics.push({kind:'field-requested',rootMs:now});}
   this.rootMs=now;return this.result('ok',dispatches,diagnostics);
  }finally{this.busy=false;}
 }
 advanceField(actualRequestedFieldMs:number,provider:BrowserArthurUltimateFieldProvider={}):BrowserArthurUltimateResult{
  if(this.busy)throw new Error('Reentrant ultimate provider is outside this composition');const requested=ms(actualRequestedFieldMs);if(requested<this.fieldRequestedMs)throw new RangeError('Monotonic independent U1B1 clock required');const now=Math.min(requested,5000);
  if(!this.fieldRequested)return this.unsupported('field-not-requested',{fieldMs:now});if(this.fieldEnded)return this.result('ok',[],[]);if(now===0)return this.result('ok',[],[]);
  if(!this.sector&&now>500)return this.unsupported('fresh-knockup-window-skipped',{fieldMs:now});this.busy=true;
  try{
   const admission=provider.admitUpdate?.(now);if(!admission)return this.unsupported('field-update-unknown',{fieldMs:now});
   if(admission.controllerAdmitted!==true||admission.normalUpdateAdmitted!==true||admission.nonQueryCallbacksHandledSeparately!==true)return this.unsupported('field-callback-or-controller-unresolved',{fieldMs:now});
   let nextSector=this.sector;
   if(!nextSector){const source=provider.sourcePoseAtEnter?.();if(!source)return this.unsupported('field-source-pose-unknown',{fieldMs:now});
    const resolved=provider.groundedBirth?.({sourcePose:pose(source),translationRaw:{x:0,y:0,z:1000},onGround:true,ignoreForwardY:true});if(!resolved)return this.unsupported('grounded-field-birth-unknown',{fieldMs:now});const birth=pose(resolved);
    const norm=BigInt(birth.forwardRaw.x)**2n+BigInt(birth.forwardRaw.z)**2n;if(birth.forwardRaw.y!==0||norm<980000n||norm>1020000n)throw new RangeError('Grounded browser field requires approximately1000-basis provider horizontal forward');
    nextSector={positionRaw:birth.positionRaw,forwardRaw:birth.forwardRaw,centerRaw:{...birth.positionRaw,y:(birth.positionRaw.y+2500)|0},radiusRaw:3500,heightRaw:10000,degreeRaw:360,rotationRaw:0,innerRadiusRaw:0,requestedKind:3,policy:'frozen-provider-grounded-birth'};
   }
   const clocks={knockup:{...this.clocks.knockup},damage:{...this.clocks.damage}},histories={knockup:new Map(this.histories.knockup),damage:new Map(this.histories.damage)};
   const dispatches:BrowserArthurUltimateDispatch[]=[],diagnostics:BrowserArthurUltimateDiagnostic[]=[];
   if(!this.sector)diagnostics.push({kind:'field-born',fieldMs:now,sector:copySector(nextSector)});
   let knockupEnded=this.knockupEnded;
   if(now>500&&!knockupEnded){knockupEnded=true;diagnostics.push({kind:'knockup-ended',fieldMs:now});}
   for(const track of ['knockup','damage']as const){
    if(track==='knockup'&&knockupEnded)continue;
    const sample=():BrowserArthurUltimateFieldSample=>({fieldMs:now,sector:copySector(nextSector!)}),eligible=provider.queryEligible?.(track,sample());if(eligible===null||eligible===undefined)return this.unsupported('query-eligibility-unknown:'+track,{fieldMs:now});if(typeof eligible!=='boolean')throw new RangeError('Explicit prepared query eligibility required');
    const r=advanceNativeArthur16630FieldQuery(clocks[track],track,now,eligible,guard);clocks[track]=r.state;
    let provided=0,accepted=0,budget=track==='knockup'?32:0;
    if(r.workerInvoked){
     if(track==='damage'){const chosen=provider.damageBudget?.(sample());if(chosen===null||chosen===undefined)return this.unsupported('raw-minus1-damage-budget-unresolved',{fieldMs:now});if(!Number.isSafeInteger(chosen)||chosen<0||chosen>2147483647)throw new RangeError('Explicit finite browser damage budget required');budget=chosen;}
     const ids=provider.acceptedCandidateIds?.(track,sample());if(ids===null||ids===undefined)return this.unsupported('candidates-unknown:'+track,{fieldMs:now});if(!Array.isArray(ids))throw new RangeError('Explicit prepared candidate ID array required');for(const target of ids)id(target);provided=ids.length;
     for(const target of ids){if(accepted>=budget)break;if(nativeArthur16630FieldRepeatRejected(track,now,histories[track].get(target)??{acceptedCount:0},true))continue;const old=histories[track].get(target);histories[track].set(target,{acceptedCount:(old?.acceptedCount??0)+1,lastAcceptedFieldMs:now});accepted++;
      for(const combineId of P.queries[track].combines)dispatches.push({combineId,targetId:target,route:track,fieldMs:now});
     }
    }
    diagnostics.push({kind:'normal-query',track,fieldMs:now,eligible,workerInvoked:r.workerInvoked,acceptedTargets:accepted,providedCandidates:provided,budget});
   }
   // Commit once every required provider is available. Unsupported calls never
   // spend one component's history while rolling back the other component.
   this.sector=nextSector;this.clocks=clocks;this.histories=histories;this.knockupEnded=knockupEnded;this.fieldMs=now;this.fieldRequestedMs=requested;
   if(requested>5000){this.fieldEnded=true;if(!this.knockupEnded){this.knockupEnded=true;diagnostics.push({kind:'knockup-ended',fieldMs:now});}diagnostics.push({kind:'field-ended',fieldMs:now});}
   return this.result('ok',dispatches,diagnostics);
  }finally{this.busy=false;}
 }
 /** Explicit actual source stop delivery; root and field stops are independent. */
 stopRoot(){if(this.busy)throw new Error('Stop outside provider callbacks');if(this.rootEnded)return this.result('ok',[],[]);this.rootEnded=true;return this.result('ok',[],[{kind:'root-ended',rootMs:this.rootMs}]);}
 stopField(){if(this.busy)throw new Error('Stop outside provider callbacks');if(this.fieldEnded)return this.result('ok',[],[]);this.fieldEnded=true;this.knockupEnded=true;return this.result('ok',[],[{kind:'field-ended',fieldMs:this.fieldMs}]);}
 inspect(){return{rootMs:this.rootMs,rootEnded:this.rootEnded,stop18Consumed:this.stop18Consumed,tick18Consumed:this.tick18Consumed,directConsumed:this.directConsumed,fieldRequested:this.fieldRequested,fieldMs:this.fieldMs,fieldRequestedMs:this.fieldRequestedMs,fieldEnded:this.fieldEnded,knockupEnded:this.knockupEnded,sector:this.sector?copySector(this.sector):null,clocks:{knockup:{...this.clocks.knockup},damage:{...this.clocks.damage}},histories:{knockup:[...this.histories.knockup].map(([targetId,h])=>({targetId,...h})),damage:[...this.histories.damage].map(([targetId,h])=>({targetId,...h}))}};}
}
export const createBrowserArthurUltimate=()=>BrowserArthurUltimate.create();
