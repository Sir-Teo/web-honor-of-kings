import {NATIVE_STRUCTURE_HURT_ACTION_PROFILE} from './native-structure-hurt-action-profile';
export {NATIVE_STRUCTURE_HURT_ACTION_PROFILE,NATIVE_STRUCTURE_HURT_ACTION_SOURCE} from './native-structure-hurt-action-profile';
export type NativeStructurePrimaryCombine=50000|500009|50001;
export type NativeStructureHurtCombine=NativeStructurePrimaryCombine|5000091|5000092|50000910|50000920;
function integer(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 source input required');return n;}
/** Exact normal primary pre-modifier amount. Caller separately resolves the
 * source coefficient (including any admitted hero ramp) and AD snapshot.
 * Param9=0 removes D4/property36 regardless of its current value. */
export function nativeStructurePrimaryAmountPrepared(combineId:NativeStructurePrimaryCombine,physicalAttackSnapshot:number,preparedCoefficient:number,ordinaryNoOptionalTermsAdmitted:true){
 if(![50000,500009,50001].includes(combineId)||ordinaryNoOptionalTermsAdmitted!==true)throw new RangeError('Pinned ordinary primary row/amount subset required');
 const ad=integer(physicalAttackSnapshot),coefficient=integer(preparedCoefficient);if(ad<0||coefficient<0)throw new RangeError('Nonnegative prepared baseline subset required');
 const result=BigInt(ad)*BigInt(coefficient)/10000n;if(result>2147483647n)throw new RangeError('Output overflow outside admitted subset');return Number(result);
}
/** Row->BuffContext60 source initializer plus common immediate gate must be
 * admitted. True consumes complete current FrameSynchr58, not overshoot. */
export function nativeStructureHurtStartupPrepared(combineId:NativeStructureHurtCombine,fullFrameDeltaMs:number,contract:{sourceBuffInitializerAdmitted:true;contextImmediateOverrideFalse:true;freshActionInsideCurrentSnapshot:true;noReentrantExtraPass:true}){
 const p=NATIVE_STRUCTURE_HURT_ACTION_PROFILE[combineId];if(!p)throw new RangeError('Pinned source combine required');
 for(const k of ['sourceBuffInitializerAdmitted','contextImmediateOverrideFalse','freshActionInsideCurrentSnapshot','noReentrantExtraPass']as const)if(contract[k]!==true)throw new RangeError('Source startup/snapshot admissions required');
 const dt=integer(fullFrameDeltaMs);if(dt<0)throw new RangeError('Nonnegative frame delta required');const immediate=p.bAgeImmeExcute===1;
 return{initializationUpdateRequested:immediate,initializationUpdateDeltaMs:immediate?dt:0,normalUpdateInCurrentSnapshot:false as const,earliestNormalUpdate:'next-manager-pass' as const,authoredSkillFuncInstantStartMs:2 as const,actualActionDurationAdmitted:false as const};
}
/** First-entry Tick requires strictlypositive time beyond authored2. */
export function nativeStructurePrimaryHurtTickPrepared(actualActionLocalMs:number,consumed:boolean,actualSourceTickDriverAdmitted:true){
 if(actualSourceTickDriverAdmitted!==true||typeof consumed!=='boolean')throw new RangeError('Actual source Tick driver required');const now=integer(actualActionLocalMs);if(now<0)throw new RangeError('Nonnegative actual Action time required');return{entered:!consumed&&now>2,consumed:consumed||now>2};
}
/** Whole source aggregate fixtures admit this narrow exclusion only. Config
 * input is the actual filter-remapped ID; raw ID equality is caller-owned. */
export function nativeStructureOrdinarySecondaryExclusionPrepared(input:{recipient:'hero'|'lane-minion';resolvedFilterConfigId:number;literalFiltersAndNoReferenceOverrides:true;validOrdinaryActorControllerAndGeneration:true;laneMonsterStaticType1:true}){
 if(input.literalFiltersAndNoReferenceOverrides!==true||input.validOrdinaryActorControllerAndGeneration!==true||input.laneMonsterStaticType1!==true||!['hero','lane-minion'].includes(input.recipient))throw new RangeError('Ordinary literal source filter subset required');
 const cfg=integer(input.resolvedFilterConfigId);if(input.recipient==='lane-minion'&&cfg===52700)throw new RangeError('Config52700 positive special branch is outside ordinary lane subset');
 return{family30FilterResult:false as const,family80FilterResult:false as const,secondaryRequests:[] as readonly never[]};
}
/** Request only after the caller admits each conditional HitTick's source
 * condition/localclock/one-shot enter. Does not infer conditions from a victim. */
export function nativeStructureConditionalHurtRequestsPrepared(primary:NativeStructurePrimaryCombine,admittedHitTracks:ReadonlySet<number>,actualConditionalTickAdmissions:true){
 if(actualConditionalTickAdmissions!==true||![50000,500009,50001].includes(primary))throw new RangeError('Actual source conditional Tick admissions required');
 const requests=NATIVE_STRUCTURE_HURT_ACTION_PROFILE[primary].conditionalRequests;
 for(const track of admittedHitTracks)if(!requests.some(r=>r.trackId===track))throw new RangeError('Unknown conditional hurt track');
 return requests.filter(r=>admittedHitTracks.has(r.trackId)).map(r=>({combineId:r.combineId,targetId:r.targetId,objId:r.objId,sourceTrackId:r.trackId}));
}
