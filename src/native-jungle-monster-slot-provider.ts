/** Source ActorType1 branch, subject to actual selected provider and table-result inputs. */
import {nativeJungleSlotDescriptorPrepared} from './native-jungle-slot-descriptor';
import {nativeJungleSlotCurrentDifficultyKeyPrepared} from './native-jungle-slot-current-difficulty';
export {NATIVE_JUNGLE_MONSTER_SLOT_PROVIDER_SOURCE} from './native-jungle-monster-slot-provider-profile';
export function nativeJungleMonsterSlotProviderPrepared(
 meta:{actorType:1;cfgId:number;difficultyByte:number},slot:number,currentDifficulty:number,
 row:{cfgId:number;difficulty:number;skillIds:readonly number[];passiveIds:readonly number[]}|null,
 g:{actualSelectedProvider78Is2A1BAF4:true;actualCurrentContextAndRawTableResult:true;stablePreparedInputs:true},
){
 if(meta.actorType!==1||!Number.isInteger(meta.difficultyByte)||meta.difficultyByte<0||meta.difficultyByte>255||g.actualSelectedProvider78Is2A1BAF4!==true||g.actualCurrentContextAndRawTableResult!==true||g.stablePreparedInputs!==true||row&&(row.cfgId!==meta.cfgId||row.difficulty!==currentDifficulty))throw new RangeError('Exact source Monster1 provider/current table result required');
 const key=nativeJungleSlotCurrentDifficultyKeyPrepared(meta.cfgId,currentDifficulty,{actualSelectedRawSlotGetter:true,actualCurrentContextDifficulty:true});
 const result=nativeJungleSlotDescriptorPrepared(slot,row,{actualSelected2A1CD10Leaf:true,actualCurrentDifficultyLookupRowOrNull:true});
 return{...result,lookupKey:key.lookupKey,selectedLeafRva:0x2a1cd10 as const,missingRowRetryDifficulty:null};
}
