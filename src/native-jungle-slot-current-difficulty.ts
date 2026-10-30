/** The slot descriptor raw getter uses current context, without static-builder retry1. */
export {NATIVE_JUNGLE_SLOT_CURRENT_DIFFICULTY_SOURCE} from './native-jungle-slot-current-difficulty-profile';
export function nativeJungleSlotCurrentDifficultyKeyPrepared(cfgId:number,currentDifficulty:number,g:{actualSelectedRawSlotGetter:true;actualCurrentContextDifficulty:true}){
 if(!Number.isInteger(cfgId)||cfgId<0||cfgId>0xffffffff||!Number.isInteger(currentDifficulty)||currentDifficulty< -2147483648||currentDifficulty>2147483647||g.actualSelectedRawSlotGetter!==true||g.actualCurrentContextDifficulty!==true)throw new RangeError('Exact prepared source slot lookup key required');
 return{lookupKey:BigInt.asUintN(64,(BigInt(cfgId)<<32n)+BigInt(currentDifficulty)),cfgId,currentDifficulty,missingRowRetryDifficulty:null,contextInstallationAdmitted:false as const};
}
