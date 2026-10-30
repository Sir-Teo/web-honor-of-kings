import {type NativeJungleTimerPrepared} from './native-jungle-timer';
import {nativeMonsterLookupKeyPrepared} from './native-jungle-difficulty';
export {NATIVE_JUNGLE_RUNTIME_EDGES_SOURCE} from './native-jungle-runtime-edges-profile';
export {NATIVE_JUNGLE_STARTUP_DISPATCH_SOURCE} from './native-jungle-startup-dispatch-profile';
function int(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 source integer required');return v;}
function nonnegative(v:number){int(v);if(v<0)throw new RangeError('Nonnegative source integer required');return v;}
function flag(v:boolean){if(typeof v!=='boolean')throw new RangeError('Explicit current source flag required');return v;}
/** Whole source readiness predicate: nonpositive bounds are disabled; positive bounds are inclusive. */
export function nativeJungleDifficultyRangePrepared(currentDifficulty:number,minimum:number,maximum:number){
 int(currentDifficulty);int(minimum);int(maximum);return(minimum<=0||currentDifficulty>=minimum)&&(maximum<=0||currentDifficulty<=maximum);
}
export interface NativeJungleOrdinaryStartupSource {startupDelayMs:number;displayDelayMs:number;minimumDifficulty:number;maximumDifficulty:number;triggerSpawn:boolean}
export interface NativeJungleStartupGuards {
 actualOrdinaryCommonSpawnGroupStartUpInvoked:true;
 noRandomRangesAndUnlimitedSpawnTimesAndZeroPreDisplay:true;
 selectedElapsedInvalidClockAndReadyGateNull:true;
 actualBaseResetAndMemberSelectionAdmittedNonreentrant:true;
 actualZeroInitialElapsedAndSpawnCount:true;
 actualCtorSelectedD8StateNotificationObserversAdmittedNonreentrant:true;
}
/** Prepared ordinary invocation only; no scene activation, member creation or full scheduler substitute. */
export function nativeJungleOrdinaryStartUpPrepared(state:NativeJungleTimerPrepared&{active:boolean},source:NativeJungleOrdinaryStartupSource,currentDifficulty:number,g:NativeJungleStartupGuards){
 for(const f of[g.actualOrdinaryCommonSpawnGroupStartUpInvoked,g.noRandomRangesAndUnlimitedSpawnTimesAndZeroPreDisplay,g.selectedElapsedInvalidClockAndReadyGateNull,g.actualBaseResetAndMemberSelectionAdmittedNonreentrant,g.actualZeroInitialElapsedAndSpawnCount,g.actualCtorSelectedD8StateNotificationObserversAdmittedNonreentrant])if(f!==true)throw new RangeError('Prepared ordinary source Startup guards required');
 nonnegative(source.startupDelayMs);nonnegative(source.displayDelayMs);flag(source.triggerSpawn);flag(state.active);
 for(const n of[state.countdownRaw,state.elapsedRaw,state.intervalRaw,state.invalidLimitRaw,state.spawnCount])nonnegative(n);flag(state.countdownEnabled);
 if(state.elapsedRaw!==0||state.spawnCount!==0)throw new RangeError('This fresh startup profile requires actual initial elapsed/count0');
 const ready=nativeJungleDifficultyRangePrepared(currentDifficulty,source.minimumDifficulty,source.maximumDifficulty);
 if(!ready||source.triggerSpawn||state.active)return{state:{...state},baseMemberResetRequested:ready,activated:false,mapRegistrationRequested:false,zeroDeltaUpdateRequested:false,spawnRequested:false,stopRequested:false,finiteCountRaw:null,stateNotification:null};
 const active={...state,active:true,countdownRaw:source.startupDelayMs,countdownEnabled:true};
 // Ctor-selected D8(flag0) is a state notification, not the timer. Its delay
 // field combines display delay with countdown; the actual countdown stays put.
 return{state:active,baseMemberResetRequested:true,activated:true,mapRegistrationRequested:true,zeroDeltaUpdateRequested:false,spawnRequested:false,stopRequested:false,finiteCountRaw:0,stateNotification:{countdownEnabled:true,flagEqualsTwo:false,delayPlusDisplayMs:(source.startupDelayMs+source.displayDelayMs)|0}};
}
/** Fixed simulation milliseconds reach the group timer unchanged after these exact upstream gates.
 * The ready-gate pointer, map list order and timer callback composition remain separate. */
export function nativeJungleMapGroupDeltaPrepared(deltaMs:number,g:{actualFixedMillisecondBattleBranch:true;battleSubsystemEnabled:boolean;mapHandleGenerationValid:boolean;registeredGroupActive:boolean}){
 nonnegative(deltaMs);if(g.actualFixedMillisecondBattleBranch!==true)throw new RangeError('Original fixed-clock→BattleLogic→MapWrapper route required');
 const deliver=flag(g.battleSubsystemEnabled)&&flag(g.mapHandleGenerationValid)&&flag(g.registeredGroupActive);
 return{timerUpdateRequested:deliver,deltaMs:deliver?deltaMs:null,units:'milliseconds' as const};
}
/** ActorMeta+2c is LDRB, then Monstergetter sentinel resolution; null first row retries explicit1.
 * Caller supplies real row availability; a missing fallback produces no selected row. */
export function nativeJungleActorMetaLookupPrepared(cfgId:number,difficultyByte:number,currentContextDifficulty:number,presence:{firstRowPresent:boolean;fallbackRowPresent:boolean},g:{actualMonsterBuilderReceivesUnchangedActorMeta:true}){
 if(g.actualMonsterBuilderReceivesUnchangedActorMeta!==true)throw new RangeError('Actual Monster builder ActorMeta forwarding required');
 if(!Number.isInteger(difficultyByte)||difficultyByte<0||difficultyByte>255)throw new RangeError('Source ActorMeta unsigned difficulty byte required');
 flag(presence.firstRowPresent);flag(presence.fallbackRowPresent);int(currentContextDifficulty);
 const firstKey=nativeMonsterLookupKeyPrepared(cfgId,difficultyByte,currentContextDifficulty),firstDifficulty=difficultyByte===0?currentContextDifficulty:difficultyByte;
 if(presence.firstRowPresent)return{lookupKeys:[firstKey],selectedDifficulty:firstDifficulty,rowAvailable:true,fallbackRequested:false};
 const fallbackKey=nativeMonsterLookupKeyPrepared(cfgId,1,currentContextDifficulty);
 return{lookupKeys:[firstKey,fallbackKey],selectedDifficulty:presence.fallbackRowPresent?1:null,rowAvailable:presence.fallbackRowPresent,fallbackRequested:true};
}
