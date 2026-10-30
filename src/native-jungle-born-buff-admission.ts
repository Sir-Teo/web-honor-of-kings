export const NATIVE_JUNGLE_BORN_BUFF_ADMISSION_SOURCE={url:'/reference/native-entities/jungle-born-buff-admission.json',sha256:'a01dafcb2dff0c5a1de3c14872a07e1bcf6ab96b2312cb1f74562df955c298cb'} as const;
export interface NativeJungleBornExistingContext {combineId:number;contextGenerationValid:boolean;actionHandleValid:boolean;actionEnded:boolean;alreadyStopped:boolean;overlayCount:1}
/** Exact900032 rule3/max1 target-owned admission. Stop requests do not imply
 * synchronous contribution cleanup; caller owns real stop/Action disposal. */
export function nativeJungleBornBuffReadmissionPrepared(contexts:readonly NativeJungleBornExistingContext[],g:{actualTargetListAndEmptyOriginatorFilter:true;actual900032Rule3MaxOneNoDisableStop:true;noReentrantCallbacks:true}){
 if(g.actualTargetListAndEmptyOriginatorFilter!==true||g.actual900032Rule3MaxOneNoDisableStop!==true||g.noReentrantCallbacks!==true)throw new RangeError('Exact900032 target-owned admission required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded,c.alreadyStopped].some(v=>typeof v!=='boolean'))throw new RangeError('Prepared exact context state required');
 const selectedExistingIndex=contexts.findIndex(c=>c.contextGenerationValid&&c.combineId===900032&&c.actionHandleValid&&!c.actionEnded),stopIndicesInSourceOrder:number[]=[];
 if(selectedExistingIndex>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.contextGenerationValid&&c.combineId===900032&&!c.alreadyStopped)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,incomingOverlay:1 as const,selectedExistingIndex:selectedExistingIndex<0?null:selectedExistingIndex,stopIndicesInSourceOrder,stopArgs:{arg1:0,arg2:0},forcesImmediateLeave:false as const};
}
