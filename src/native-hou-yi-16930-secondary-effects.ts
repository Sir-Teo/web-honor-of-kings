import type {NativeArthurPrimaryExistingContext} from './native-arthur-primary-readmission';
export {NATIVE_HOU_YI_16930_SECONDARY_EFFECTS_SOURCE} from './native-hou-yi-16930-secondary-effects-profile';
const bool=(...values:unknown[])=>{if(values.some(v=>typeof v!=='boolean'))throw new RangeError('Actual native boolean/handle state required');};
const objectId=(n:number)=>{if(!Number.isInteger(n)||n<1||n>4294967295)throw new RangeError('Actual positive uint32 object ID required');};
export type NativeHouYi16930VisibilityRequest=
 |{kind:'target-source-vision-link';operation:'add'|'remove';targetObjectId:number;sourceObjectId:number;currentSourceCamp:1|2;relationType:4}
 |{kind:'source-target-reverse-link';operation:'add'|'remove';sourceObjectId:number;targetObjectId:number}
 |{kind:'target-camp-visibility-counter';targetObjectId:number;currentSourceCamp:1|2;counterKind:1;delta:1|-1;requiresVisibilityRecomputeAndObservers:true};
/** Literal169300 function75 params[1,0,4,0,0] with actual SSF actor1 target,
 * actor0/source18 caster. Reads CURRENT caster camp separately on each phase.
 * This returns concrete visibility/relation requests, never HP/skill cancellation.
 * Source-invalid fallback enumerates camps and is intentionally unsupported. */
export function nativeHouYi16930Function75Prepared(input:{phase:0|2;sourceObjectId:number;targetObjectId:number;currentSourceCamp:1|2;targetHandleValid:boolean;targetHorizonHandleValid:boolean;sourceHandleValid:boolean;globalHorizonEnabled:boolean},g:{literal169300Function75ParamsAndActualSSFActorRoles:true;actualSameOwnedTargetControllerAndBothHorizonProviders:true;noParameterOverridesReentrancyOrObserverMutation:true}){
 objectId(input.sourceObjectId);objectId(input.targetObjectId);bool(input.targetHandleValid,input.targetHorizonHandleValid,input.sourceHandleValid,input.globalHorizonEnabled);
 if(![0,2].includes(input.phase)||![1,2].includes(input.currentSourceCamp)||g.literal169300Function75ParamsAndActualSSFActorRoles!==true||g.actualSameOwnedTargetControllerAndBothHorizonProviders!==true||g.noParameterOverridesReentrancyOrObserverMutation!==true)throw new RangeError('Actual ordinary literal75 prepared receivers required');
 const requests:NativeHouYi16930VisibilityRequest[]=[];
 if(!input.targetHandleValid||!input.targetHorizonHandleValid)return{status:'not-applied' as const,sourceResult:false,requests};
 if(!input.sourceHandleValid)return{status:'unsupported' as const,reason:'source-invalid-other-camp-enumeration-unresolved',requests};
 const operation=input.phase===0?'add':'remove';
 requests.push({kind:'target-source-vision-link',operation,targetObjectId:input.targetObjectId,sourceObjectId:input.sourceObjectId,currentSourceCamp:input.currentSourceCamp,relationType:4});
 requests.push({kind:'source-target-reverse-link',operation,sourceObjectId:input.sourceObjectId,targetObjectId:input.targetObjectId});
 if(input.globalHorizonEnabled)requests.push({kind:'target-camp-visibility-counter',targetObjectId:input.targetObjectId,currentSourceCamp:input.currentSourceCamp,counterKind:1,delta:input.phase===0?1:-1,requiresVisibilityRecomputeAndObservers:true});
 return{status:'ok' as const,sourceResult:true,requests};
}
/** Source40d68a4 byte counter semantics plus original40d6418 recompute for
 * prepared basehidden byte10=1/no other counters. Native entry wraps at256;
 * removal saturates at0. Other FOW/hide/reveal inputs must use full recompute. */
export function nativeHouYi16930PreparedHiddenCampKind1(previousByte:number,delta:1|-1,g:{actualBaseHiddenByte10OneAndNoOtherCounters:true;actualCounterKind1AndNonmutatingVisibilityObserver:true}){
 if(!Number.isInteger(previousByte)||previousByte<0||previousByte>255||![1,-1].includes(delta)||g.actualBaseHiddenByte10OneAndNoOtherCounters!==true||g.actualCounterKind1AndNonmutatingVisibilityObserver!==true)throw new RangeError('Actual prepared hidden-camp byte state required');
 const nextByte=delta===1?(previousByte+1)&255:Math.max(0,previousByte-1);return{nextByte,visible18:nextByte>0,nativeByteWrap:delta===1&&previousByte===255};
}
/** Phase2 removal only requires the retained target/controller/context gates;
 * it deliberately does NOT require the old Action execution handle, which
 * base stop may already have cleared. Phase0 add requires that handle. */
export function nativeHouYi16930Auxiliary11002Prepared(input:{phase:0|2;currentBuffContextHandleValid:boolean;targetHandleValid:boolean;targetControllerHandleValid:boolean;currentActionExecutionHandleValid:boolean},g:{actualFunction7Param10Is11002AndOriginalTail:true;ordinaryActualTargetControllerResolution:true;noReentrantMutation:true}){
 bool(input.currentBuffContextHandleValid,input.targetHandleValid,input.targetControllerHandleValid,input.currentActionExecutionHandleValid);
 if(![0,2].includes(input.phase)||g.actualFunction7Param10Is11002AndOriginalTail!==true||g.ordinaryActualTargetControllerResolution!==true||g.noReentrantMutation!==true)throw new RangeError('Actual function7 auxiliary tail required');
 if(!input.currentBuffContextHandleValid||!input.targetHandleValid||!input.targetControllerHandleValid||input.phase===0&&!input.currentActionExecutionHandleValid)return null;
 return input.phase===0?{operation:'add' as const,combineId:11002 as const}:{operation:'remove-one-layer' as const,combineId:11002 as const,originatorFilter:'empty' as const,receiverFilter:'empty' as const};
}
export const NATIVE_HOU_YI_11002_PROGRAM={combineId:11002,rule:3,maxOverlay:1,immediateExecute:false,immediateStop:false,rawRowDuration:-1,actionLengthMs:1073741823,particleStartMs:0,particleDurationMs:357913941,targetActor:1,objectSpaceActor:1,resourceName:'Prefab_Skill_Effects/Common_Effects/JianSu_tongyong_01.prefab',cameraCullType:3,configuredCoreFunctionTypes:[]as readonly number[]}as const;
export function nativeHouYi16930Auxiliary11002ReadmissionPrepared(contexts:readonly NativeArthurPrimaryExistingContext[],g:{actualOriginal11002RowAndOrdinaryTargetList:true;emptyOriginatorRule3MaxOneNoReentrantMutation:true}){
 if(g.actualOriginal11002RowAndOrdinaryTargetList!==true||g.emptyOriginatorRule3MaxOneNoReentrantMutation!==true)throw new RangeError('Original11002 target-list admission required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Actual typed target list required');
 const selectedExistingIndex=contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===11002&&c.actionHandleValid&&!c.actionEnded231),stopIndicesInSourceOrder:number[]=[];
 if(selectedExistingIndex>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===11002&&!c.alreadyStopped76)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selectedExistingIndex<0?null:selectedExistingIndex,stopIndicesInSourceOrder,forcesImmediateStop:false as const};
}
export interface NativeHouYi11002Clock{requestedMs:number;particleEntered:boolean;particleLeft:boolean;actionDisposed:boolean}
export const createNativeHouYi11002Clock=():NativeHouYi11002Clock=>({requestedMs:0,particleEntered:false,particleLeft:false,actionDisposed:false});
/** Actual ordinary requested Action clock, not a timer attached to the slow.
 * Stop delivery dispatches own C0 without sampling an invented final clock.
 * Emitted particle requests still require their real allocation/render receiver. */
export function nativeHouYi16930Auxiliary11002ClockPrepared(previous:NativeHouYi11002Clock,requestedMs:number,actualSourceStopDelivered:boolean,g:{actualOrdinaryNegativeDurationSetupNoModifiers:true;actualUnitRateActionAndTrackClock:true;noReentrantCallbacksOrParticleReceiverGameplayOverrides:true}){
 bool(previous.particleEntered,previous.particleLeft,previous.actionDisposed,actualSourceStopDelivered);
 if(!Number.isInteger(previous.requestedMs)||previous.requestedMs<0||!Number.isInteger(requestedMs)||requestedMs<previous.requestedMs||requestedMs>2147483647||previous.particleLeft&&!previous.particleEntered||g.actualOrdinaryNegativeDurationSetupNoModifiers!==true||g.actualUnitRateActionAndTrackClock!==true||g.noReentrantCallbacksOrParticleReceiverGameplayOverrides!==true||actualSourceStopDelivered&&requestedMs!==previous.requestedMs)throw new RangeError('Actual monotonic11002 Action/stop delivery required');
 const state={...previous},particleRequests:('enter'|'leave')[]=[];if(state.actionDisposed)return{state,particleRequests,configuredCoreRequests:[]as never[]};
 if(!actualSourceStopDelivered){state.requestedMs=requestedMs;const now=Math.min(requestedMs,NATIVE_HOU_YI_11002_PROGRAM.actionLengthMs);if(!state.particleEntered&&now>0){state.particleEntered=true;particleRequests.push('enter');}if(!state.particleLeft&&state.particleEntered&&now>NATIVE_HOU_YI_11002_PROGRAM.particleDurationMs){state.particleLeft=true;particleRequests.push('leave');}}
 if(actualSourceStopDelivered||requestedMs>NATIVE_HOU_YI_11002_PROGRAM.actionLengthMs){if(state.particleEntered&&!state.particleLeft){state.particleLeft=true;particleRequests.push('leave');}state.actionDisposed=true;}
 return{state,particleRequests,configuredCoreRequests:[]as never[]};
}
