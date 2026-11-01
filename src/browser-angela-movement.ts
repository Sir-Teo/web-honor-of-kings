import {BROWSER_ANGELA_MOVEMENT_PROFILE as P} from './browser-angela-movement-profile';
type Effect={ownLayers:number;currentMs:number;entered:boolean;savedApplied114:number};
function delta(value:number){
 if(!Number.isInteger(value)||value<0||value>2147480647)throw new RangeError('Bounded nonnegative integer Action delta required');return value;
}
/** Selected ordinary142901 self effect. A replacement stops the old eligible
 * context synchronously before the new immediate child receives its full frame.
 * This owns only its saved additive contribution; target marks and other
 * property contributions are separate. Source runtime admissions are in P. */
export class BrowserAngelaMovement {
 private effect:Effect|null=null;
 private percent64=0;
 private entries=0;private leaves=0;private replacements=0;private applications=0;
 readonly ownerLifeId:string;
 constructor(ownerLifeId:string){if(!ownerLifeId)throw new RangeError('Stable source owner life required');this.ownerLifeId=ownerLifeId;}
 apply(fullFrameDeltaMs:number){
  delta(fullFrameDeltaMs);
  const ownLayers=this.effect?Math.min(P.maxOwnLayers,this.effect.ownLayers+1):1;
  if(this.effect){this.replacements++;this.stop();}
  this.effect={ownLayers,currentMs:0,entered:false,savedApplied114:0};this.applications++;
  // Immediate-execute1 uses the whole current frame, not parent overshoot.
  // A zero initialization update waits for the first positive Duration entry.
  this.advance(fullFrameDeltaMs);
 }
 advance(deltaMs:number){
  delta(deltaMs);const effect=this.effect;if(!effect)return;
  const requestedMs=effect.currentMs+deltaMs;
  if(!effect.entered&&requestedMs>0){
   effect.entered=true;effect.savedApplied114=P.basisPointsPerOwnLayer*effect.ownLayers;
   this.percent64=(this.percent64+effect.savedApplied114)|0;this.entries++;
  }
  effect.currentMs=Math.min(requestedMs,P.durationMs);
  // A fresh whole skip enters then leaves. Equality stays eligible; source
  // immediate-stop1 and depth0 deliver one own Leave on strict crossing.
  if(requestedMs>P.durationMs)this.stop();
 }
 stop(){
  const effect=this.effect;if(!effect)return;
  if(effect.entered){this.percent64=(this.percent64-effect.savedApplied114)|0;this.leaves++;}
  this.effect=null;
 }
 movementPercentBasisPoints(){return this.percent64;}
 inspect(){return{ownerLifeId:this.ownerLifeId,effect:this.effect?{...this.effect}:null,percent64:this.percent64,
  applications:this.applications,replacements:this.replacements,entries:this.entries,leaves:this.leaves};}
}
