export {NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE} from './native-arthur-primary-readmission-profile';
export type NativeArthurPrimaryCombine=166100|166101;
export interface NativeArthurPrimaryExistingContext {
  combineId:number;
  contextGenerationValid:boolean;
  actionHandleValid:boolean;
  actionEnded231:boolean;
  alreadyStopped76:boolean;
  overlayCount:1;
}
function selectedActive(combineId:number,contexts:readonly NativeArthurPrimaryExistingContext[]){
  for(const c of contexts){
    if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||
      [c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Prepared exact context/generation/Action and overlay1 inputs required');
  }
  return contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===combineId&&c.actionHandleValid&&!c.actionEnded231);
}
function stopOrder(combineId:number,contexts:readonly NativeArthurPrimaryExistingContext[]){
  const indices:number[]=[];
  for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===combineId&&!c.alreadyStopped76)indices.push(i);}
  return indices;
}
/** Selected target-list admission only. Actual prior membership/Action lifetime
 * and executing the stop callbacks belong to the caller. No cast-ID dedup. */
export function nativeArthurPrimaryReadmissionPrepared(combineId:NativeArthurPrimaryCombine,contexts:readonly NativeArthurPrimaryExistingContext[],g:{
  originalTargetBuffListAndSourceGetter:true;originalRule2AndResolvedMaxOne:true;
  originalEmptyOriginatorFilter:true;noReentrantCallbacksDuringAdmission:true;
}){
  if(g.originalTargetBuffListAndSourceGetter!==true||g.originalRule2AndResolvedMaxOne!==true||g.originalEmptyOriginatorFilter!==true||g.noReentrantCallbacksDuringAdmission!==true||![166100,166101].includes(combineId))throw new RangeError('Original Arthur rule2/max1 target-list admission required');
  //2fd9b18 receives checkAction=true and checkStopped76=false. Context76 alone
  // is not its stopped test; the independently checked Action handle/231 is.
  const selected=selectedActive(combineId,contexts);
  if(selected<0)return{admitted:true,incomingOverlay:1 as const,selectedExistingIndex:null,stopIndicesInSourceOrder:[] as number[],permanentCastDedup:false as const};
  //Rule2 bulk remover is independent of that first getter: walk ALL exact-ID
  // valid target contexts backward, skip76; no source/caster filter supplied.
  const stopIndicesInSourceOrder=stopOrder(combineId,contexts);
  return{admitted:false,incomingOverlay:0 as const,selectedExistingIndex:selected,stopIndicesInSourceOrder,
    stopArgs:{arg1:0 as const,arg2:0 as const},selectedRowForcesImmediateStop:false as const,permanentCastDedup:false as const};
}

/** Same target-list gate, but source rule3 stops old then ADMITS new. Mark
 * action replacement does not itself erase a source-grouped mark unit. */
export function nativeArthurRule3ReadmissionPrepared(combineId:166000|166120|166130|166140|166141|166170,contexts:readonly NativeArthurPrimaryExistingContext[],g:{
  originalTargetBuffListAndSourceGetter:true;originalRule3ResolvedMaxOneAndStopFlagFalse:true;
  originalEmptyOriginatorFilter:true;noReentrantCallbacksDuringAdmission:true;
}){
  if(g.originalTargetBuffListAndSourceGetter!==true||g.originalRule3ResolvedMaxOneAndStopFlagFalse!==true||g.originalEmptyOriginatorFilter!==true||g.noReentrantCallbacksDuringAdmission!==true||![166000,166120,166130,166140,166141,166170].includes(combineId))throw new RangeError('Original selected Arthur rule3/max1 target-list admission required');
  const selected=selectedActive(combineId,contexts);
  return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selected<0?null:selected,
    stopIndicesInSourceOrder:selected<0?[]:stopOrder(combineId,contexts),stopArgs:{arg1:0 as const,arg2:0 as const},
    selectedRowForcesImmediateStop:false as const,contextReplacementProvesMarkUnitRemoval:false as const};
}
