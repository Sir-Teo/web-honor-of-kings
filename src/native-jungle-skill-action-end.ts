export interface NativeJungleActionHandle {readonly pointer:bigint;readonly generation:number;}
/** State at the final identity check, after any native owner notifications. */
export function nativeJungleSkillActionEndPrepared(current:NativeJungleActionHandle,ended:NativeJungleActionHandle,currentObjectGeneration:number,ordinarySkillF8Accepted:true){
 if(ordinarySkillF8Accepted!==true)throw new Error('Unadmitted SGSkill::Skill end callback');
 for(const h of[current,ended])if(typeof h.pointer!=='bigint'||h.pointer<0n||h.pointer>0xffffffffffffffffn||!Number.isInteger(h.generation)||h.generation<0||h.generation>0xffffffff)throw new Error('Invalid native handle');
 if(!Number.isInteger(currentObjectGeneration)||currentObjectGeneration<0||currentObjectGeneration>0xffffffff)throw new Error('Invalid native generation');
 const clears=current.pointer!==0n&&current.generation===currentObjectGeneration&&current.pointer===ended.pointer&&ended.generation===currentObjectGeneration;
 return{clears,current:clears?{pointer:0n,generation:0}:current};
}
