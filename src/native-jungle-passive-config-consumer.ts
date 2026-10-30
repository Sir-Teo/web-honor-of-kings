/** Source Skill78 ordered passive requests; configuration installation remains external. */
export {NATIVE_JUNGLE_PASSIVE_CONFIG_CONSUMER_SOURCE} from './native-jungle-passive-config-consumer-profile';
export function nativeJunglePassiveConfigRequestsPrepared(
 fieldsA4ThroughB4:readonly number[], actorGlobalId:number,
 guard:{actualPostPrecedingCallbackOwnerConfigSkillAndHolder:true;sourceConfigFieldsA4ThroughB4:true;noInterveningOwnerConfigOrObserverMutation:true},
){
 if(fieldsA4ThroughB4.length!==5||fieldsA4ThroughB4.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647)||!Number.isInteger(actorGlobalId)||actorGlobalId<0||actorGlobalId>0xffffffff||guard.actualPostPrecedingCallbackOwnerConfigSkillAndHolder!==true||guard.sourceConfigFieldsA4ThroughB4!==true||guard.noInterveningOwnerConfigOrObserverMutation!==true)throw new RangeError('Exact prepared five-field passive consumer inputs required');
 return {requests:fieldsA4ThroughB4.flatMap((id,index)=>id===0?[]:[{id,sourceFieldOffset:0xa4+index*4,argument2:3 as const,argument3:actorGlobalId,argument4:16 as const}]),allocationOrActivationAdmitted:false as const};
}
