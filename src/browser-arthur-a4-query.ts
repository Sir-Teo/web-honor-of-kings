import {nativeArthurA4QueryBranchPrepared,nativeArthurA4QueryBirthPrepared,nativeArthurA4DurationCallbacksPrepared,createNativeArthurA4QueryClock,advanceNativeArthurA4NormalQuery,nativeArthurA4RepeatRejectedPrepared,nativeArthurA4AcceptedCandidateRequestsPrepared} from './native-arthur-a4-query';
import {NATIVE_ARTHUR_QUERY_BOXES,type NativePoint3DRaw} from './native-arthur-box';
export interface BrowserArthurA4BirthPose{positionRaw:NativePoint3DRaw;forwardRaw:NativePoint3DRaw}
export interface BrowserArthurA4Box{
 branch:'chargedNoTarget'|'chargedValidTarget';centerRaw:NativePoint3DRaw;forwardRaw:NativePoint3DRaw;
 fullSizeRaw:NativePoint3DRaw;halfExtentsRaw:NativePoint3DRaw;boundRaw:number;
 policy:'frozen-unparented-birth-pose';
}
export interface BrowserArthurA4QuerySample{actionMs:number;relativeMs:number;box:Readonly<BrowserArthurA4Box>}
/** Provider admits actual source callbacks/defaults and physical birth pose in
 * initialized integer common cell0, without context1ea override. Candidate IDs
 * are already narrowphase/eligibility admitted and in an explicitly chosen
 * browser order. Their stable identity includes any necessary generation rule.
 * This contract does not assert native installed shapes or native broadphase. */
export interface BrowserArthurA4QueryProvider{
 physicalPoseAtBirth?():BrowserArthurA4BirthPose|null;
 acceptedCandidateIds?(sample:BrowserArthurA4QuerySample):readonly number[]|null;
}
export interface BrowserArthurA4QueryDispatch{targetId:number;combineId:166100|166101|166130;actionMs:number;queryRelativeMs:number}
export type BrowserArthurA4QueryDiagnostic=
 |{kind:'object-born';actionMs:number;box:BrowserArthurA4Box}
 |{kind:'query-entered'|'query-left'|'object-ended';actionMs:number}
 |{kind:'normal-query';actionMs:number;relativeMs:number;workerInvoked:boolean;providedCandidates:number;acceptedTargets:number;budget:32}
 |{kind:'unsupported';actionMs:number;reason:'fresh-query-window-skipped'|'fresh-object-window-skipped'|'birth-pose-unknown'|'candidates-unknown'};
export interface BrowserArthurA4QueryResult{status:'ok'|'unsupported';dispatches:BrowserArthurA4QueryDispatch[];diagnostics:BrowserArthurA4QueryDiagnostic[];box:BrowserArthurA4Box|null}
const clonePoint=(p:NativePoint3DRaw)=>({x:p.x,y:p.y,z:p.z});
const cloneBox=(b:BrowserArthurA4Box):BrowserArthurA4Box=>({...b,centerRaw:clonePoint(b.centerRaw),forwardRaw:clonePoint(b.forwardRaw),fullSizeRaw:clonePoint(b.fullSizeRaw),halfExtentsRaw:clonePoint(b.halfExtentsRaw)});
const clockGuard={originalA4DurationReceiverFixed1000:true,actualNormalUpdateInsideTrack18:true,entryExitDispatchHandledSeparately:true}as const;
/** One A4 root action. Clock is actual clamped root age, not a delta or render
 * clock. Frozen unparented birth pose and first32 distinct eligible IDs in
 * provider order are explicit browser policies. Unknown provider and whole
 * fresh-window skips return unsupported without committing state. No HP or
 * child action startup occurs here. Early cancellation belongs to the caller. */
export class BrowserArthurA4Query{
 private previousMs=0;
 private objectActive=false;
 private objectEnded=false;
 private queryActive=false;
 private queryEnded=false;
 private box:BrowserArthurA4Box|null=null;
 private clock=createNativeArthurA4QueryClock();
 private history=new Map<number,{acceptedCount:number;lastAcceptedRelativeMs:number}>();
 private busy=false;
 private constructor(private readonly storedCondition0:boolean){nativeArthurA4QueryBranchPrepared(storedCondition0,true);}
 static create(storedCondition0:boolean){return new BrowserArthurA4Query(storedCondition0);}
 advance(actualClampedRootMs:number,provider:BrowserArthurA4QueryProvider={}):BrowserArthurA4QueryResult{
  if(this.busy)throw new Error('Reentrant A4 query provider is outside this composition');
  const now=actualClampedRootMs;if(!Number.isInteger(now)||now<0||now>1200||now<this.previousMs)throw new RangeError('Monotonic actual clamped A4 clock0..1200 required');
  this.busy=true;
  try{
   const unsupported=(reason:Extract<BrowserArthurA4QueryDiagnostic,{kind:'unsupported'}>['reason']):BrowserArthurA4QueryResult=>({status:'unsupported',dispatches:[],diagnostics:[{kind:'unsupported',actionMs:now,reason}],box:this.box?cloneBox(this.box):null});
   if(!this.box&&!this.objectEnded&&now>800)return unsupported('fresh-object-window-skipped');
   if(!this.queryActive&&!this.queryEnded&&now>600)return unsupported('fresh-query-window-skipped');
   const object=this.objectEnded?null:nativeArthurA4DurationCallbacksPrepared('object',now,this.objectActive?this.previousMs:0,this.objectActive,true);
   const query=this.queryEnded?null:nativeArthurA4DurationCallbacksPrepared('query',now,this.queryActive?this.previousMs:0,this.queryActive,true);
   let nextBox=this.box;
   if(object?.enter){
    const pose=provider.physicalPoseAtBirth?.();if(!pose)return unsupported('birth-pose-unknown');
    const born=nativeArthurA4QueryBirthPrepared(this.storedCondition0,pose.positionRaw,pose.forwardRaw,{actualStoredOriginalTrack0Result:true,actualActionActor0PhysicalPoseAtEnter:true,ordinaryObjectSpace0AndNoContext1eaOverride:true,integerCommonCellZero:true});
    const p=NATIVE_ARTHUR_QUERY_BOXES[born.branch];nextBox={branch:born.branch,centerRaw:clonePoint(born.position),forwardRaw:clonePoint(pose.forwardRaw),fullSizeRaw:clonePoint(p.fullSizeRaw),halfExtentsRaw:clonePoint(p.halfExtentsRaw),boundRaw:p.boundRaw,policy:'frozen-unparented-birth-pose'};
   }
   let nextClock=this.clock;let ids:readonly number[]=[];let worker=false;
   if(query?.updateRelativeMs!==undefined){
    if(!nextBox)throw new Error('Admitted A4 normal query requires its born object');
    const r=advanceNativeArthurA4NormalQuery(this.clock,now,true,clockGuard);nextClock=r.state;worker=r.workerInvoked;
    if(worker){
     const supplied=provider.acceptedCandidateIds?.({actionMs:now,relativeMs:query.updateRelativeMs,box:cloneBox(nextBox)});
     if(supplied===null||supplied===undefined)return unsupported('candidates-unknown');
     if(!Array.isArray(supplied))throw new RangeError('Explicit prepared candidate ID array required');
     for(const id of supplied)if(!Number.isSafeInteger(id)||id<1||id>4294967295)throw new RangeError('Stable positive uint32 prepared candidate IDs required');
     ids=[...supplied];
    }
   }
   const dispatches:BrowserArthurA4QueryDispatch[]=[],diagnostics:BrowserArthurA4QueryDiagnostic[]=[];
   // Commit only after all provider data has been admitted; failed providers
   // cannot leave a partial birth/query or spend target history.
   this.box=nextBox;this.clock=nextClock;
   if(object?.enter&&nextBox)diagnostics.push({kind:'object-born',actionMs:now,box:cloneBox(nextBox)});
   if(query?.enter)diagnostics.push({kind:'query-entered',actionMs:now});
   let accepted=0;
   if(worker&&query?.updateRelativeMs!==undefined){
    const relative=query.updateRelativeMs;
    for(const id of ids){
     if(accepted>=32)break;
     if(nativeArthurA4RepeatRejectedPrepared(relative,this.history.get(id)??{acceptedCount:0},true))continue;
     this.history.set(id,{acceptedCount:(this.history.get(id)?.acceptedCount??0)+1,lastAcceptedRelativeMs:relative});accepted++;
     for(const combineId of nativeArthurA4AcceptedCandidateRequestsPrepared(true))dispatches.push({targetId:id,combineId,actionMs:now,queryRelativeMs:relative});
    }
   }
   if(query?.updateRelativeMs!==undefined)diagnostics.push({kind:'normal-query',actionMs:now,relativeMs:query.updateRelativeMs,workerInvoked:worker,providedCandidates:ids.length,acceptedTargets:accepted,budget:32});
   if(query?.leave){this.queryEnded=true;diagnostics.push({kind:'query-left',actionMs:now});}
   if(object?.leave){this.objectEnded=true;diagnostics.push({kind:'object-ended',actionMs:now});}
   if(query)this.queryActive=query.active;if(object)this.objectActive=object.active;
   this.previousMs=now;return{status:'ok',dispatches,diagnostics,box:this.box?cloneBox(this.box):null};
  }finally{this.busy=false;}
 }
 inspect(){return{storedCondition0:this.storedCondition0,actionMs:this.previousMs,objectActive:this.objectActive,objectEnded:this.objectEnded,queryActive:this.queryActive,queryEnded:this.queryEnded,box:this.box?cloneBox(this.box):null,clock:{...this.clock},acceptedHistory:[...this.history].map(([targetId,h])=>({targetId,...h}))};}
}
export const createBrowserArthurA4Query=(storedCondition0:boolean)=>BrowserArthurA4Query.create(storedCondition0);
