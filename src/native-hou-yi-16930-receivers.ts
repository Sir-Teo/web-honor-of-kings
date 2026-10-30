import {NATIVE_HOU_YI_16930_RECEIVER_ROWS as ROWS} from './native-hou-yi-16930-receivers-profile';
import type {NativeArthurPrimaryExistingContext} from './native-arthur-primary-readmission';
import type {NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
import {nativeArthurOrdinaryBuffStartupPrepared} from './native-arthur-cross-family-order';
export {NATIVE_HOU_YI_16930_RECEIVERS_SOURCE,NATIVE_HOU_YI_16930_RECEIVER_ROWS} from './native-hou-yi-16930-receivers-profile';
export type NativeHouYi16930ReceiverCombine=169300|169310|169320|169390|169391|169392|169393|169394|169395|169396;
export function nativeHouYi16930ReceiverRow(combineId:NativeHouYi16930ReceiverCombine){const r=ROWS.find(r=>r.combineId===combineId);if(!r)throw new RangeError('Selected original ultimate receiver required');return r;}
export function nativeHouYi16930ReceiverStartupPrepared(combineId:NativeHouYi16930ReceiverCombine,fullFrameDeltaMs:number,actualLevelD73:boolean,g:{ordinaryUnmodifiedUnitRateFreshBuffContext:true;requestInsideExistingSnapshot:true;noStopReplacementOrOverrideDuringStartup:true}){
 if(g.ordinaryUnmodifiedUnitRateFreshBuffContext!==true||g.requestInsideExistingSnapshot!==true||g.noStopReplacementOrOverrideDuringStartup!==true)throw new RangeError('Actual ordinary receiver startup required');const row=nativeHouYi16930ReceiverRow(combineId);
 return{...nativeArthurOrdinaryBuffStartupPrepared(row.immediateExecute,actualLevelD73,fullFrameDeltaMs,{actualOrdinaryActivationAfterRegistrationAndTargetListAppend:true,validSameActionAndUnmutatedFrameReceiver:true}),nominalMs:row.nominalMs,immediateStop:false as const,currentSnapshotOrdinaryUpdate:false as const};
}
/** Actual source109/10e flags admit Hero/minion and reject advanced/Organ.
 * Category requires native ActorType/controller/static row preparation. */
export function nativeHouYi16930ReceiverControlCategoryPrepared(category:NativeArthurPreparedTargetCategory,actualLiteralFilterAndOrdinaryCategory:true){
 if(actualLiteralFilterAndOrdinaryCategory!==true||!['hero','ordinary-minion','advanced-monster','organ'].includes(category))throw new RangeError('Actual ordinary receiver category required');return category==='hero'||category==='ordinary-minion';
}
export function nativeHouYi16930ReceiverReadmissionPrepared(combineId:NativeHouYi16930ReceiverCombine,contexts:readonly NativeArthurPrimaryExistingContext[],g:{originalTargetListGetterEmptyOriginatorRule3MaxOne:true;noReentrantStopOrListMutation:true}){
 nativeHouYi16930ReceiverRow(combineId);if(g.originalTargetListGetterEmptyOriginatorRule3MaxOne!==true||g.noReentrantStopOrListMutation!==true)throw new RangeError('Original receiver rule3/max1 required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Prepared original target contexts required');
 const selectedExistingIndex=contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===combineId&&c.actionHandleValid&&!c.actionEnded231),stopIndicesInSourceOrder:number[]=[];
 if(selectedExistingIndex>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===combineId&&!c.alreadyStopped76)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selectedExistingIndex<0?null:selectedExistingIndex,stopIndicesInSourceOrder,forcesImmediateStop:false as const};
}
