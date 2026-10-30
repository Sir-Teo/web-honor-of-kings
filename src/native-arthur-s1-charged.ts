/** Original charged branches under explicit prepared contexts; no collision query or HP application. */
import {NATIVE_ARTHUR_S1_CHARGED_PROFILE as P} from './native-arthur-s1-charged-profile';
import {nativeBuffContextStartupPrepared} from './native-buff-context-startup';
export {NATIVE_ARTHUR_S1_CHARGED_PROFILE} from './native-arthur-s1-charged-profile';
const yes=(x:unknown,label:string)=>{if(x!==true)throw new RangeError(`Unproved ${label}`);};
const i32=(x:number,label:string)=>{if(!Number.isInteger(x)||x< -2147483648||x>2147483647)throw new RangeError(`Signed32 ${label} required`);return x;};
export interface NativeArthurChargedPoint {x:number;y:number;z:number}
/** Mirrors signed32 differences and wrapping signed64 sum. Y is intentionally unused. */
export function nativeArthurChargedDistance31Prepared(source:NativeArthurChargedPoint,target:NativeArthurChargedPoint,a:{validResolvedSourceAndTargetHandles:true;samePackedCellOrBothCommonFrame:true;noTemplateOrParameterOverride:true}){
 yes(a.validResolvedSourceAndTargetHandles,'valid resolved actors');yes(a.samePackedCellOrBothCommonFrame,'common packed frame');yes(a.noTemplateOrParameterOverride,'literal distance template');
 for(const p of [source,target])for(const k of ['x','y','z']as const)i32(p[k],k);
 const dx=BigInt((source.x-target.x)|0),dz=BigInt((source.z-target.z)|0);
 return BigInt.asIntN(64,dx*dx+dz*dz)<16000000n;
}
export type NativeArthurPreparedTargetCategory='hero'|'ordinary-minion'|'advanced-monster'|'organ';
/** These category names require the original raw ActorType/controller row classification.
 * No special summoned actor, selection/config/skin/reference override or live-context inference. */
export function nativeArthurChargedTypePredicatesPrepared(category:NativeArthurPreparedTargetCategory,a:{ordinarySourceHero:true;validCategoryControllerAndStaticRow:true;sourceDefaultAggregateContextAndLiteralFlags:true}){
 yes(a.ordinarySourceHero,'ordinary sourceHero');yes(a.validCategoryControllerAndStaticRow,'exact category/controller/static row');yes(a.sourceDefaultAggregateContextAndLiteralFlags,'default aggregate context');
 if(!['hero','ordinary-minion','advanced-monster','organ'].includes(category))throw new RangeError('Unadmitted category');
 return {source29:true,target30:category!=='organ',silenceFilter:category!=='organ',markFilter:category==='hero',basePacketControlFilter:category==='ordinary-minion'}as const;
}
/** bGrowthType2 resolves SOURCE SkillComponent slot1. +A4=true virtual storage
 * decoding is deliberately outside this raw-storage subset. This is not soul level. */
export function nativeArthurChargedBonusFromSlot1Prepared(input:{rawSlotLevel:number;slotFlag36:boolean;slotFlagA4:false;actualSourceSlot1Resolved:true;unchangedRowNoGrowthOverrideAndSingleOverlay:true}){
 yes(input.actualSourceSlot1Resolved,'actual source slot1');yes(input.unchangedRowNoGrowthOverrideAndSingleOverlay,'ordinary growth');
 if(input.slotFlagA4!==false||typeof input.slotFlag36!=='boolean')throw new RangeError('Explicit raw slot storage required');
 const raw=i32(input.rawSlotLevel,'raw slot level');if(raw<0||raw>2147483646)throw new RangeError('Nonnegative nonoverflowing raw slot level required');
 const resolvedGrowthLevel=(raw+Number(input.slotFlag36))|0;
 return {sourceSlot:1 as const,resolvedGrowthLevel,growth:Math.imul(65,resolvedGrowthLevel-1),physicalBaseline:(325+Math.imul(65,resolvedGrowthLevel-1))|0};
}
export type NativeArthurChargedCombine=166100|166101|166120|166130|166140|166141|166170|166190;
/** Request created INSIDE an existing ActionManager snapshot. No caller may
 * infer immediate execution from a zero duration or substitute wall time. */
export function nativeArthurChargedStartupPrepared(combineId:NativeArthurChargedCombine,fullFrameDeltaMs:number,a:{actualOrdinaryBuffInitializationAndUnitRate:true;contextD730False:true;requestInsideCurrentManagerSnapshot:true;noStopOrReplacementDuringStartup:true}){
 yes(a.actualOrdinaryBuffInitializationAndUnitRate,'ordinary initialization/unit rate');yes(a.contextD730False,'context d73 false');yes(a.requestInsideCurrentManagerSnapshot,'snapshot ownership');yes(a.noStopOrReplacementDuringStartup,'successful startup');
 i32(fullFrameDeltaMs,'full frame delta');if(fullFrameDeltaMs<0)throw new RangeError('Nonnegative frame delta required');
 const row=P.rows.find(r=>r.combineId===combineId);if(!row)throw new RangeError('Selected charged combine required');
 const startup=nativeBuffContextStartupPrepared({rowImmediateByte:row.immediateExecute?1:0,levelD73Byte:0,fullFrameDeltaMs,validActionHandle:true},{actualBuffRow3B1ToOwner60AndOriginalTail:true,postDurationCallbackDoesNotMutateOwnerOrAction:true,actualFrameSynchr58Input:true});
 return {combineId,initialUpdate:startup.initialUpdate,initialDeltaMs:startup.initialDeltaMs,localZeroEventsCanEnter:startup.initialUpdate&&fullFrameDeltaMs>0,currentSnapshotOrdinaryPass:false,nextOrdinaryPass:'later-manager-snapshot' as const,immediateStop:row.immediateStop};
}
/** Only resolved Tick events at local0. Duration entry/leave, whole-window
 * skips and conditional activation clocks must use their own runner. */
export function nativeArthurChargedZeroTickPrepared(actualRelativeMs:number,alreadyConsumed:boolean,a:{actualClampedUnitRateActionClock:true;actualConditionAdmitted:true}){
 yes(a.actualClampedUnitRateActionClock,'actual clamped action clock');yes(a.actualConditionAdmitted,'actual condition');i32(actualRelativeMs,'local clock');if(actualRelativeMs<0||typeof alreadyConsumed!=='boolean')throw new RangeError('Nonnegative clock and consumed flag required');
 const enter=!alreadyConsumed&&actualRelativeMs>0;return {enter,consumed:alreadyConsumed||enter};
}
