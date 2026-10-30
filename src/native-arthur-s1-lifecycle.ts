export {NATIVE_ARTHUR_S1_LIFECYCLE_SOURCE,NATIVE_ARTHUR_S1_SELF_CONTEXTS} from './native-arthur-s1-lifecycle-profile';
function int(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 integer required');return n;}
function time(n:number){if(int(n)<0)throw new RangeError('Nonnegative actual source clock required');return n;}
export interface NativeArthurS1MovementInstance {entered:boolean;left:boolean;savedApplied114:number}
/** Prepared exact effect instance; byte94true is ADDITIVE mode. Native property
 * initializes94=!ninthBoolean; selected property15 passes ninthfalse. */
export function nativeArthurS1MovementEnterPrepared(previousPercent64:number,state:NativeArthurS1MovementInstance,contract:{property15Mode94True:true;ordinarySingleOverlayAmount3000:true;admittedSSFState0:true;noDuplicateOrReentrantEnter:true}){
 for(const k of ['property15Mode94True','ordinarySingleOverlayAmount3000','admittedSSFState0','noDuplicateOrReentrantEnter']as const)if(contract[k]!==true)throw new RangeError('Admitted ordinary additive movement entry required');int(previousPercent64);
 if(state.entered||state.left||state.savedApplied114!==0)throw new RangeError('Fresh exact effect instance required');
 return{nextPercent64:(previousPercent64+3000)|0,state:{entered:true,left:false,savedApplied114:3000}};
}
export function nativeArthurS1MovementLeavePrepared(previousPercent64:number,state:NativeArthurS1MovementInstance,contract:{property15Mode94True:true;admittedSameInstanceSSFState2:true;noDuplicateOrReentrantLeave:true}){
 for(const k of ['property15Mode94True','admittedSameInstanceSSFState2','noDuplicateOrReentrantLeave']as const)if(contract[k]!==true)throw new RangeError('Admitted exact instance movement leave required');int(previousPercent64);int(state.savedApplied114);
 if(!state.entered||state.left)throw new RangeError('Previously entered and not-yet-left instance required');
 return{nextPercent64:(previousPercent64-state.savedApplied114)|0,state:{...state,left:true}};
}
/** No percentage mutation occurs per-frame: selected Periodic frequency0.
 * This function exposes actual requested/clamped bound, never invokes leave. */
export function nativeArthurS1SelfClockPrepared(requestedActionMs:number,unchangedIndependentUnitRateAndSourceDuration:true){
 if(unchangedIndependentUnitRateAndSourceDuration!==true)throw new RangeError('Independent fresh unit-rate clock/duration admission required');const requested=time(requestedActionMs);return{storedActionMs:Math.min(requested,3000),naturalStopRequested:requested>3000,contributionRemainsUntilOwnLeave:true as const};
}
/** Selected removed rows166150/151 force immediateStop=true. At positive old
 * execution depth the source defers; caller retains contribution until leave. */
export function nativeArthurS1StopPlanPrepared(removedCombineId:166150|166151,oldActionExecutionDepth:number,sourceFunction70OrNaturalStopAdmitted:true){
 if(sourceFunction70OrNaturalStopAdmitted!==true||![166150,166151].includes(removedCombineId))throw new RangeError('Selected source stop admission required');const depth=time(oldActionExecutionDepth);return{immediateStopFlag:true as const,leaveSynchronous:depth===0,pendingUntilOwnLeave:depth>0};
}
/** A4 Tick10@0 removes indicator through166152; Tick35@250 requests166180.
 * Returned combines have immediate execute1, but full positive initialdelta,
 * actualfunction70 acceptance, targetoldcontext and depth still matter. */
export function nativeArthurS1A4RemovalTicksPrepared(actualA4Ms:number,consumed:{indicator:boolean;movement:boolean},actualSourceTickDriversAdmitted:true){
 if(actualSourceTickDriversAdmitted!==true)throw new RangeError('Actual A4 Tick clocks required');const now=time(actualA4Ms);if(now>1200)throw new RangeError('Supply effective/clamped actual A4 time');
 const requests:Array<{trackId:10|35;selfCombineId:166152|166180;removesCombineId:166151|166150}>=[];const next={...consumed};
 if(!next.indicator&&now>0){requests.push({trackId:10,selfCombineId:166152,removesCombineId:166151});next.indicator=true;}
 if(!next.movement&&now>250){requests.push({trackId:35,selfCombineId:166180,removesCombineId:166150});next.movement=true;}
 return{consumed:next,requests};
}
/** Allfour selected self/removalcontexts have rowimmediate1. Initial Action
 * update gets completeFrameSynchr58, independently of originating S1/A4 age. */
export function nativeArthurS1SelfStartupPrepared(combineId:166150|166151|166152|166180,fullFrameDeltaMs:number,sourceRowCommonInitializerAndSnapshotAdmitted:true){
 if(sourceRowCommonInitializerAndSnapshotAdmitted!==true||![166150,166151,166152,166180].includes(combineId))throw new RangeError('Selected source initializer/snapshot admission required');const dt=time(fullFrameDeltaMs);return{initializationUpdateRequested:true as const,initializationUpdateDeltaMs:dt,firstZeroStartEventCanEnter:dt>0,normalUpdateInCurrentSnapshot:false as const,earliestNormalUpdate:'next-manager-pass' as const};
}
