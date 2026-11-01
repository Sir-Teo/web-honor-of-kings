import {ARTHUR_SPIN_CONTROL_PROFILE as P} from './native-arthur-s2-hit-reaction-profile';
import {nativeArthurChargedTypePredicatesPrepared,type NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
export {ARTHUR_SPIN_CONTROL_SOURCE} from './native-arthur-s2-hit-reaction-profile';

/** The retained S2E1 and S1E1 typed filter records are identical. Categories
 * still require the source actor/controller/static-row classification. */
export function arthurSpinControlEligible(category:NativeArthurPreparedTargetCategory){
  return nativeArthurChargedTypePredicatesPrepared(category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,
    sourceDefaultAggregateContextAndLiteralFlags:true}).basePacketControlFilter;
}
/** Selected nominal500ms S2E1 restriction, sharing its hurt Action's birth
 * delta. Strict crossing queues Leave; Actor updates do not advance this clock. */
export class BrowserArthurSpinControl{
  private currentMs=0;
  private entered=false;
  private stopRequested=false;
  private disposed=false;
  constructor(readonly ownerLifeId:string,deltaMs:number){
    if(!ownerLifeId)throw new RangeError('Stable target life required');this.advance(deltaMs);
  }
  advance(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded integer Action delta required');
    if(this.stopRequested)return;
    const requested=this.currentMs+deltaMs;
    if(requested>0)this.entered=true;
    this.currentMs=Math.min(requested,P.durationMs);if(requested>P.durationMs)this.stopRequested=true;
  }
  requestStop(){this.stopRequested=true;}
  flushStops(){if(!this.stopRequested||this.disposed)return false;this.entered=false;this.disposed=true;return true;}
  blocksAbilities(){return this.entered;}
  inspect(){return{currentMs:this.currentMs,entered:this.entered,stopRequested:this.stopRequested,remainingActionMs:P.durationMs-this.currentMs};}
}
