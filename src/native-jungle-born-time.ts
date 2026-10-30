/** Prepared source50028 time-event branch only. This transports an Action request;
 * caller owns actual event installation, controller clock and Action startup. */
export const NATIVE_JUNGLE_BORN_TIME_SOURCE={url:'/reference/native-entities/jungle-born-time-update.json',sha256:'5ad0877cb44e41dd6476a159e44c8af848bc981b647a1475fb03aaac8d68cf25'} as const;
export interface NativeJungleBornTimeState {requestCount:0|1;elapsedMs:number}
export const createNativeJungleBornTime=():NativeJungleBornTimeState=>({requestCount:0,elapsedMs:0});
export function nativeJungleBornTimeStepPrepared(state:NativeJungleBornTimeState,deltaMs:number,g:{actualInstalledPhysicalTimeEventParametersZeroOneThenFiveZeros:true;actualZeroCooldownEmptyConditionsDependencyAndSharingGroup:true;actualControllerUpdateDeliveredInMilliseconds:true;noReentrantMutationOrReset:true}){
 if(Object.values(g).some(v=>v!==true)||g.actualInstalledPhysicalTimeEventParametersZeroOneThenFiveZeros!==true||g.actualZeroCooldownEmptyConditionsDependencyAndSharingGroup!==true||g.actualControllerUpdateDeliveredInMilliseconds!==true||g.noReentrantMutationOrReset!==true)throw new RangeError('Exact installed ordinary born time-event branch required');
 if((state.requestCount!==0&&state.requestCount!==1)||!Number.isInteger(state.elapsedMs)||state.elapsedMs<0||state.elapsedMs>2147483647||(!state.requestCount&&state.elapsedMs!==0)||!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647)throw new RangeError('Prepared source clock and count required');
 if(state.requestCount===1)return{state:{...state},actionRequest:null};
 return{state:{requestCount:1 as const,elapsedMs:deltaMs},actionRequest:{passiveId:50028 as const,programKey:'136ceff7a1c899f3',logicalPath:'Prefab_Characters/Prefab_Hero/commonresource/R0',actionInstalled:false as const}};
}
