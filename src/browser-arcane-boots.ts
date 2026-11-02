import {BROWSER_ARCANE_BOOTS_PROFILE as profile} from './browser-arcane-boots-profile';
interface RecordEntry {key:string;sequence:number;mainActive:boolean;auxiliaryActive:boolean}
interface Context {combineId:number;sourceKey:string;entryLevel:number;saved114:number;actionMs:number;manaAccumulatorMs?:number}
/** Browser item-instance history; ordinary cleared Buff158/no flag mutation.
 * Effects use native group1424/group0 admission, rule4/max1 and immediate Stop.
 * Removal is combine-wide, not ownership of a per-purchase child handle. */
export class BrowserArcaneBoots {
  private records:RecordEntry[]=[];
  private main:Context|undefined;
  private auxiliary:Context|undefined;
  constructor(ordinaryClearedStaticFlags:true,private readonly requestMana:(phase:0|1)=>void=()=>{}){
    if(ordinaryClearedStaticFlags!==true)throw Error('Explicit cleared static-flag branch required');
  }
  private context(combineId:number,key:string,level:number):Context{
    if(!Number.isInteger(level)||level<1)throw new RangeError('Positive source soul level required');
    const entryLevel=Math.min(level,profile.levelCap),index=entryLevel-1;
    return{combineId,sourceKey:key,entryLevel,actionMs:0,...(combineId===profile.mainCombineId?{manaAccumulatorMs:0}:{}),saved114:combineId===profile.mainCombineId?
      profile.mainBase+profile.mainGrowth*index:Math.trunc(index/profile.auxiliaryDivisor)*profile.auxiliaryGrowth};
  }
  private advanceContext(context:Context,deltaMs:number){
    const requested=context.actionMs+deltaMs,next=Math.min(requested,profile.actionDurationMs);
    if(context.manaAccumulatorMs!==undefined){
      context.manaAccumulatorMs+=next-context.actionMs;
      // Original inaccurate=false: one phase1 at equality, discard overshoot.
      if(context.manaAccumulatorMs>=profile.manaFrequencyMs){context.manaAccumulatorMs=0;this.requestMana(1);}
    }
    context.actionMs=next;
    return requested<=profile.actionDurationMs;
  }
  private enterMain(key:string,level:number,initialDeltaMs:number){
    this.main=this.context(profile.mainCombineId,key,level);
    this.requestMana(0);if(!this.advanceContext(this.main,initialDeltaMs))this.main=undefined;
  }
  private reconcile(level:number,initialDeltaMs:number){
    let selected:RecordEntry|undefined;
    for(const entry of this.records)if(!selected||entry.mainActive&&!selected.mainActive||
      entry.mainActive===selected.mainActive&&entry.sequence>=selected.sequence)selected=entry;
    for(const entry of this.records){
      if(entry!==selected&&entry.mainActive){this.main=undefined;entry.mainActive=false;}
    }
    if(selected&&!selected.mainActive){this.enterMain(selected.key,level,initialDeltaMs);selected.mainActive=true;}
    for(const entry of this.records)if(!entry.auxiliaryActive){
      // Group0 enables each record; same-ID rule4 replaces the prior context.
      this.auxiliary=this.context(profile.auxiliaryCombineId,entry.key,level);
      if(!this.advanceContext(this.auxiliary,initialDeltaMs))this.auxiliary=undefined;entry.auxiliaryActive=true;
    }
  }
  add(key:string,sequence:number,level:number,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);
    if(this.records.some(entry=>entry.key===key))throw Error('Unique equipment instance required');
    if(!Number.isInteger(sequence)||sequence<0||sequence>4294967295)throw new RangeError('Uint32 insertion sequence required');
    this.records.push({key,sequence,mainActive:false,auxiliaryActive:false});this.reconcile(level,initialDeltaMs);
  }
  remove(key:string,level:number,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);
    const index=this.records.findIndex(entry=>entry.key===key);if(index<0)return;
    const entry=this.records[index];
    // Both filtered(clear158) and no-copy bulk branches remove the same-ID
    // context here. Surviving active records do not reenter merely to restore it.
    if(entry.mainActive)this.main=undefined;
    if(entry.auxiliaryActive)this.auxiliary=undefined;
    this.records.splice(index,1);this.reconcile(level,initialDeltaMs);
  }
  refreshLevel(level:number,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);
    // Native level setter stops and reapplies only existing active contexts.
    // It does not recreate a context absent after a prior combine-wide removal.
    if(this.main)this.enterMain(this.main.sourceKey,level,initialDeltaMs);
    if(this.auxiliary){this.auxiliary=this.context(this.auxiliary.combineId,this.auxiliary.sourceKey,level);if(!this.advanceContext(this.auxiliary,initialDeltaMs))this.auxiliary=undefined;}
  }
  private validateDelta(deltaMs:number){if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647)throw new RangeError('Nonnegative signed32 Action delta required');}
  advanceActions(deltaMs:number){
    this.validateDelta(deltaMs);let expired=false;
    // AGE clamps the final update to the finite sentinel, then stops on >length.
    // Leave phase2 has no function58 request. Active item flags do not reenter.
    if(this.main&&!this.advanceContext(this.main,deltaMs)){this.main=undefined;expired=true;}
    if(this.auxiliary&&!this.advanceContext(this.auxiliary,deltaMs)){this.auxiliary=undefined;expired=true;}
    return expired;
  }
  empty(){return this.records.length===0;}
  flatPenetration(){return(this.main?.saved114??0)+(this.auxiliary?.saved114??0);}
  inspect(){return{flat8:this.flatPenetration(),staticFlags158:0 as const,
    records:this.records.map(entry=>({...entry})),main:this.main?{...this.main}:null,auxiliary:this.auxiliary?{...this.auxiliary}:null};}
}
