import {advanceNativeS2QueryClock,createNativeS2QueryClock,nativeS2RepeatRejected,type NativeS2QueryClock} from './native-angela-s2-collision';
import {nativeAngelaMode0SelectedIndicesPrepared} from './native-angela-mode0-selection';
import {BROWSER_ANGELA_AUXILIARY_PROFILE as P} from './browser-angela-auxiliary-profile';
export type AngelaPoolTrack=17|18;
type State={clock:NativeS2QueryClock;worker:boolean;stopped:boolean;history:Map<number,{acceptedCount:number;lastAcceptedRelativeMs:number}>};
/** Pair of admitted ordinary Duration component updates. The caller separately
 * owns fresh Duration entry, category/geometry, source vector formation and
 * accepted effect dispatch. No HP-derived acceptance or automatic refill. */
export class BrowserAngelaPoolQuery {
 private currentMs=0;private ended=false;
 private tracks=new Map<AngelaPoolTrack,State>(([17,18]as const).map(track=>[track,{clock:createNativeS2QueryClock(),worker:false,stopped:false,history:new Map()}]));
 advance(localMs:number,sourceBuff225416Layers=0,eligible:Readonly<Record<AngelaPoolTrack,boolean>>={17:true,18:true}){
  if(!Number.isInteger(localMs)||localMs<this.currentMs||localMs>2147483647||!Number.isInteger(sourceBuff225416Layers)||sourceBuff225416Layers<0||sourceBuff225416Layers>2147483647||typeof eligible[17]!=='boolean'||typeof eligible[18]!=='boolean')throw new RangeError('Monotonic pool time, source buff layers and explicit eligibility required');
  this.currentMs=localMs;const queries:AngelaPoolTrack[]=[];for(const state of this.tracks.values())state.worker=false;
  if(this.ended)return queries;
  if(localMs>P.pool.durationMs){this.stop();return queries;}
  // Selected aggregate source15 predicate, under ordinary other-gate admission.
  // StopTrack16 is permanent for this already-created18; absence cannot restart it.
  if(sourceBuff225416Layers>=1)this.tracks.get(18)!.stopped=true;
  for(const id of [17,18]as const){const state=this.tracks.get(id)!;if(state.stopped)continue;
   const result=advanceNativeS2QueryClock(state.clock,'pool',localMs,eligible[id]);state.clock=result.state;state.worker=result.workerInvoked;if(state.worker)queries.push(id);
  }
  return queries;
 }
 selectedIndices(track:AngelaPoolTrack,candidateCount:number,rangeSample:number|null){
  const state=this.tracks.get(track);if(!state||!state.worker||state.stopped||this.ended)return[];
  return nativeAngelaMode0SelectedIndicesPrepared(candidateCount,P.pool.candidateBudget,rangeSample,{unchangedMode0AndSourcePositiveBudget:true,suppliedVectorAndRangeSample:true,noDynamicSelectionOverrides:true});
 }
 acceptCandidate(track:AngelaPoolTrack,actorId:number){
  if(!Number.isInteger(actorId)||actorId<0||actorId>0xffffffff)throw new RangeError('Raw unsigned actor ID required');
  const state=this.tracks.get(track);if(!state||!state.worker||state.stopped||this.ended)return false;
  const previous=state.history.get(actorId)??{acceptedCount:0};if(nativeS2RepeatRejected('pool',this.currentMs,previous))return false;
  state.history.set(actorId,{acceptedCount:previous.acceptedCount+1,lastAcceptedRelativeMs:this.currentMs});return true;
 }
 stop(){this.ended=true;for(const state of this.tracks.values())state.worker=false;}
 inspect(){return{localMs:this.currentMs,ended:this.ended,tracks:[...this.tracks].map(([track,state])=>({track,...state.clock,worker:state.worker,stopped:state.stopped,accepted:[...state.history].map(([actorId,h])=>({actorId,...h}))}))};}
}
