import {BrowserEquipmentAttackEffects} from './browser-equipment-attack-effects';
import {BROWSER_SPARKFORGED_CHAIN_PROFILE as P} from './browser-sparkforged-chain-profile';
import {BROWSER_SPARKFORGED_PROFILE as F} from './browser-sparkforged-profile';

export interface SparkforgedHitTarget {id:number;lifeId:string;actorType:0|1|2}
interface TimedBuff {sequence:number;currentMs:number;stopRequested:boolean}
type RootRef=ReturnType<BrowserEquipmentAttackEffects<911356|911358>['registeredRoots']>[number];
type Listener={root:RootRef}|{arm:TimedBuff};
export interface SparkforgedBounceRequest {target:SparkforgedHitTarget;initialDeltaMs:number}

/** Ordinary unchanged self-owner bridge. Mark clocks use actor time; transient
 * Buff clocks use Action time. Stop requests stay registered until the shared
 * stop drain, including reentrant hits before completed recycling. */
export class BrowserSparkforgedChain {
  private roots=new BrowserEquipmentAttackEffects<911356|911358>(true,[P.root,...F.roots],P.actionDurationMs);
  private listeners:Listener[]=[];
  private mark:{layers:number;elapsedMs:number}|null=null;
  private marker:TimedBuff|null=null;
  private armed:TimedBuff[]=[];
  private pending:SparkforgedHitTarget[]=[];
  private sequence=0;
  private totals={rootRequests:0,filtered:0,markRequests:0,markTriggers:0,markerStopRequests:0,bounceRequests:0};
  constructor(private ownerLifeId:string){}

  private delta(ms:number){if(!Number.isInteger(ms)||ms<0||ms>2147483647)throw new RangeError('Nonnegative signed32 Sparkforged delta required');}
  private syncRoots(){for(const root of this.roots.registeredRoots())if(!this.listeners.some(entry=>'root' in entry&&entry.root===root))this.listeners.push({root});}
  addItem(key:string,initialDeltaMs=0){this.roots.add(key,initialDeltaMs);this.syncRoots();}
  removeItem(key:string,initialDeltaMs=0){this.roots.remove(key,initialDeltaMs);this.syncRoots();}

  resetOwnerLife(lifeId:string){
    if(this.ownerLifeId===lifeId)return;
    this.ownerLifeId=lifeId;this.mark=null;this.marker=null;this.armed=[];this.pending=[];this.listeners=this.listeners.filter(entry=>'root' in entry);
  }

  advanceActorTime(ms:number){
    this.delta(ms);
    if(!this.mark)return;
    this.mark.elapsedMs=(this.mark.elapsedMs+ms)|0;
    if(this.mark.elapsedMs>=P.mark.lifetimeMs)this.mark.layers=0;
  }

  private enterHitChild(fullDeltaMs:number){
    if(this.marker){this.marker.stopRequested=true;this.totals.markerStopRequests++;return;}
    this.totals.markRequests++;
    if(!this.mark){this.mark={layers:1,elapsedMs:0};return;}
    this.mark.layers=Math.min(this.mark.layers+1,P.mark.maxLayer);this.mark.elapsedMs=0;
    if(this.mark.layers<P.mark.triggerLayer)return;
    this.mark.layers=Math.max(0,this.mark.layers-P.mark.costLayer);this.totals.markTriggers++;
    for(const arm of this.armed)arm.stopRequested=true;
    // P2 requests SELF355 then SELF357; both selected Buffs enter on the
    // supplied positive full frame delta. The new listener can be visited by
    // the still-running native-style live consumer below.
    const arm={sequence:this.sequence++,currentMs:fullDeltaMs,stopRequested:fullDeltaMs>P.armedLifetimeMs};
    this.armed.push(arm);this.listeners.push({arm});
    this.marker={sequence:this.sequence++,currentMs:fullDeltaMs,stopRequested:fullDeltaMs>P.markerLifetimeMs};
  }

  requestBasicHit(target:SparkforgedHitTarget,fullDeltaMs:number,emit:(request:SparkforgedBounceRequest)=>void,emitFlat?:(target:SparkforgedHitTarget)=>void){
    this.delta(fullDeltaMs);
    this.syncRoots();
    // Shared registration order includes both permanent roots and transient
    // listeners. Keep the live array: P2 may append355 during the350 callback.
    for(const entry of this.listeners){
      if('root' in entry){
        if(entry.root.childId===911358){emitFlat?.(target);continue;}
        if(target.actorType===2){this.totals.filtered++;continue;}
        this.totals.rootRequests++;
        if(fullDeltaMs>0)this.enterHitChild(fullDeltaMs);
        else this.pending.push({...target});
      }else{
        // A Stop request does not recycle the Buff. Same-pass reentrant hits
        // may still visit it before the shared completed stop drain.
        this.totals.bounceRequests++;entry.arm.stopRequested=true;
        emit({target:{...target},initialDeltaMs:fullDeltaMs});
      }
    }
  }

  advanceActions(ms:number){
    this.delta(ms);this.roots.advanceActions(ms);this.syncRoots();
    if(this.marker){this.marker.currentMs+=ms;if(this.marker.currentMs>P.markerLifetimeMs)this.marker.stopRequested=true;}
    for(const arm of this.armed){arm.currentMs+=ms;if(arm.currentMs>P.armedLifetimeMs)arm.stopRequested=true;}
    if(ms<=0||!this.pending.length)return;
    // Same fixed child snapshot policy as the existing ordinary equipment
    // bridge. Native arbitrary Buff overlap/replacement callbacks are separate.
    const pending=this.pending;this.pending=[];
    for(const _target of pending)this.enterHitChild(ms);
  }

  flushStops(){
    this.roots.flushStops();
    if(this.marker?.stopRequested)this.marker=null;
    this.armed=this.armed.filter(arm=>!arm.stopRequested);
    const roots=new Set(this.roots.registeredRoots()),arms=new Set(this.armed);
    this.listeners=this.listeners.filter(entry=>'root' in entry?roots.has(entry.root):arms.has(entry.arm));
  }

  private rootView(childId:911356|911358){const state=this.roots.inspect();return{...state,roots:state.roots.filter(root=>root.childId===childId),registeredChildren:state.registeredChildren.filter(id=>id===childId)};}
  flatState(){return this.roots.empty()?null:this.rootView(911358);}
  empty(){return this.roots.empty()&&!this.mark&&!this.marker&&!this.armed.length&&!this.pending.length;}
  inspect(){return{ownerLifeId:this.ownerLifeId,...this.totals,roots:this.rootView(911356),mark:this.mark?{...this.mark}:null,
    marker:this.marker?{...this.marker}:null,armed:this.armed.map(arm=>({...arm})),pendingHitChildren:this.pending.map(target=>({...target})),
    registeredListeners:this.listeners.map(entry=>'root' in entry?entry.root.combineId:P.armedCombineId)};}
}
