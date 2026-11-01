/** Original37a0330/37a080c/37a0fb4, ordinary uint16 domain and source budgets.
 * Exact vector construction/native RNG state remain caller responsibilities;
 * a prepared browser range sample must never be called observed native RNG. */
export function nativeAngelaMode0SelectedIndicesPrepared(candidateCount:number,budget:1|32,preparedRangeSample:number|null,
 admission:{unchangedMode0AndSourcePositiveBudget:true;suppliedVectorAndRangeSample:true;noDynamicSelectionOverrides:true}){
 for(const k of ['unchangedMode0AndSourcePositiveBudget','suppliedVectorAndRangeSample','noDynamicSelectionOverrides']as const)if(admission[k]!==true)throw new RangeError('Prepared source mode0 selection required');
 if(!Number.isInteger(candidateCount)||candidateCount<0||candidateCount>65535||budget!==1&&budget!==32)throw new RangeError('Ordinary uint16 count and selected source budget1/32 required');
 if(candidateCount<=budget)return Array.from({length:candidateCount},(_,i)=>i);
 if(preparedRangeSample===null||!Number.isInteger(preparedRangeSample)||preparedRangeSample<0||preparedRangeSample>=candidateCount)throw new RangeError('Prepared random(range=count) result required');
 return Array.from({length:budget},(_,i)=>(preparedRangeSample+i)%candidateCount);
}
