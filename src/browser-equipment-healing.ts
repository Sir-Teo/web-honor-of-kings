interface Effect {combineId:911301|911303;sourceId:number;currentMs:number;entered:boolean;stopRequested:boolean}
/** Selected rule4/max1 children. Replacement queues the old Leave; each fresh
 * Action gets the full current-frame delta. Contributions survive until drain.
 * Browser policy: source death/sale retains the already applied target effect. */
export class BrowserEquipmentHealing {
  private effects:Effect[]=[];
  private percent64=0;
  constructor(readonly ownerLifeId:string){}
  request(combineId:911301|911303,sourceId:number,deltaMs:number){
    for(const effect of this.effects)if(effect.combineId===combineId)effect.stopRequested=true;
    const effect:Effect={combineId,sourceId,currentMs:0,entered:false,stopRequested:false};
    this.effects.push(effect);this.step(effect,deltaMs);
  }
  private step(effect:Effect,deltaMs:number){
    if(effect.stopRequested)return;
    const requested=effect.currentMs+deltaMs;
    if(!effect.entered&&requested>0){effect.entered=true;this.percent64=(this.percent64-3500)|0;}
    effect.currentMs=Math.min(2500,requested);
    if(requested>2500)effect.stopRequested=true;
  }
  advance(deltaMs:number){for(const effect of this.effects)this.step(effect,deltaMs);}
  requestOwnerLoss(){for(const effect of this.effects)effect.stopRequested=true;}
  flushStops(){
    let retained=0;
    for(const effect of this.effects){
      if(effect.stopRequested){if(effect.entered)this.percent64=(this.percent64+3500)|0;}
      else this.effects[retained++]=effect;
    }
    this.effects.length=retained;
  }
  empty(){return this.effects.length===0;}
  healingPercent64(){return this.percent64;}
  inspect(){return{ownerLifeId:this.ownerLifeId,percent64:this.percent64,effects:this.effects.map(effect=>({...effect}))};}
}
