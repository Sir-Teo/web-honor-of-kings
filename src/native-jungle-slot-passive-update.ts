/** Prepared single slot-owned type0 passive update; event/AGE execution stays external. */
export {NATIVE_JUNGLE_SLOT_PASSIVE_UPDATE_SOURCE} from './native-jungle-slot-passive-update-profile';
export function nativeJungleSlotPassiveUpdatePrepared(deltaMs:number,slotCounter:number,eventGenerationMatches:boolean,g:{actualInstalledSingleType0ContextAndSourceSlot:true;actualValidOwnerAndSkill:true;actualPrefixInertAndNoReentrantMutation:true}){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>0xffffffff||!Number.isInteger(slotCounter)||slotCounter< -2147483648||slotCounter>2147483647||typeof eventGenerationMatches!=='boolean'||g.actualInstalledSingleType0ContextAndSourceSlot!==true||g.actualValidOwnerAndSkill!==true||g.actualPrefixInertAndNoReentrantMutation!==true)throw new RangeError('Exact prepared slot passive update required');
 return{eventUpdateDeltaMs:slotCounter===0&&eventGenerationMatches?deltaMs:null,actionCreationAdmitted:false as const};
}
