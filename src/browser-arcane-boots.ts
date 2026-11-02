import {BROWSER_ARCANE_BOOTS_PROFILE as profile} from './browser-arcane-boots-profile';
interface RecordEntry {key:string;sequence:number;mainActive:boolean;auxiliaryActive:boolean}
interface Context {combineId:number;sourceKey:string;entryLevel:number;saved114:number}
/** Browser item-instance history; ordinary cleared Buff158/no flag mutation.
 * Effects use native group1424/group0 admission, rule4/max1 and immediate Stop.
 * Removal is combine-wide, not ownership of a per-purchase child handle. */
export class BrowserArcaneBoots {
  private records:RecordEntry[]=[];
  private main:Context|undefined;
  private auxiliary:Context|undefined;
  constructor(ordinaryClearedStaticFlags:true){if(ordinaryClearedStaticFlags!==true)throw Error('Explicit cleared static-flag branch required');}
  private context(combineId:number,key:string,level:number):Context{
    if(!Number.isInteger(level)||level<1)throw new RangeError('Positive source soul level required');
    const entryLevel=Math.min(level,profile.levelCap),index=entryLevel-1;
    return{combineId,sourceKey:key,entryLevel,saved114:combineId===profile.mainCombineId?
      profile.mainBase+profile.mainGrowth*index:Math.trunc(index/profile.auxiliaryDivisor)*profile.auxiliaryGrowth};
  }
  private reconcile(level:number){
    let selected:RecordEntry|undefined;
    for(const entry of this.records)if(!selected||entry.mainActive&&!selected.mainActive||
      entry.mainActive===selected.mainActive&&entry.sequence>=selected.sequence)selected=entry;
    for(const entry of this.records){
      if(entry!==selected&&entry.mainActive){this.main=undefined;entry.mainActive=false;}
    }
    if(selected&&!selected.mainActive){this.main=this.context(profile.mainCombineId,selected.key,level);selected.mainActive=true;}
    for(const entry of this.records)if(!entry.auxiliaryActive){
      // Group0 enables each record; same-ID rule4 replaces the prior context.
      this.auxiliary=this.context(profile.auxiliaryCombineId,entry.key,level);entry.auxiliaryActive=true;
    }
  }
  add(key:string,sequence:number,level:number){
    if(this.records.some(entry=>entry.key===key))throw Error('Unique equipment instance required');
    if(!Number.isInteger(sequence)||sequence<0||sequence>4294967295)throw new RangeError('Uint32 insertion sequence required');
    this.records.push({key,sequence,mainActive:false,auxiliaryActive:false});this.reconcile(level);
  }
  remove(key:string,level:number){
    const index=this.records.findIndex(entry=>entry.key===key);if(index<0)return;
    const entry=this.records[index];
    // Both filtered(clear158) and no-copy bulk branches remove the same-ID
    // context here. Surviving active records do not reenter merely to restore it.
    if(entry.mainActive)this.main=undefined;
    if(entry.auxiliaryActive)this.auxiliary=undefined;
    this.records.splice(index,1);this.reconcile(level);
  }
  refreshLevel(level:number){
    // Native level setter stops and reapplies only existing active contexts.
    // It does not recreate a context absent after a prior combine-wide removal.
    if(this.main)this.main=this.context(this.main.combineId,this.main.sourceKey,level);
    if(this.auxiliary)this.auxiliary=this.context(this.auxiliary.combineId,this.auxiliary.sourceKey,level);
  }
  empty(){return this.records.length===0;}
  flatPenetration(){return(this.main?.saved114??0)+(this.auxiliary?.saved114??0);}
  inspect(){return{flat8:this.flatPenetration(),staticFlags158:0 as const,
    records:this.records.map(entry=>({...entry})),main:this.main?{...this.main}:null,auxiliary:this.auxiliary?{...this.auxiliary}:null};}
}
