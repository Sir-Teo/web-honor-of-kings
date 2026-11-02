import {ARTHUR_SPIN_CONTROL_PROFILE as P} from './native-arthur-s2-hit-reaction-profile';
import {nativeArthurChargedTypePredicatesPrepared,type NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
import {BrowserHitControl} from './browser-hit-control';
export {ARTHUR_SPIN_CONTROL_SOURCE} from './native-arthur-s2-hit-reaction-profile';

/** The retained S2E1 and S1E1 typed filter records are identical. Categories
 * still require the source actor/controller/static-row classification. */
export function arthurSpinControlEligible(category:NativeArthurPreparedTargetCategory){
  return nativeArthurChargedTypePredicatesPrepared(category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,
    sourceDefaultAggregateContextAndLiteralFlags:true}).basePacketControlFilter;
}
/** Selected nominal500ms S2E1 restriction, sharing its hurt Action's birth
 * delta. Strict crossing queues Leave; Actor updates do not advance this clock. */
export class BrowserArthurSpinControl extends BrowserHitControl{
  constructor(ownerLifeId:string,deltaMs:number,beforeEnter?:()=>void){super(ownerLifeId,deltaMs,P.durationMs,beforeEnter);}
}
