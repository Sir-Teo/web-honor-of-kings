import {nativeTickHeroCooldown,type NativeHeroCooldownState} from './native-hero-cooldown-tick';
import {nativeSkillCooldownCacheRefreshPrepared} from './native-skill-cd-cache';
import {nativeArthurU1DefaultCdStartRequestPrepared} from './native-arthur-u1-cd-trigger';
import {nativeArthurCdStartArithmeticPrepared} from './native-arthur-cd-start-arithmetic';
import {nativeArthurUltimateSubtractCdPrepared} from './native-arthur-ultimate-cd-order';
type Index=0|1|2;
export type BrowserHeroCooldownClock={flag10:number;flag11:number;rateCount:number;rateValue:number};
const slots=[0,1,2]as const;
const int=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative native cooldown clock/cache required');return n;};
const index=(n:Index)=>{if(!slots.includes(n))throw new RangeError('Configured hero skill index required');return n;};
const copy=(s:NativeHeroCooldownState)=>({...s});
/**Prepared three-slot browser ownership around the proved native cache/start/
 * Actor workers. Six ordinary roots queue their first positive Action CD;
 * an explicit root can retain the gate and deliver its own source Tick.
 * Angela R stop/replacement/recast requests belong to its separate lifecycle.
 */
export class BrowserHeroCooldowns {
 private states:NativeHeroCooldownState[];
 private pending:({ownerLifeId:string;requiresRootTick:boolean}|null)[]=[null,null,null];
 private diagnostics={ordinaryAccepted:0,starts:0,cancelledPending:0,cacheChanges:0,actorTicks:0,readyCallbacks:0,delivered11018:0};
 constructor(readonly baseSkillIds:readonly[number,number,number],initialCacheMs:readonly[number,number,number]){
  const hero=Math.trunc(baseSkillIds[0]/100);
  if(baseSkillIds.length!==3||initialCacheMs.length!==3||![142,166,169].includes(hero)||baseSkillIds.some((id,i)=>id!==hero*100+(i+1)*10))throw new RangeError('Configured Arthur/Angela/HouYi base slots required');
  this.states=initialCacheMs.map(cachedCalculatedMs=>({remainingMs:0,totalMs:0,cachedCalculatedMs:int(cachedCalculatedMs),ready:true}));
 }
 canCast(i:Index){index(i);return this.states[i].ready&&this.pending[i]===null;}
 acceptOrdinaryRoot(i:0|1,ownerLifeId:string,requiresRootTick=false){
  index(i);if(i!==0&&i!==1||!ownerLifeId)throw new RangeError('Ordinary Q/E root and stable browser owner life required');
  if(!this.canCast(i))return false;this.pending[i]={ownerLifeId,requiresRootTick};this.diagnostics.ordinaryAccepted++;return true;
 }
 advanceActions(deltaMs:number,isLiveOwner:(life:string)=>boolean){
  int(deltaMs);
  for(const i of slots){const pending=this.pending[i];if(pending===null)continue;
   if(!isLiveOwner(pending.ownerLifeId)){this.pending[i]=null;this.diagnostics.cancelledPending++;continue;}
   if(deltaMs===0||pending.requiresRootTick)continue;
   const request=nativeArthurU1DefaultCdStartRequestPrepared({contextSlotC8:i+1,contextGenerationValid:true,slotGenerationValid:true,slotReady:this.states[i].ready},true)!;
   this.startFromSourceRequest(i,{ratio:request.ratioW2,elapsed:request.elapsedW3,override:request.overrideW4});this.pending[i]=null;
  }
 }
 /** A source root owns the actual CD Tick, including its order after children. */
 deliverOrdinaryRootCd(i:0|1,ownerLifeId:string){
  index(i);const pending=this.pending[i];if(!pending||pending.ownerLifeId!==ownerLifeId||!pending.requiresRootTick)return null;
  const request=nativeArthurU1DefaultCdStartRequestPrepared({contextSlotC8:i+1,contextGenerationValid:true,slotGenerationValid:true,slotReady:this.states[i].ready},true)!;
  const result=this.startFromSourceRequest(i,{ratio:request.ratioW2,elapsed:request.elapsedW3,override:request.overrideW4});this.pending[i]=null;return result;
 }
 cancelPendingOrdinaryRoot(i:0|1,ownerLifeId:string){
  index(i);if(this.pending[i]?.ownerLifeId!==ownerLifeId)return false;
  this.pending[i]=null;this.diagnostics.cancelledPending++;return true;
 }
 startFromSourceRequest(i:Index,request:{ratio:number;elapsed:number;override:number}){
  index(i);const before=this.states[i],started=nativeArthurCdStartArithmeticPrepared({cache:before.cachedCalculatedMs,ratio:request.ratio,elapsed:request.elapsed,override:request.override});
  this.states[i]={remainingMs:started.remaining,totalMs:started.total,cachedCalculatedMs:before.cachedCalculatedMs,ready:started.ready};this.diagnostics.starts++;
  return copy(this.states[i]);
 }
 /** Actual delivered11018 function16/op0/mask8, independently of CDStart. */
 subtractDelivered11018(){
  const before=this.states[2],out=nativeArthurUltimateSubtractCdPrepared({remaining:before.remainingMs,total:before.totalMs,cache:before.cachedCalculatedMs,ready:before.ready});
  this.states[2]={remainingMs:out.remaining,totalMs:out.total,cachedCalculatedMs:out.cache,ready:out.ready};
  this.diagnostics.delivered11018++;if(out.readyCallback)this.diagnostics.readyCallbacks++;
  return copy(this.states[2]);
 }
 refreshCalculatedCache(i:Index,calculatedMs:number,notify=true,cacheDisabled38=false){
  index(i);const result=nativeSkillCooldownCacheRefreshPrepared(this.states[i],calculatedMs,{slotIndex:(i+1)as 1|2|3,
   configSkillId:this.baseSkillIds[i],notify,cacheDisabled38},{actualOriginalGetCDAndConfigIdResolved:true,originalDebugGateNonmutating:true,notificationListenersNonmutating:true});
  this.states[i]=result.state;if(result.cacheChanged)this.diagnostics.cacheChanges++;return result;
 }
 advanceActors(deltaMs:number,clocks:readonly[BrowserHeroCooldownClock,BrowserHeroCooldownClock,BrowserHeroCooldownClock]){
  int(deltaMs);const results=slots.map(i=>nativeTickHeroCooldown(this.states[i],deltaMs,{slotIndex:(i+1)as 1|2|3,flag10:clocks[i].flag10,flag11:clocks[i].flag11,rateCount:clocks[i].rateCount,rateValue:clocks[i].rateValue},
   {ordinaryHeroSlotOwnerAndSkillComponentValid:true,actualEffectiveIntegerActorDelta:true,notificationListenersNonmutating:true}));
  for(const i of slots){this.states[i]=results[i].state;if(results[i].readyCallbackRequested)this.diagnostics.readyCallbacks++;}
  this.diagnostics.actorTicks++;return results;
 }
 cancelPendingForLife(ownerLifeId:string){
  let cancelled=0;for(const i of slots)if(this.pending[i]?.ownerLifeId===ownerLifeId){this.pending[i]=null;this.diagnostics.cancelledPending++;cancelled++;}return cancelled;
 }
 /**Explicit caller-supplied snapshot seam for native fixtures/slot restoration.
  * It is not an inferred reset or a refund and does not alter a pending root. */
 installPreparedState(i:Index,state:NativeHeroCooldownState,actualCallerStateResolved:true){
  index(i);if(actualCallerStateResolved!==true||typeof state.ready!=='boolean')throw new RangeError('Resolved native cooldown state required');
  for(const n of[state.remainingMs,state.totalMs,state.cachedCalculatedMs])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 native slot fields required');
  this.states[i]=copy(state);
 }
 state(i:Index){index(i);return copy(this.states[i]);}
 remainingMs(i:Index){index(i);return this.states[i].remainingMs;}
 inspect(){return{slots:this.states.map(copy),pendingOwners:this.pending.map(p=>p?.ownerLifeId??null),...this.diagnostics};}
}
