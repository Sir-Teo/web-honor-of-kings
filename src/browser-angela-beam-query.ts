import {BROWSER_ANGELA_BEAM_QUERY_PROFILE as P} from './browser-angela-beam-query-profile';
export type AngelaBeamTrack=28|29;
interface QueryState {first:boolean;previousRelativeMs:number;accumulatorMs:number;workerInvoked:boolean;acceptedFlag:boolean;history:Map<number,{count:number;lastRelativeMs:number}>}
const START=P.startMs,END=P.endMs,INTERVAL=P.intervalMs;
/** Selected unchanged ordinary pair of HitTriggerDuration components. Caller
 * supplies the shared integer ROOT Action time and independently admitted
 * component eligibility. Category, geometry, dispatch and child lifetime are
 * separate consumers. No candidate32 cap is inferred from other skills. */
export class BrowserAngelaBeamQuery {
 private currentRootMs=0;
 private ended=false;
 private tracks=new Map<AngelaBeamTrack,QueryState>([28,29].map(id=>[id as AngelaBeamTrack,{first:true,previousRelativeMs:0,accumulatorMs:0,workerInvoked:false,acceptedFlag:false,history:new Map()}]));
 advance(rootMs:number,eligible:Readonly<Record<AngelaBeamTrack,boolean>>={28:true,29:true}){
  if(!Number.isInteger(rootMs)||rootMs<this.currentRootMs||rootMs>P.rootEndMs||typeof eligible[28]!=='boolean'||typeof eligible[29]!=='boolean')throw new RangeError('Monotonic prepared root Action time required');
  this.currentRootMs=rootMs;const queries:AngelaBeamTrack[]=[];
  for(const s of this.tracks.values())s.workerInvoked=false;
  if(this.ended)return queries;
  if(rootMs>END){this.ended=true;return queries;}
  if(rootMs<START)return queries;
  const relative=rootMs-START;
  for(const id of [28,29]as const){
   const s=this.tracks.get(id)!;if(!eligible[id])continue;s.acceptedFlag=false;
   let invoke=s.first;
   if(!s.first){s.accumulatorMs=(s.accumulatorMs+relative-s.previousRelativeMs)|0;invoke=s.accumulatorMs>=INTERVAL;if(invoke)s.accumulatorMs-=INTERVAL;}
   s.first=false;s.previousRelativeMs=relative;s.workerInvoked=invoke;if(invoke)queries.push(id);
  }
  return queries;
 }
 /** Raw unsigned actor ID word, supplied by the caller after all
  * pre-dispatch gates. This is an accepted-effect count, not an HP hit count. */
 acceptCandidate(track:AngelaBeamTrack,actorId:number){
  const s=this.tracks.get(track);if(!s||!Number.isInteger(actorId)||actorId<0||actorId>0xffffffff)throw new RangeError('Prepared component and raw unsigned actor ID word required');
  if(this.ended||!s.workerInvoked)return false;
  const relative=this.currentRootMs-START,old=s.history.get(actorId);
  if(old&&((relative-old.lastRelativeMs)|0)<=P.perTargetIntervalMs)return false;
  s.history.set(actorId,{count:(old?.count??0)+1,lastRelativeMs:relative});s.acceptedFlag=true;return true;
 }
 stop(){this.ended=true;for(const s of this.tracks.values())s.workerInvoked=false;}
 inspect(){return{rootMs:this.currentRootMs,ended:this.ended,tracks:[...this.tracks].map(([track,s])=>({track,first:s.first,previousRelativeMs:s.previousRelativeMs,accumulatorMs:s.accumulatorMs,workerInvoked:s.workerInvoked,acceptedFlag:s.acceptedFlag,
  accepted:[...s.history].map(([actorId,h])=>({actorId,count:h.count,lastRelativeMs:h.lastRelativeMs}))}))};}
}
