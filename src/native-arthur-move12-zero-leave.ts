export{NATIVE_ARTHUR_MOVE12_ZERO_LEAVE_SOURCE}from'./native-arthur-move12-zero-leave-profile';
/** Only the positively completed zero-XZ early Enter case. Other initializer
 * failures cannot inherit its completiontrue. Result publication scheduling and
 * generic event destruction remain separate from this context Leave no-op. */
export function nativeArthurMove12ZeroEnterLifecyclePrepared(g:{actualZeroXZInitializerSet1a4TrueAnd1a5True:true;freshCCFalseAndSameEventContext:true;literalCheckType0AndNoOverrides:true;nonMutatingCompletionAndPublicationCallbacks:true}){
 for(const k of['actualZeroXZInitializerSet1a4TrueAnd1a5True','freshCCFalseAndSameEventContext','literalCheckType0AndNoOverrides','nonMutatingCompletionAndPublicationCallbacks']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 return{completionValue:true as const,resultValid:true as const,contextLeavePositionRequest:null,commonContextCleanupRequired:false as const,republishAfterContextLeave:true as const,protectedStepRequired:false as const};
}
