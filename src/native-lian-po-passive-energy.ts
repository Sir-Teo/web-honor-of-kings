/** One configured105501/function116 conversion during a source-admitted
 * energy-fraction notification. Does not decide passive activation or cadence. */
export function nativeLianPoEnergyPropertyUpdate(oldNumerator:number,oldDenominator:number,newNumerator:number,newDenominator:number,a:{unchanged105501Coefficient2000AndProperty29:true;registeredOrdinaryFractionNotification:true;conversionMapAndPropertyContainerActive:true}){
 for(const k of ['unchanged105501Coefficient2000AndProperty29','registeredOrdinaryFractionNotification','conversionMapAndPropertyContainerActive']as const)if(a[k]!==true)throw new RangeError(`Unadmitted ${k}`);
 for(const n of[oldNumerator,oldDenominator,newNumerator,newDenominator])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 source energy pair required');
 if(oldDenominator<=0||newDenominator<=0)throw new RangeError('Positive native energy denominators required');
 const before=Number(BigInt.asIntN(32,BigInt(oldNumerator)*2000n/BigInt(oldDenominator))),after=Number(BigInt.asIntN(32,BigInt(newNumerator)*2000n/BigInt(newDenominator)));
 const changed=BigInt(oldNumerator)*BigInt(newDenominator)!==BigInt(oldDenominator)*BigInt(newNumerator);
 const writes=changed&&before!==after?[{propertyId:29 as const,delta:(-before)|0,mode:0 as const},{propertyId:29 as const,delta:after,mode:0 as const}]:[];
 return{beforeContribution:before,afterContribution:after,orderedPropertyWrites:writes,finalDamageReductionAdmitted:false as const,passiveActivationAdmitted:false as const};
}
