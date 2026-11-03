import {nativeEternityCriticalConversionPrepared} from './native-eternity-critical';
import {BROWSER_ETERNITY_BLADE_PROFILE as P} from './browser-eternity-blade-profile';
interface Item {key:string;sequence:number;active:boolean}
interface Effect {sourceKey:string;functionType:57|101;currentMs:number;entered:boolean;stopRequested:boolean}
/** Ordinary self-owner, cleared flags, neutral observers, legacy911331 absent.
 * Both nonzero unique groups preserve the active same-combine item. Execute
 * and Stop are deferred. The browser drains stops before advancing Actions. */
export class BrowserEternityBlade {
  private items:Item[]=[];
  private effects:Effect[]=[];
  private nextSequence=0;
  private flat=0;
  private converters=0;
  private sourceRate=0;
  private converted=0;
  constructor(ordinarySelfOwnerAndLegacyEffectAbsent:true){if(ordinarySelfOwnerAndLegacyEffectAbsent!==true)throw Error('Ordinary Eternity owner and absent legacy911331 required');}
  private reconcile(){
    let selected:Item|undefined;
    for(const item of this.items)if(!selected||item.active&&!selected.active||item.active===selected.active&&item.sequence>=selected.sequence)selected=item;
    if(!selected||selected.active)return;
    selected.active=true;
    for(const functionType of [57,101] as const)this.effects.push({sourceKey:selected.key,functionType,currentMs:0,entered:false,stopRequested:false});
  }
  add(key:string){
    if(this.items.some(item=>item.key===key))throw Error('Unique equipment instance required');
    // Browser insertion history counts only this item's two matched groups;
    // it does not reconstruct the native global equipment effect counter.
    this.items.push({key,sequence:this.nextSequence,active:false});this.nextSequence=(this.nextSequence+1)>>>0;this.reconcile();
  }
  remove(key:string){
    const index=this.items.findIndex(item=>item.key===key);if(index<0)return;
    if(this.items[index].active)for(const effect of this.effects)effect.stopRequested=true;
    this.items.splice(index,1);this.reconcile();
  }
  advanceActions(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647)throw new RangeError('Nonnegative signed32 Action delta required');
    for(const effect of this.effects){
      if(effect.stopRequested)continue;
      const requested=effect.currentMs+deltaMs;effect.currentMs=Math.min(requested,P.actionDurationMs);
      if(!effect.entered&&effect.currentMs>0){
        effect.entered=true;
        if(effect.functionType===57)this.flat=(this.flat+P.flatCriticalEffect)|0;
        else{this.converters++;this.refreshConversion();}
      }
      if(requested>P.actionDurationMs)effect.stopRequested=true;
    }
  }
  private refreshConversion(){this.converted=this.converters>0?nativeEternityCriticalConversionPrepared(this.sourceRate,P.conversionCoefficient,P.conversionCap):0;}
  sourceRateChanged(rate:number){if(!Number.isInteger(rate)||rate< -2147483648||rate>2147483647)throw new RangeError('Signed32 critical rate required');this.sourceRate=rate;this.refreshConversion();}
  flushStops(){
    let retained=0;
    for(const effect of this.effects){
      if(!effect.stopRequested){this.effects[retained++]=effect;continue;}
      if(effect.entered){if(effect.functionType===57)this.flat=(this.flat-P.flatCriticalEffect)|0;else{this.converters--;this.refreshConversion();}}
    }
    this.effects.length=retained;
  }
  flat58(){return this.flat;}
  conversionActive(){return this.converters>0;}
  convertedEffect(){return this.converted;}
  empty(){return !this.items.length&&!this.effects.length;}
  inspect(){return{flat58:this.flat58(),conversionActive:this.conversionActive(),sourceRate:this.sourceRate,convertedEffect:this.converted,items:this.items.map(item=>({...item})),effects:this.effects.map(effect=>({...effect}))};}
}
