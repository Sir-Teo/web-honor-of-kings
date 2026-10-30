/** Source-selected Event70 request construction; Action allocation/start is a separate edge. */
export const NATIVE_JUNGLE_BORN_REQUEST_PREPARE_SOURCE={url:'/reference/native-entities/jungle-born-request-prepare.json',sha256:'f4ec4e41cc4b951c811798c1b6d53f709aa635929909022d070b7e87d12aa525'} as const;
export interface NativeJungleBornRequestPreparationAdmission {
 actualEvent70RequestReachedAfterTimeGate:true;
 actualSelected50028Event70AndPassiveContextCallbacks:true;
 actualNullOwnerPoolFactoryResetAndSlotInitializer:true;
 actualUnchanged50028RowAndProgramName:true;
 actualEventSource70InvalidSoOwner58Selected:true;
 actualOriginalExecutionCopyAndNoReentrantMutation:true;
}
export function nativeJungleBornRequestPrepare(gates:{eventContextValid:boolean;ownerActorValid:boolean;executionContextValid:boolean;programNameNonzero:boolean},g:NativeJungleBornRequestPreparationAdmission){
 if(Object.values(gates).some(v=>typeof v!=='boolean')||Object.values(g).some(v=>v!==true)||!g.actualEvent70RequestReachedAfterTimeGate||!g.actualSelected50028Event70AndPassiveContextCallbacks||!g.actualNullOwnerPoolFactoryResetAndSlotInitializer||!g.actualUnchanged50028RowAndProgramName||!g.actualEventSource70InvalidSoOwner58Selected||!g.actualOriginalExecutionCopyAndNoReentrantMutation)throw new RangeError('Exact selected50028 fresh request preparation required');
 if(!gates.eventContextValid||!gates.ownerActorValid||!gates.executionContextValid||!gates.programNameNonzero)return null;
 return{passiveId:50028 as const,slotIndex:1 as const,executionType:1 as const,exposing1E9:false as const,allowCreate1EB:true as const,customActorMapCount:0 as const,managerCreateArgs:{arg2:1 as const,arg3:0 as const,arg5:true as const},unityActorRoles:['owner','owner'] as const,actionInstalled:false as const};
}
