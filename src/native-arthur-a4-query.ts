import {NATIVE_ARTHUR_A4_QUERY_SOURCE as P} from './native-arthur-a4-query-profile';
import {nativeArthurQueryBirthPrepared,type NativePoint3DRaw} from './native-arthur-box';
export {NATIVE_ARTHUR_A4_QUERY_SOURCE} from './native-arthur-a4-query-profile';
const int=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 required');return n;};
/** Original actor1 lookup, with no optional template/parameter override and
 * constructor inversion=false. Source action result is subsequently stored. */
export function nativeArthurA4TargetNullPrepared(handle:{pointerPresent:boolean;generationMatches:boolean},originalActor1LookupAndDefaultInvertFalse:true){
 if(originalActor1LookupAndDefaultInvertFalse!==true||typeof handle.pointerPresent!=='boolean'||typeof handle.generationMatches!=='boolean')throw new RangeError('Actual original actor1 handle validity required');
 return !handle.pointerPresent||!handle.generationMatches;
}
/** Uses stored track0 result, not a fresh range or target-selection test. */
export function nativeArthurA4QueryBranchPrepared(storedCondition0:boolean,actualStoredOriginalTrack0Result:true){
 if(typeof storedCondition0!=='boolean'||actualStoredOriginalTrack0Result!==true)throw new RangeError('Stored A4 track0 result required');
 return storedCondition0?'chargedNoTarget' as const:'chargedValidTarget' as const;
}
export function nativeArthurA4QueryBirthPrepared(storedCondition0:boolean,position:NativePoint3DRaw,forward:NativePoint3DRaw,g:{actualStoredOriginalTrack0Result:true;actualActionActor0PhysicalPoseAtEnter:true;ordinaryObjectSpace0AndNoContext1eaOverride:true;integerCommonCellZero:true}){
 const branch=nativeArthurA4QueryBranchPrepared(storedCondition0,g.actualStoredOriginalTrack0Result);
 return{branch,position:nativeArthurQueryBirthPrepared(branch,position,forward,{selectedOriginalBranchAndDefaults:true,actualActionActor0PhysicalPoseAtEnter:g.actualActionActor0PhysicalPoseAtEnter,ordinaryObjectSpace0AndNoContext1eaOverride:g.ordinaryObjectSpace0AndNoContext1eaOverride,integerCommonCellZero:g.integerCommonCellZero})};
}
/** Prepared original Duration driver subset. No source event side effect or
 * actual object creation/query is implied by a returned callback. */
export function nativeArthurA4DurationCallbacksPrepared(kind:'object'|'query',now:number,previous:number,active:boolean,actualOriginalConditionalTrackAndClockAdmitted:true){
 if(actualOriginalConditionalTrackAndClockAdmitted!==true||!['object','query'].includes(kind)||typeof active!=='boolean'||int(now)<0||now>1200||int(previous)<0||previous>now)throw new RangeError('Admitted actual A4 track clock required');
 const end=kind==='object'?800:600;if((!active&&previous!==0)||(active&&(previous<=300||previous>end)))throw new RangeError('Fresh previous0 or previously active in-window track required');
 const enter=!active&&now>300,leave=(active||enter)&&now>end,update=(active||enter)&&now<=end;
 return{enter,leave,updateRelativeMs:update?now-300:undefined,active:(active||enter)&&!leave};
}
export interface NativeArthurA4QueryClock{first:boolean;previousRelativeMs:number;accumulatorMs:number}
export function createNativeArthurA4QueryClock():NativeArthurA4QueryClock{return{first:true,previousRelativeMs:0,accumulatorMs:0};}
/** Track18 NORMAL update only. Enter/leave and their possible side effects
 * remain separate; query1000 cadence is longer than authored300ms window. */
export function advanceNativeArthurA4NormalQuery(s:NativeArthurA4QueryClock,actualActionMs:number,eligible:boolean,g:{originalA4DurationReceiverFixed1000:true;actualNormalUpdateInsideTrack18:true;entryExitDispatchHandledSeparately:true}){
 if(g.originalA4DurationReceiverFixed1000!==true||g.actualNormalUpdateInsideTrack18!==true||g.entryExitDispatchHandledSeparately!==true)throw new RangeError('Original A4 query update admission required');
 const now=int(actualActionMs)-300;int(s.previousRelativeMs);int(s.accumulatorMs);if(now<0||now>300||s.previousRelativeMs<0||s.previousRelativeMs>now||s.accumulatorMs<0||typeof s.first!=='boolean'||typeof eligible!=='boolean')throw new RangeError('A4 action300..600 and actual component state required');
 if(!eligible)return{state:{...s},workerInvoked:false};let a=s.accumulatorMs,q=s.first;if(!s.first){a=(a+now-s.previousRelativeMs)|0;q=a>=1000;if(q)a=(a-1000)|0;}
 return{state:{first:false,previousRelativeMs:now,accumulatorMs:a},workerInvoked:q};
}
/** Original selected per-target interval1000 and accepted count cap1. Entries
 * reflect accepted dispatch, not HP success. Caller supplies exact target key. */
export function nativeArthurA4RepeatRejectedPrepared(now:number,history:{acceptedCount:number;lastAcceptedRelativeMs?:number},exactOriginalTrack18HistoryAndLimits:true){
 if(exactOriginalTrack18HistoryAndLimits!==true||int(now)<0||int(history.acceptedCount)<0)throw new RangeError('Actual A4 accepted dispatch history required');
 if(history.lastAcceptedRelativeMs!==undefined&&((now-int(history.lastAcceptedRelativeMs))|0)<=1000)return true;return history.acceptedCount>=1;
}
/** Source parameter order for one already admitted candidate; does not select,
 * enumerate, spend candidate32 budget or guarantee successful child startup. */
export function nativeArthurA4AcceptedCandidateRequestsPrepared(originalTrack18CandidateAcceptedAndActualTargetResolved:true){if(originalTrack18CandidateAcceptedAndActualTargetResolved!==true)throw new RangeError('Actual A4 candidate dispatch admission required');return[...P.targetCombineIds];}
