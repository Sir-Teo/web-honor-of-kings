export const NATIVE_STRUCTURE_QUERY_ADMISSION_SOURCE={url:'/reference/native-combat/structure-query-admission.json',sha256:'d9604bf138dd05126ab27146ee7e92b6e95de04ac5548c3f5929ae6e19b8d4dd'}as const;
/** Selected36ec6b4 callback subset, not broadphase enumeration or a shape
 * constructor. Shape overlap and camp/alliance relation are resolved inputs. */
export function nativeStructurePreparedQueryCandidateAccepted(i:{candidateActorType:0|1;candidateControllerState:number;candidateShapeValid:boolean;sameSourcePointerAndGeneration:boolean;campRelationRejected:boolean;resolvedFull3DOverlap:boolean},g:{selectedTriggerId2QueryFlags0TrueFalse:true;actualBroadphaseCandidateVisited:true;candidateOwnerAndSourceHandlesValid:true;candidateFlag386Clear:true;noOverrideOrInterveningStateMutation:true;full3DShapeResultAndCampRelationResolved:true}){
 for(const k of ['selectedTriggerId2QueryFlags0TrueFalse','actualBroadphaseCandidateVisited','candidateOwnerAndSourceHandlesValid','candidateFlag386Clear','noOverrideOrInterveningStateMutation','full3DShapeResultAndCampRelationResolved']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 if(i.candidateActorType!==0&&i.candidateActorType!==1)throw new RangeError('Only known native Hero0/lane-type1 subset');
 if(!Number.isInteger(i.candidateControllerState)||i.candidateControllerState<0||i.candidateControllerState>2147483647)throw new RangeError('Resolved valid controller state required');
 for(const k of ['candidateShapeValid','sameSourcePointerAndGeneration','campRelationRejected','resolvedFull3DOverlap']as const)if(typeof i[k]!=='boolean')throw new RangeError('Resolved source query flags required');
 return i.candidateControllerState!==1&&i.candidateShapeValid&&!i.sameSourcePointerAndGeneration&&!i.campRelationRejected&&i.resolvedFull3DOverlap;
}
