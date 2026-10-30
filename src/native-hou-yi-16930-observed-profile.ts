export { NATIVE_HOU_YI_16930_OBSERVATION_SOURCE } from './native-hou-yi-16930-observation-source';
/** Explicit browser selection of the observed patched practice reference clocks.
 * Auxiliary producer/late mutation/all future casts remain outside this policy. */
export function nativeHouYi16930ObservedClockPolicy(input:{useFrozenPatchedPracticeProfile:true}){
 if(input.useFrozenPatchedPracticeProfile!==true)throw new RangeError('Observed patched practice reference admission required');
 return {rootNumerator:1n,rootDenominator:1n,childNumerator:1n,childDenominator:1n,actorDrainEnabled:true as const};
}
