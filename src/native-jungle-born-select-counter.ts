/** Literal source ForbidSelect ID15 counter leaf; not a buff lifecycle manager. */
export const NATIVE_JUNGLE_BORN_SELECT_COUNTER_SOURCE={url:'/reference/native-entities/jungle-born-select-counter.json',sha256:'7f6c81c45bee437173636f0d2d1795a62150cd6df611a112407a9cd04886ea0d'} as const;
export function nativeJungleBornSelectCounterPrepared(oldCount:number,restoreArgument:boolean,g:{actualValidEventActorAndController:true;literalTemplateD6TrueWithoutOverrides:true;actualSharedCallbackDeliveredOnce:true;observerDoesNotMutateCount:true}){
 if(!Number.isInteger(oldCount)||oldCount< -2147483648||oldCount>2147483647||typeof restoreArgument!=='boolean'||g.actualValidEventActorAndController!==true||g.literalTemplateD6TrueWithoutOverrides!==true||g.actualSharedCallbackDeliveredOnce!==true||g.observerDoesNotMutateCount!==true)throw new RangeError('Exact prepared source forbidSelect contribution required');
 const count=(oldCount+(restoreArgument?-1:1))|0;
 return{controlId:15 as const,controllerByteOffset:0x278,count,observerRequest:{controlId:15 as const,added:restoreArgument?0 as const:1 as const},passesSpecificRule1NonpositiveCounterGate:count<=0};
}
