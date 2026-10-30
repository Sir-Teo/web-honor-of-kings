/** Literal selected raw-row descriptor leaf, before actual slot/context creation. */
export {NATIVE_JUNGLE_SLOT_DESCRIPTOR_SOURCE} from './native-jungle-slot-descriptor-profile';
export function nativeJungleSlotDescriptorPrepared(slot:number,row:{skillIds:readonly number[];passiveIds:readonly number[]}|null,g:{actualSelected2A1CD10Leaf:true;actualCurrentDifficultyLookupRowOrNull:true}){
 if(!Number.isInteger(slot)||slot<0||slot>10||g.actualSelected2A1CD10Leaf!==true||g.actualCurrentDifficultyLookupRowOrNull!==true||row&&(row.skillIds.length!==10||row.passiveIds.length!==10||[...row.skillIds,...row.passiveIds].some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647)))throw new RangeError('Exact selected raw-row slot descriptor required');
 const skillId=row&&slot<=9?row.skillIds[slot]!:0,passiveId=row&&slot<=9?row.passiveIds[slot]!:0;
 return{descriptor:[0,0,skillId,passiveId,0] as const,accepted:skillId>0||passiveId!==0,slotOwnedPassiveRequested:passiveId!==0,contextInstallationAdmitted:false as const};
}
