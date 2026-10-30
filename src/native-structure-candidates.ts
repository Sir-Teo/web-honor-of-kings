export {NATIVE_STRUCTURE_CANDIDATE_SOURCE} from './native-structure-candidate-profile';
export interface NativeStructureCandidateHandle{pointer:bigint;generation:number}
export interface NativeStructureCandidateAdmission{
 originalStructureHitTickAndDefaultBudgetZero:true;
 executionVictimAdmissionResolved:true;
 triggerShapeQueryAndNativeFiltersResolved:true;
 noCandidateTemplateOrContextOverrides:true;
}
function handle(h:NativeStructureCandidateHandle){if(typeof h.pointer!=='bigint'||h.pointer<=0n||h.pointer>0xffffffffffffffffn||!Number.isInteger(h.generation)||h.generation<0||h.generation>0xffffffff)throw new RangeError('Actual raw64 pointer and generation32 required');return h;}
/** Source local Tick merge only: execution victim first, then accepted trigger
 * query candidates in order, unique by raw pointer AND generation. Preserves
 * native tags. No implicit enemy/collision/target-validity or HP admission. */
export function nativeMergeStructureHitCandidates(executionVictim:NativeStructureCandidateHandle|undefined,filteredTriggerCandidates:readonly NativeStructureCandidateHandle[],g:NativeStructureCandidateAdmission){
 if(g.originalStructureHitTickAndDefaultBudgetZero!==true||g.executionVictimAdmissionResolved!==true||g.triggerShapeQueryAndNativeFiltersResolved!==true||g.noCandidateTemplateOrContextOverrides!==true)throw new RangeError('Actual source initial/query candidate and budget admissions required');
 const result:NativeStructureCandidateHandle[]=executionVictim?[{...handle(executionVictim)}]:[];
 for(const candidate of filteredTriggerCandidates){const h=handle(candidate);if(!result.some(old=>old.pointer===h.pointer&&old.generation===h.generation))result.push({...h});}
 return{candidates:result,damageCommitted:false as const};
}
