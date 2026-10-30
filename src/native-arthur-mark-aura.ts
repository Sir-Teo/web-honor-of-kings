export {NATIVE_ARTHUR_MARK_AURA_SOURCE} from './native-arthur-mark-aura-profile';
import type {NativePoint3DRaw} from './native-projectile-collision-3d';
function int(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 required');return n;}
function guards(c:Record<string,unknown>,keys:string[]){for(const k of keys)if(c[k]!==true)throw new RangeError(`Aura admission required: ${k}`);}
export interface NativeArthurAuraQueryClock{first:boolean;previousRelativeMs:number;accumulatorMs:number}
export function createNativeArthurAuraQueryClock():NativeArthurAuraQueryClock{return{first:true,previousRelativeMs:0,accumulatorMs:0};}
/** Normal component update only; enter/leave dispatch must be separately handled.
 * First eligible update queries immediately; later updates subtract500 once, no catchup loop. */
export function advanceNativeArthurAuraNormalQuery(previous:NativeArthurAuraQueryClock,actionMs:number,eligible:boolean,contract:{originalDurationReceiverAnd500Interval:true;actualNormalUpdateInside0To5000:true;entryExitDispatchHandledSeparately:true}){
 guards(contract,['originalDurationReceiverAnd500Interval','actualNormalUpdateInside0To5000','entryExitDispatchHandledSeparately']);int(actionMs);int(previous.previousRelativeMs);int(previous.accumulatorMs);
 if(actionMs<0||actionMs>5000||previous.previousRelativeMs<0||previous.previousRelativeMs>actionMs||previous.accumulatorMs<0||typeof previous.first!=='boolean'||typeof eligible!=='boolean')throw new RangeError('Actual aura component clock/state required');
 if(!eligible)return{state:{...previous},workerInvoked:false,acceptedFlagReset:false};
 let a=previous.accumulatorMs,query=previous.first;if(!previous.first){a=(a+actionMs-previous.previousRelativeMs)|0;query=a>=500;if(query)a=(a-500)|0;}
 return{state:{first:false,previousRelativeMs:actionMs,accumulatorMs:a},workerInvoked:query,acceptedFlagReset:true};
}
export interface NativeArthurAuraCandidate{candidateActorType:0|1|2;sameAttackerPointerAndGeneration:boolean;sameCamp:boolean;candidateControllerState:number;resolvedOverlap:boolean}
/** Configured ordinary filters; caller proves every remaining gate and actual overlap.
 * Monster subset excludes special subtype/shield/filter-ID exceptions. No enumeration/order/budget claim. */
export function nativeArthurAuraCandidatePrepared(c:NativeArthurAuraCandidate,contract:{validSourceAndCandidateHandles:true;originalDurationFlagsUnchanged:true;noAllianceOverride:true;ordinaryCategoryWithoutMonsterExceptions:true;otherCandidateGatesAdmitted:true}){
 guards(contract,['validSourceAndCandidateHandles','originalDurationFlagsUnchanged','noAllianceOverride','ordinaryCategoryWithoutMonsterExceptions','otherCandidateGatesAdmitted']);int(c.candidateControllerState);
 if(![0,1,2].includes(c.candidateActorType)||[c.sameAttackerPointerAndGeneration,c.sameCamp,c.resolvedOverlap].some(x=>typeof x!=='boolean')||![0,1].includes(c.candidateControllerState))throw new RangeError('Prepared ordinary candidate required');
 if(c.sameAttackerPointerAndGeneration&&!c.sameCamp)throw new RangeError('Same actor must share camp');
 return c.candidateActorType===0&&c.candidateControllerState===0&&c.sameCamp&&c.resolvedOverlap;
}
export interface NativeArthurAuraSpherePair{auraCenter:NativePoint3DRaw;targetCenter:NativePoint3DRaw;effectiveAuraRadiusRaw:number;effectiveTargetRadiusRaw:number;installedTriggerKind:number;installedTargetKind:number;triggerShapeFlags:number;targetShapeFlags:number;alreadyUpdatedGeometry:boolean;initializedCommonFrame:boolean}
/** Ordinary installed Sphere2 pair: 2D first, false then3D. Current parent pose,
 * shape installation and configured-to-effective radius are caller obligations. */
export function nativeArthurAuraSpherePairPrepared(v:NativeArthurAuraSpherePair){
 for(const p of [v.auraCenter,v.targetCenter])for(const a of ['x','y','z']as const)int(p[a]);int(v.effectiveAuraRadiusRaw);int(v.effectiveTargetRadiusRaw);
 if(v.installedTriggerKind!==2||v.installedTargetKind!==2||!v.alreadyUpdatedGeometry||!v.initializedCommonFrame||v.effectiveAuraRadiusRaw!==10000||v.effectiveTargetRadiusRaw<0)throw new RangeError('Updated installed Sphere2 pair with effective aura10000 required');
 for(const f of [v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(f)||f<0||f>255||(f&9)!==0)throw new RangeError('Ordinary clean common-frame shape flags required');
 const i64=(n:bigint)=>BigInt.asIntN(64,n),d=(a:'x'|'y'|'z')=>BigInt((v.auraCenter[a]-v.targetCenter[a])|0),r=BigInt((10000+v.effectiveTargetRadiusRaw)|0),limit=i64(r*r),xz=i64(d('x')**2n+d('z')**2n);
 return xz<=limit?{intersects:true,path:'2D' as const}:{intersects:i64(xz+d('y')**2n)<=limit,path:'3D-fallback' as const};
}
export interface NativeArthurAuraMovementInstance{entered:boolean;left:boolean;savedApplied114:number}
export function nativeArthurAuraMovementEnterPrepared(previousPercent64:number,state:NativeArthurAuraMovementInstance,contract:{property15Mode94True:true;ordinarySingleOverlayAmount1000:true;admittedSSFState0:true;noDuplicateOrReentrantEnter:true}){
 guards(contract,['property15Mode94True','ordinarySingleOverlayAmount1000','admittedSSFState0','noDuplicateOrReentrantEnter']);int(previousPercent64);if(state.entered||state.left||state.savedApplied114!==0)throw new RangeError('Fresh exact166170 instance required');
 return{nextPercent64:(previousPercent64+1000)|0,state:{entered:true,left:false,savedApplied114:1000}};
}
export function nativeArthurAuraMovementLeavePrepared(previousPercent64:number,state:NativeArthurAuraMovementInstance,contract:{property15Mode94True:true;admittedSameInstanceSSFState2:true;noDuplicateOrReentrantLeave:true}){
 guards(contract,['property15Mode94True','admittedSameInstanceSSFState2','noDuplicateOrReentrantLeave']);int(previousPercent64);int(state.savedApplied114);if(!state.entered||state.left)throw new RangeError('Live exact166170 instance required');
 return{nextPercent64:(previousPercent64-state.savedApplied114)|0,state:{...state,left:true}};
}
export function nativeArthurAuraMovementClockPrepared(requestedMs:number,independentUnitRateAndDuration:true){if(independentUnitRateAndDuration!==true||int(requestedMs)<0)throw new RangeError('Actual independent166170 clock required');return{storedActionMs:Math.min(requestedMs,1000),naturalStopRequested:requestedMs>1000,contributionRemainsUntilOwnLeave:true as const};}
export function nativeArthurAuraStartupPrepared(combineId:166120|166170,sourceRowCommonInitializerAndSnapshotAdmitted:true){if(![166120,166170].includes(combineId)||sourceRowCommonInitializerAndSnapshotAdmitted!==true)throw new RangeError('Selected non-immediate source row required');return{initializationUpdateRequested:false as const,normalUpdateInCurrentSnapshot:false as const,earliestNormalUpdate:'next-manager-pass' as const};}
