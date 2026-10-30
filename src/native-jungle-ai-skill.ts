/** Source-bound ObjAgent predicates. Caller admits the registered methods and owner layouts. */
export interface NativeJungleAiSkillAdmission { readonly sourceObjAgentMethodsAccepted:true; readonly ownerSkillComponentAccepted:true; }
function admit(a:NativeJungleAiSkillAdmission){if(a.sourceObjAgentMethodsAccepted!==true||a.ownerSkillComponentAccepted!==true)throw new Error('Unadmitted ObjAgent method/owner');}
export function nativeJungleSkillCompletedPrepared(useHandleValid:boolean,actionHandleValid:boolean,a:NativeJungleAiSkillAdmission){admit(a);return !useHandleValid||!actionHandleValid;}
export function nativeJungleSkillCdReadyPrepared(slotHandleValid:boolean,baseContextHandleValid:boolean,baseConfigPresent:boolean,ready35:number,a:NativeJungleAiSkillAdmission){
 admit(a);if(!Number.isInteger(ready35)||ready35<0||ready35>255)throw new Error('Expected native byte');
 return slotHandleValid&&baseContextHandleValid&&baseConfigPresent&&ready35!==0;
}
