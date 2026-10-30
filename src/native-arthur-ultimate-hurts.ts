import type {NativeArthurPrimaryExistingContext} from './native-arthur-primary-readmission';
import {nativeArthurChargedTypePredicatesPrepared,type NativeArthurPreparedTargetCategory} from './native-arthur-s1-charged';
export {NATIVE_ARTHUR_ULTIMATE_HURTS_SOURCE} from './native-arthur-ultimate-hurts-profile';
export function nativeArthurUltimateHurtReadmissionPrepared(combineId:166300|166310,contexts:readonly NativeArthurPrimaryExistingContext[],g:{originalTargetListGetterEmptyOriginatorAndRule3MaxOne:true;noReentrantCallbacks:true}){
 if(![166300,166310].includes(combineId)||g.originalTargetListGetterEmptyOriginatorAndRule3MaxOne!==true||g.noReentrantCallbacks!==true)throw new RangeError('Original ultimate rule3/max1 required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Exact prepared target contexts required');
 const selectedExistingIndex=contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===combineId&&c.actionHandleValid&&!c.actionEnded231),stopIndicesInSourceOrder:number[]=[];
 if(selectedExistingIndex>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===combineId&&!c.alreadyStopped76)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selectedExistingIndex<0?null:selectedExistingIndex,stopIndicesInSourceOrder,forcesImmediateStop:false as const};
}
/** Exact literal flags104/105/109/10e match independently executed ultimate
 * filters; omitted/explicit operator3/0 does not alter these category gates. */
export function nativeArthurUltimateHurtControlCategoryPrepared(category:NativeArthurPreparedTargetCategory,ordinaryLiteralValidCategoryAndNoOverride:true){
 if(ordinaryLiteralValidCategoryAndNoOverride!==true)throw new RangeError('Actual ordinary native category required');
 return nativeArthurChargedTypePredicatesPrepared(category,{ordinarySourceHero:true,validCategoryControllerAndStaticRow:true,sourceDefaultAggregateContextAndLiteralFlags:true}).basePacketControlFilter;
}
