import {nativeHouYiStrengthenedBulletPrepared} from './native-hou-yi-strengthened-selection';
function admit(a:object,keys:readonly string[]){for(const k of keys)if((a as Record<string,unknown>)[k]!==true)throw new RangeError(`Unadmitted ${k}`);}
/** Name index belongs to accepted component dispatch, before spawn success.
 * Caller supplies actual candidate order and accepts all preceding native gates. */
export function nativeHouYiS1ExtraAcceptedName(previousAcceptedCount:number,masks:readonly number[],a:{actualA4ExtraComponentAndAcceptedDispatch:true;ordinarySourceArraysAndNoFieldOverrides:true;actualFunction113MapAndSlot0Resolved:true;ordinaryExecution1e8FalseNoRandomOverride:true}){
 admit(a,['actualA4ExtraComponentAndAcceptedDispatch','ordinarySourceArraysAndNoFieldOverrides','actualFunction113MapAndSlot0Resolved','ordinaryExecution1e8FalseNoRandomOverride']);if(!Number.isInteger(previousAcceptedCount)||previousAcceptedCount<0||previousAcceptedCount>=2147483647)throw new RangeError('Unwrapped ordinary component accepted count required');const acceptedCount=previousAcceptedCount+1,index=acceptedCount%2,strengthened=nativeHouYiStrengthenedBulletPrepared(masks,0);return{acceptedCount,index,programName:(strengthened?['a4b11s','a4b12s']:['a4b11','a4b12'])[index]!,spawnSuccessOrDamageAdmitted:false as const};
}
/** Exact current-target identity predicate under valid live source handles.
 * This is execution+118, not a UI selection or nearest-unit substitute. */
export function nativeHouYiS1ExtraRejectsCurrentTarget(candidate:{pointer:bigint;generation:number},executionTarget:{pointer:bigint;generation:number}|null,a:{validCandidateAndExecutionHandles:true;unchangedA4ExtraFilterCurrentTargetTrue:true}){
 admit(a,['validCandidateAndExecutionHandles','unchangedA4ExtraFilterCurrentTargetTrue']);for(const h of[candidate,...(executionTarget?[executionTarget]:[])])if(h.pointer<=0n||!Number.isInteger(h.generation)||h.generation<0||h.generation>0xffffffff)throw new RangeError('Valid source pointer/generation required');return executionTarget!==null&&candidate.pointer===executionTarget.pointer&&candidate.generation===executionTarget.generation;
}
/** Mode0 picks a random starting index and consecutive entries, wrapping.
 * Native RNG state and upstream vector construction are not reconstructed. */
export function nativeHouYiS1ExtraSelectedIndices(candidateCount:number,preparedRandomStart:number|null,a:{actualFilteredSourceCandidateVector:true;unchangedSelectMode0Budget2:true;nativeRandomRangeResultAdmitted:true}){
 admit(a,['actualFilteredSourceCandidateVector','unchangedSelectMode0Budget2','nativeRandomRangeResultAdmitted']);if(!Number.isInteger(candidateCount)||candidateCount<0||candidateCount>65535)throw new RangeError('Ordinary uint16 candidate count required');if(candidateCount<=2)return Array.from({length:candidateCount},(_,i)=>i);if(preparedRandomStart===null||!Number.isInteger(preparedRandomStart)||preparedRandomStart<0||preparedRandomStart>=candidateCount)throw new RangeError('Prepared native random(range=count) result required');return[preparedRandomStart,(preparedRandomStart+1)%candidateCount];
}
