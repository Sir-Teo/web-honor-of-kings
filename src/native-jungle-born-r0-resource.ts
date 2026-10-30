/** Source-selected cached R0 resource. Allocation, runtime binding and ticking remain separate. */
export const NATIVE_JUNGLE_BORN_R0_RESOURCE_SOURCE={url:'/reference/native-entities/jungle-born-r0-resource.json',sha256:'49bb7ec266a7342a5b22f7a5c470a0a1a8c5f8fd9c857d20ba1a8e56fcc91fd4'} as const;
export const NATIVE_JUNGLE_BORN_R0_RESOURCE_PROFILE={programKey:'136ceff7a1c899f3',programSourceSha256:'473a035186e1de180c5393a55425605b582c8f868c3a38b1d77c16a3401d6d47',durationMs:500,trackId:0,trackEnabled:true,runtimeClassHash:'0x353f4812',runtimeClassSize:344,registeredTemplateClassHash:'0x03dfa02a',runtimeFactoryRva:'0x39eded0',event:{startMs:0,durationMs:0,targetId:0,objId:-1,triggerId:-1,selfIds:[900032,0,0],probabilities:[100,100,100],targetIds:[0,0,0],useBuffLayer:false,referencedProperties:false}} as const;
export function nativeJungleBornR0ResourcePrepared(s:{cacheBucketFound:boolean;resourceGenerationValid:boolean;literalTemplateCompatible:boolean},g:{actualSelected50028NameAndOriginalCacheResolver:true;actualDictionaryProviderNoLoadBranchAndHash:true;actualTypedSnapshotAndNoInterveningMutation:true}){
 if([s.cacheBucketFound,s.resourceGenerationValid,s.literalTemplateCompatible].some(v=>typeof v!=='boolean')||g.actualSelected50028NameAndOriginalCacheResolver!==true||g.actualDictionaryProviderNoLoadBranchAndHash!==true||g.actualTypedSnapshotAndNoInterveningMutation!==true)throw new RangeError('Exact prepared50028 R0 resource lookup required');
 if(!s.cacheBucketFound)return{kind:'requires-resource-loader' as const,actionInstalled:false as const};
 if(!s.resourceGenerationValid)return{kind:'requires-resource-reload' as const,actionInstalled:false as const};
 if(!s.literalTemplateCompatible)throw new RangeError('Changed R0 template/runtime-class profile is not admitted');
 return{kind:'prepared-r0' as const,profile:NATIVE_JUNGLE_BORN_R0_RESOURCE_PROFILE,actionInstalled:false as const,runtimeBindStillRequired:true as const,firstTickDelivered:false as const};
}
