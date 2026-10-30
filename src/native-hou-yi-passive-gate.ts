/** Prepared original169910 ordinary-hero filter only; caller owns target resolution and buff state. */
export const NATIVE_HOU_YI_PASSIVE_GATE_PROOF = {url:'/reference/native-combat/hou-yi-passive-aggregate.json',sha256:'482831ca4f7d49917dc4603738a49fbbee0c37a3c5b3d9c2c5d526000b0bf7ea'} as const;
export function nativeHouYiPassiveGatePrepared(input: {sameActorAndGeneration:boolean; matchingBuffLayers:number; sourceLiteralDefaults:true; ordinaryHeroType0:true; noReferenceOverrides:true}): boolean {
 if(input.sourceLiteralDefaults!==true || input.ordinaryHeroType0!==true || input.noReferenceOverrides!==true) throw new RangeError('source ordinary filter contract required');
 if(typeof input.sameActorAndGeneration!=='boolean' || !Number.isInteger(input.matchingBuffLayers) || input.matchingBuffLayers<0 || input.matchingBuffLayers>2147483647) throw new RangeError('invalid prepared buff state');
 return input.sameActorAndGeneration && input.matchingBuffLayers>=3;
}
