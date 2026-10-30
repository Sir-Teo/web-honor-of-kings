/** Current selected U1 alternate branch; immutable source/capture ledger in reference. */
export function nativeArthurU1AlternateRatePrepared(input:{contextC8:number;config64:number;auxiliary150:number}, admitted:true){
 if(admitted!==true||!Number.isInteger(input.contextC8)||!Number.isInteger(input.config64)||!Number.isInteger(input.auxiliary150)||input.contextC8===0||(input.config64|0)>=1)throw new RangeError('Selected nonzero C8 and config64<1 required');
 return {numerator:BigInt((10000+input.auxiliary150)|0),denominator:10000n};
}
/** Explicit browser policy selecting frozen current patched-runtime U1 rate, not all-cast producer. */
export function nativeArthurU1ObservedInstalledRate(input:{useFrozenPatchedRuntimeU1Rate:true}){
 if(input.useFrozenPatchedRuntimeU1Rate!==true)throw new RangeError('Observed current U1 rate policy required');
 return {numerator:10000n,denominator:10000n};
}
