/** Selected ordinary A4 direct Tick tracks only; no movement/predicate publication. */
export {NATIVE_ARTHUR_DIRECT_TRACK_LIFECYCLE_SOURCE} from './native-arthur-direct-track-lifecycle-profile';
export interface NativeArthurDirectTickState {current:number;previous:number;starts:0|1;active:boolean;finished:boolean}
export interface NativeArthurDirectTrackState {rootMs:number;tracks:Record<32|33|34,NativeArthurDirectTickState>}
export interface NativeArthurDirectTrackAdmission {
 actualOriginalForwardPassAndEffectiveActionDelta:true;
 actualPublishedPredicateResults:true;
 ordinaryEnabledTracksNoExpressionOrFlagOverrides:true;
 dirtyResultsAndNoReentrantCallbacksOrExternalTrackReset:true;
}
export function createNativeArthurDirectTrackState():NativeArthurDirectTrackState {
 const fresh=():NativeArthurDirectTickState=>({current:0,previous:0,starts:0,active:false,finished:false});
 return {rootMs:0,tracks:{32:fresh(),33:fresh(),34:fresh()}};
}
function integer(v:number){if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative signed32 clock required');}
/** Source result31 already includes its upstream Move12-controlled publication.
 * Never replace the actual retained result-table value with a new conjunction.
 * A started track continues even if its predicate later becomes false. */
export function advanceNativeArthurDirectTracksPrepared(previous:NativeArthurDirectTrackState,input:{rootMs:number;effectiveActionDeltaMs:number;sourceType29Result:boolean;targetType30Result:boolean;distance31Result:boolean},admission:NativeArthurDirectTrackAdmission){
 for(const v of [admission.actualOriginalForwardPassAndEffectiveActionDelta,admission.actualPublishedPredicateResults,admission.ordinaryEnabledTracksNoExpressionOrFlagOverrides,admission.dirtyResultsAndNoReentrantCallbacksOrExternalTrackReset])if(v!==true)throw new RangeError('Prepared source traversal admission required');
 integer(previous.rootMs);integer(input.rootMs);integer(input.effectiveActionDeltaMs);
 if(previous.rootMs>1200||input.rootMs>1200||input.rootMs<previous.rootMs)throw new RangeError('Monotonic clamped A4 root0..1200 required');
 for(const v of [input.sourceType29Result,input.targetType30Result,input.distance31Result])if(typeof v!=='boolean')throw new RangeError('Actual published boolean required');
 const nextState:NativeArthurDirectTrackState={rootMs:input.rootMs,tracks:{...previous.tracks}};
 const requests:Array<{track:32|33|34;localMs:number;targetCombines:readonly number[]}>=[];
 for(const track of [32,33,34] as const){
  const s={...previous.tracks[track]};integer(s.current);integer(s.previous);
  if((s.starts!==0&&s.starts!==1)||typeof s.active!=='boolean'||typeof s.finished!=='boolean'||(s.active&&s.finished)||(s.starts===0&&(s.active||s.finished||s.current!==0||s.previous!==0)))throw new RangeError('Ordinary selected direct track state required');
  nextState.tracks[track]=s;
  if(s.finished)continue;
  const predicate=input.distance31Result&&(track===34||(input.sourceType29Result&&input.targetType30Result));
  if(!s.active&&s.starts===0&&predicate){s.current=0;s.previous=0;s.active=true;s.starts=1;}
  if(!s.active)continue;
  const now=s.current+input.effectiveActionDeltaMs;integer(now);s.previous=s.current;s.current=now;
  if(now>0){
   requests.push({track,localMs:now,targetCombines:track===32?[166190]:track===33?[166120]:[166101,166100]});
   s.active=false;s.finished=true;
  }
 }
 return {nextState,requests};
}
