export const NATIVE_STRUCTURE_QUERY_FILTER_SOURCE={url:'/reference/native-combat/structure-query-filter.json',sha256:'a7566e1f6c563ae4d02eedee29829ab0392db29d0c7af3f0a3c2bcca0f7f1d19'} as const;
/** Only36e9070 after the native shape query; false is not final hurt admission.
 * Candidate386 and C8+172 intentionally retain source offsets as their semantics
 * are not established by this bounded filter. */
export function nativeStructureDefaultTriggerCandidateRejected(input:{candidateHandleValid:boolean;sourceHandleValid:boolean;candidateActorType:number;candidateSubtype172:number;candidateFlag386:boolean},admission:{selectedOriginalStructureHitTick:true;unchangedConstructorFilterDefaults:true;noTemplateOrContextFieldReferences:true;sourceShapeQueryAlreadyAdmitted:true}){
 for(const k of ['selectedOriginalStructureHitTick','unchangedConstructorFilterDefaults','noTemplateOrContextFieldReferences','sourceShapeQueryAlreadyAdmitted']as const)if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
 for(const k of ['candidateHandleValid','sourceHandleValid','candidateFlag386']as const)if(typeof input[k]!=='boolean')throw new RangeError('Resolved native flags required');
 if(!Number.isInteger(input.candidateActorType)||input.candidateActorType<0||input.candidateActorType>2147483647||!Number.isInteger(input.candidateSubtype172)||input.candidateSubtype172<0||input.candidateSubtype172>255)throw new RangeError('Native type32/subtype8 required');
 return !input.candidateHandleValid||(input.sourceHandleValid&&input.candidateActorType===1&&(input.candidateSubtype172===6||input.candidateSubtype172===7))||input.candidateFlag386;
}
