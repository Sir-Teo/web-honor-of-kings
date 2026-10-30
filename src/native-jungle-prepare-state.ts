/** Numeric message12 branch only. Does not infer a jungle component or the
 * meaning/effects of its object's virtual28 state callback. */
export const NATIVE_JUNGLE_PREPARE_STATE_SOURCE={url:'/reference/native-entities/jungle-prepare-state.json',sha256:'65f7f91a613fb1f1cf262bd9f91d7c3185351e3035495848189938b01f04fd0e'} as const;
export function nativeJunglePrepareMessage12Prepared(messageByte:number,component:{pointerPresent:boolean;generationMatches:boolean;stateByte:number|null},g:{actualSelectedOriginalMessage12HandlerAndComponentRoute:true;noReentrantStateMutation:true}){
 if(g.actualSelectedOriginalMessage12HandlerAndComponentRoute!==true||g.noReentrantStateMutation!==true||!Number.isInteger(messageByte)||messageByte<0||messageByte>255||typeof component.pointerPresent!=='boolean'||typeof component.generationMatches!=='boolean')throw new RangeError('Exact prepared message12 path required');
 if(!component.pointerPresent||!component.generationMatches){if(component.stateByte!==null)throw new RangeError('Unresolved component cannot supply a state byte');return{stateByte:null,callback:null};}
 const old=component.stateByte;if(old===null||!Number.isInteger(old)||old<0||old>255)throw new RangeError('Actual byte9 state required');
 const next=(messageByte&1)?2:old===2?3:old;
 return{stateByte:next,callback:next===old?null:{oldStateByte:old,newStateByte:next}};
}
