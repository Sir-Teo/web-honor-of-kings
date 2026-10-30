/** Actual BuffContext-specific startup. Generic child/mark/passive D72 gates
 * are distinct; no Action rate or Tick eligibility is inferred here. */
export const NATIVE_BUFF_CONTEXT_STARTUP_SOURCE={url:'/reference/native-combat/buff-context-startup.json',sha256:'f0c9dba3303aea5cc8fa6064f1f7980aea9a4810219fd60e0222b9aeb0a31bf0'} as const;
export function nativeBuffContextStartupPrepared(input:{rowImmediateByte:number;levelD73Byte:number;fullFrameDeltaMs:number;validActionHandle:boolean},g:{actualBuffRow3B1ToOwner60AndOriginalTail:true;postDurationCallbackDoesNotMutateOwnerOrAction:true;actualFrameSynchr58Input:true}){
 const byte=(v:number)=>Number.isInteger(v)&&v>=0&&v<=255;
 if(!byte(input.rowImmediateByte)||!byte(input.levelD73Byte)||!Number.isInteger(input.fullFrameDeltaMs)||input.fullFrameDeltaMs<0||input.fullFrameDeltaMs>2147483647||typeof input.validActionHandle!=='boolean'||g.actualBuffRow3B1ToOwner60AndOriginalTail!==true||g.postDurationCallbackDoesNotMutateOwnerOrAction!==true||g.actualFrameSynchr58Input!==true)throw new RangeError('Exact BuffContext startup inputs required');
 const initialUpdate=input.validActionHandle&&(input.rowImmediateByte===1||(input.levelD73Byte&1)!==0);
 return{initialUpdate,initialDeltaMs:initialUpdate?input.fullFrameDeltaMs:0,postDurationCallbackRequested:input.validActionHandle};
}
