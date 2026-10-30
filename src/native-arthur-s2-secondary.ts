export const NATIVE_ARTHUR_S2_SECONDARY_SOURCE={proofUrl:'/reference/native-combat/arthur-s2-secondary.json',proofSha256:'21ddb7628b50388218e22add3f0bdbc6ec4ddede3e828583fe8f1abe971dea1c',combineId:166130,functionType:29,existingMarkId:16610,markAction:'P5',possibleTargetCombines:[166140,166141]} as const;
/** An explicit absent-mark admission, not a generic secondary simulator.
 * Present16610 may triggerP5/166141 magical HURT and is deliberately rejected.
 * Actor-owned mark lifetime and effect-local spin lifetime remain separate.
 */
export function nativeArthurSpinAbsentSecondary(input:{ordinaryCandidateOriginatorMarkMap:true;existing16610Layers:0;noMarkOrContextOverride:true}){
 if(input.ordinaryCandidateOriginatorMarkMap!==true||input.existing16610Layers!==0||input.noMarkOrContextOverride!==true)throw new RangeError('Explicit absent candidate/originator16610 mark admission required');
 return {secondaryTriggerCanSpawnP5:false,addsMark:false,additionalDamageFrom166130:false} as const;
}
