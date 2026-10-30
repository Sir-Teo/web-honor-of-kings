/** Ordinary A4 upstream predicate Tick tracks, not the movement/distance bodies. */
import type {NativeArthurDirectTickState} from './native-arthur-direct-track-lifecycle';
export {NATIVE_ARTHUR_PREDICATE_LIFECYCLE_SOURCE} from './native-arthur-predicate-lifecycle-profile';
export interface NativeArthurPredicateState {rootMs:number;tracks:Record<29|30|31,NativeArthurDirectTickState>;published:Record<29|30|31,boolean>}
export interface NativeArthurPredicateAdmission {
 actualOriginalForwardPassAndEffectiveActionDelta:true;
 actualMove12ResultPublishedBeforePredicates:true;
 selectedPredicateTemplatesAreTickConditions:true;
 actualComputedResultsAndValidWrapperPublication:true;
 ordinaryFlagsDirtyResultsNoReentrantMutationOrExternalReset:true;
}
export function createNativeArthurPredicateState():NativeArthurPredicateState {
 const fresh=():NativeArthurDirectTickState=>({current:0,previous:0,starts:0,active:false,finished:false});
 return {rootMs:0,tracks:{29:fresh(),30:fresh(),31:fresh()},published:{29:false,30:false,31:false}};
}
function integer(v:number){if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative signed32 clock required');}
/** Move12 opens these Tick tracks once. Computed predicates are sampled only
 * on their positive Tick entry, retained in the native result table thereafter.
 * A zero-delta activation remains active if Move12 later becomes false. */
export function advanceNativeArthurPredicatesPrepared(previous:NativeArthurPredicateState,input:{rootMs:number;effectiveActionDeltaMs:number;move12Result:boolean;computedSourceType29Result:boolean;computedTargetType30Result:boolean;computedDistance31Result:boolean},admission:NativeArthurPredicateAdmission){
 for(const v of [admission.actualOriginalForwardPassAndEffectiveActionDelta,admission.actualMove12ResultPublishedBeforePredicates,admission.selectedPredicateTemplatesAreTickConditions,admission.actualComputedResultsAndValidWrapperPublication,admission.ordinaryFlagsDirtyResultsNoReentrantMutationOrExternalReset])if(v!==true)throw new RangeError('Prepared selected native predicate lifecycle required');
 integer(previous.rootMs);integer(input.rootMs);integer(input.effectiveActionDeltaMs);
 if(previous.rootMs>1200||input.rootMs>1200||input.rootMs<previous.rootMs)throw new RangeError('Monotonic clamped A4 root0..1200 required');
 for(const v of [input.move12Result,input.computedSourceType29Result,input.computedTargetType30Result,input.computedDistance31Result])if(typeof v!=='boolean')throw new RangeError('Actual predicate boolean required');
 const nextState:NativeArthurPredicateState={rootMs:input.rootMs,tracks:{...previous.tracks},published:{...previous.published}};
 const publications:Array<{track:29|30|31;value:boolean;localMs:number}>=[];
 const computed={29:input.computedSourceType29Result,30:input.computedTargetType30Result,31:input.computedDistance31Result};
 for(const track of [29,30,31]as const){
  const s={...previous.tracks[track]};integer(s.current);integer(s.previous);
  if(typeof previous.published[track]!=='boolean'||(s.starts!==0&&s.starts!==1)||typeof s.active!=='boolean'||typeof s.finished!=='boolean'||(s.active&&s.finished)||(s.starts===0&&(s.active||s.finished||s.current!==0||s.previous!==0)))throw new RangeError('Ordinary selected predicate state required');
  nextState.tracks[track]=s;if(s.finished)continue;
  if(!s.active&&s.starts===0&&input.move12Result){s.active=true;s.starts=1;s.current=0;s.previous=0;}
  if(!s.active)continue;
  const now=s.current+input.effectiveActionDeltaMs;integer(now);s.previous=s.current;s.current=now;
  if(now>0){s.active=false;s.finished=true;nextState.published[track]=computed[track];publications.push({track,value:computed[track],localMs:now});}
 }
 return {nextState,publications,directInput:{rootMs:input.rootMs,effectiveActionDeltaMs:input.effectiveActionDeltaMs,sourceType29Result:nextState.published[29],targetType30Result:nextState.published[30],distance31Result:nextState.published[31]}};
}
