import {BROWSER_RESISTANCE_BOOTS_PROFILE as P} from './browser-resistance-boots-profile';
interface Item {key:string;sequence:number;active:boolean}
interface Effect {currentMs:number;entered:boolean;stopRequested:boolean}
/** Ordinary non178 owner, cleared static flags, no mutating observers.
 * Group1422 preserves the active same-combine record. Both startup and Stop
 * are deferred; an entered contribution survives until the shared stop drain. */
export class BrowserResistanceBoots {
  private items:Item[]=[];
  private effects:Effect[]=[];
  private flat17=0;
  constructor(ordinaryNon178ClearedFlags:true){if(ordinaryNon178ClearedFlags!==true)throw Error('Ordinary non178 equipment admission required');}
  private reconcile(){
    let selected:Item|undefined;
    for(const item of this.items)if(!selected||item.active&&!selected.active||item.active===selected.active&&item.sequence>=selected.sequence)selected=item;
    if(selected&&!selected.active){
      for(const effect of this.effects)effect.stopRequested=true;
      this.effects.push({currentMs:0,entered:false,stopRequested:false});selected.active=true;
    }
  }
  add(key:string,sequence:number){
    if(this.items.some(item=>item.key===key)||!Number.isInteger(sequence)||sequence<0||sequence>4294967295)throw new RangeError('Unique item and uint32 sequence required');
    this.items.push({key,sequence,active:false});this.reconcile();
  }
  remove(key:string){
    const index=this.items.findIndex(item=>item.key===key);if(index<0)return;
    if(this.items[index].active)for(const effect of this.effects)effect.stopRequested=true;
    this.items.splice(index,1);this.reconcile();
  }
  advanceActions(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded integer Action delta required');
    for(const effect of this.effects){
      if(effect.stopRequested)continue;
      const requested=effect.currentMs+deltaMs;effect.currentMs=Math.min(requested,P.actionDurationMs);
      if(!effect.entered&&effect.currentMs>0){effect.entered=true;this.flat17=(this.flat17+P.amount)|0;}
      if(requested>P.actionDurationMs)effect.stopRequested=true;
    }
  }
  flushStops(){
    let retained=0;
    for(const effect of this.effects){
      if(effect.stopRequested){if(effect.entered)this.flat17=(this.flat17-P.amount)|0;}
      else this.effects[retained++]=effect;
    }
    this.effects.length=retained;
  }
  controlReduction17(){return Math.min(P.cap,this.flat17);}
  empty(){return !this.items.length&&!this.effects.length;}
  inspect(){return{controlReduction17:this.controlReduction17(),flat17:this.flat17,items:this.items.map(item=>({...item})),effects:this.effects.map(effect=>({...effect}))};}
}
