/** Only source early-return paths are admitted. Valid nonnull cache execution is excluded. */
export function nativeJungleSkillCacheTickEarlyReturnPrepared(actorHandleValid:boolean,skillComponentHandleValid:boolean,cache:'null'|'stale'|'valid',sourceEventAndComponentAccepted:true){
 if(sourceEventAndComponentAccepted!==true||![true,false].includes(actorHandleValid)||![true,false].includes(skillComponentHandleValid)||!['null','stale','valid'].includes(cache))throw new Error('Unadmitted cache event');
 if(actorHandleValid&&skillComponentHandleValid&&cache==='valid')throw new Error('Nonnull valid cache execution is unimplemented');
 return{cacheDispatches:0 as const};
}
