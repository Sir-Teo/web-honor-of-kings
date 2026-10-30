/** Exact two-role actor binding leaf. Input references are prepared snapshots;
 * this helper does not establish a current native UnityObject→ActorRoot link. */
export const NATIVE_JUNGLE_BORN_ACTOR_BINDING_SOURCE={url:'/reference/native-entities/jungle-born-actor-binding.json',sha256:'a6224b329c3db99b4a8334634db02c277c416fce408e8990d425d4618278846c'} as const;
export interface NativeJungleBornUnityRole {
 unityObjectId:string|null;
 unityGenerationValid:boolean;
 actorRootAt38:{id:string|null;generationValid:boolean}|null;
}
export interface NativeJungleBornActorBindingAdmission {
 actualOriginalBindActorAppendCopyAndGetterMethods:true;
 actualSuccessfulVectorReserveAndGrowthWhenNeeded:true;
 actualPreparedUnityHandlesAndValidUnityRoot38Fields:true;
 actualCanonicalNullRootHandle:true;
 actualTwoSourceUnityRolesAndNoLaterActorRemap:true;
 actualSameSnapshotAndNoReentrantMutation:true;
}
export function nativeJungleBornActorBindingPrepared(roles:readonly NativeJungleBornUnityRole[],g:NativeJungleBornActorBindingAdmission){
 if(roles.length!==2||Object.values(g).some(v=>v!==true)||!g.actualOriginalBindActorAppendCopyAndGetterMethods||!g.actualSuccessfulVectorReserveAndGrowthWhenNeeded||!g.actualPreparedUnityHandlesAndValidUnityRoot38Fields||!g.actualCanonicalNullRootHandle||!g.actualTwoSourceUnityRolesAndNoLaterActorRemap||!g.actualSameSnapshotAndNoReentrantMutation)throw new RangeError('Exact two-role prepared born Action binding required');
 const known=new Map<string,string>();
 for(const r of roles){
  if(typeof r.unityGenerationValid!=='boolean'||(r.unityObjectId!==null&&(typeof r.unityObjectId!=='string'||!r.unityObjectId))||(r.unityGenerationValid&&r.unityObjectId===null))throw new RangeError('Prepared UnityObject handle required');
  if(r.actorRootAt38&&(typeof r.actorRootAt38.generationValid!=='boolean'||(r.actorRootAt38.id!==null&&(typeof r.actorRootAt38.id!=='string'||!r.actorRootAt38.id))||(r.actorRootAt38.generationValid&&r.actorRootAt38.id===null)))throw new RangeError('Prepared nested ActorRoot handle required');
  if(r.unityGenerationValid){const key=r.unityObjectId!,v=JSON.stringify([r.actorRootAt38?.id??null,r.actorRootAt38?.generationValid??false]);if(known.has(key)&&known.get(key)!==v)throw new RangeError('Shared UnityObject must have one prepared nested handle snapshot');known.set(key,v);}
 }
 const unityObjectIds=roles.map(r=>r.unityGenerationValid?r.unityObjectId:null)as[string|null,string|null];
 const actorRootIds=roles.map(r=>r.unityGenerationValid&&r.actorRootAt38?.generationValid?r.actorRootAt38.id:null)as[string|null,string|null];
 return{unityObjectIds,actorRootIds,literalActor0:actorRootIds[0],boundRoleCount:2 as const,preservesNullSlots:true as const,actionInstalled:false as const,currentNativeBindingObserved:false as const};
}
