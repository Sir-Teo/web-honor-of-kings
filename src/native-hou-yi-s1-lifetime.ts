import type {NativeBasicCooldownState} from './native-basic-attack-cd-state';
export interface NativeHouYiS1LifetimeAdmission {accepted169100NoDurationModifiers:true;ordinaryActionNoCompletionOverride:true;noExternalStopOrReentry:true}
const int=(v:number)=>{if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative signed32 source time required');return v;};
function admit(a:object,keys:readonly string[]){for(const k of keys)if((a as Record<string,unknown>)[k]!==true)throw new RangeError(`Unadmitted ${k}`);}
/** Ordinary 5000 authored S1E1 is rescaled to4000. Equality still updates
 * the duration event; strict crossing performs a final clamped update then stop/leave. */
export function nativeHouYiS1LifetimeStep(previousMs:number,deltaActionMs:number,a:NativeHouYiS1LifetimeAdmission){
 admit(a,['accepted169100NoDurationModifiers','ordinaryActionNoCompletionOverride','noExternalStopOrReentry']);int(previousMs);int(deltaActionMs);if(previousMs>4000||previousMs+deltaActionMs>2147483647)throw new RangeError('Live ordinary action clock required');const requestedMs=previousMs+deltaActionMs;
 return{requestedMs,displayedActionMs:Math.min(requestedMs,4000),durationEventUpdatedAtMs:Math.min(requestedMs,4000),stopThenFunction55Leave:requestedMs>4000};
}
/** Each rebuild snapshots the CURRENT slot CD, including at final restoration.
 * The freshly rebuilt slot supplies cache44; saved remaining/total are restored.
 * Native notifications/resources/rank/control remain outside this projection. */
export function nativeHouYiS1TransferCooldown(current:NativeBasicCooldownState,rebuiltCalculatedMs:number,a:{acceptedOrdinaryFunction55SlotRebuild:true;sourceSnapshotModeZero:true;noInterveningCdWriterOrSetterObserver:true;rebuiltCacheResolved:true}){
 admit(a,['acceptedOrdinaryFunction55SlotRebuild','sourceSnapshotModeZero','noInterveningCdWriterOrSetterObserver','rebuiltCacheResolved']);int(current.remainingMs);int(current.totalMs);int(current.cachedCalculatedMs);int(rebuiltCalculatedMs);if(typeof current.ready!=='boolean')throw new RangeError('Source ready bit required');
 return{remainingMs:current.remainingMs,totalMs:current.totalMs,cachedCalculatedMs:rebuiltCalculatedMs,ready:current.remainingMs===0};
}
/** Explicit immediate main creation ticks synchronously with FULL logical delta.
 * Strengthened wrapper local0 fanout children omit immediate; no extra manager
 * pass/reentry and initialized d72false leaves their first clock atzero. */
export function nativeHouYiS1MainStartup(frameDeltaMs:number,strengthened:boolean,a:{freshStandardChildNoAuxOrOverride:true;contextD72False:true;insideCurrentActionManagerSnapshot:true;noReentrantOrExtraManagerPass:true}){
 admit(a,['freshStandardChildNoAuxOrOverride','contextD72False','insideCurrentActionManagerSnapshot','noReentrantOrExtraManagerPass']);int(frameDeltaMs);if(typeof strengthened!=='boolean')throw new RangeError('Selected source main route required');return{mainInitialUpdateDeltaMs:frameDeltaMs,fanoutCreatedInline:strengthened,fanoutInitialActionMs:strengthened?[0,0,0]:[],fanoutWaitsNextManagerPass:strengthened};
}
