import {BROWSER_SAVANT_WRATH_PROFILE as P} from './browser-savant-wrath-profile';
interface Item {key:string;sequence:number;active:boolean}
interface Effect {currentMs:number;entered:boolean;stopRequested:boolean}
/** Ordinary self-owner, cleared flags, unchanged literal Param3 and neutral
 * observers. Group1232 preserves its active same-combine record; entry and
 * Leave are deferred to the browser's shared Action/stop boundaries. */
export class BrowserSavantWrath {
  private items:Item[]=[];
  private effects:Effect[]=[];
  private nextSequence=0;
  private final68=0;
  constructor(ordinarySelfOwnerAndUnchangedParameters:true){if(ordinarySelfOwnerAndUnchangedParameters!==true)throw Error('Ordinary Savant owner and unchanged parameters required');}
  private reconcile(){
    let selected:Item|undefined;
    for(const item of this.items)if(!selected||item.active&&!selected.active||item.active===selected.active&&item.sequence>=selected.sequence)selected=item;
    if(selected&&!selected.active){selected.active=true;this.effects.push({currentMs:0,entered:false,stopRequested:false});}
  }
  add(key:string){
    if(this.items.some(item=>item.key===key))throw Error('Unique equipment instance required');
    // Relative browser item history, not the native global effect counter.
    this.items.push({key,sequence:this.nextSequence,active:false});this.nextSequence=(this.nextSequence+1)>>>0;this.reconcile();
  }
  remove(key:string){
    const index=this.items.findIndex(item=>item.key===key);if(index<0)return;
    if(this.items[index].active)for(const effect of this.effects)effect.stopRequested=true;
    this.items.splice(index,1);this.reconcile();
  }
  advanceActions(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647)throw new RangeError('Nonnegative signed32 Action delta required');
    let changed=false;
    for(const effect of this.effects){
      if(effect.stopRequested)continue;
      const requested=effect.currentMs+deltaMs;effect.currentMs=Math.min(requested,P.actionDurationMs);
      if(!effect.entered&&effect.currentMs>0){effect.entered=true;this.final68=(this.final68+P.amount)|0;changed=true;}
      if(requested>P.actionDurationMs)effect.stopRequested=true;
    }
    return changed;
  }
  flushStops(){
    let retained=0,changed=false;
    for(const effect of this.effects){if(effect.stopRequested){if(effect.entered){this.final68=(this.final68-P.amount)|0;changed=true;}}else this.effects[retained++]=effect;}
    this.effects.length=retained;return changed;
  }
  finalRatio68(){return this.final68;}
  empty(){return !this.items.length&&!this.effects.length;}
  inspect(){return{finalRatio68:this.final68,items:this.items.map(item=>({...item})),effects:this.effects.map(effect=>({...effect}))};}
}
