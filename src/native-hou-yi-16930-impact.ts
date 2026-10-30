/** Prepared original 16930 arithmetic. Activation, target controllers and lifecycle are external. */
export {NATIVE_HOU_YI_16930_IMPACT_SOURCE, NATIVE_HOU_YI_16930_IMPACT_PROFILE} from './native-hou-yi-16930-impact-profile';
function i32(value:number,name:string){if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError(name+' requires signed32');return value;}
function admit(value:boolean){if(value!==true)throw new Error('Original ordinary path must be explicitly admitted.');}
export function nativeHouYi16930GrowthPrepared(input:{actualExecutionSlotC8:number;resolvedSlotRank:number;slot36PlusOne:boolean;slotA4OverrideFalse:true;ordinaryGrowthType0:true}){
 admit(input.slotA4OverrideFalse&&input.ordinaryGrowthType0);
 if(input.actualExecutionSlotC8!==3)throw new Error('Requires actual inherited ultimate execution slot C8=3.');
 if(!Number.isInteger(input.resolvedSlotRank)||input.resolvedSlotRank<1||input.resolvedSlotRank>65535)throw new RangeError('Prepared positive source rank required; this is not a rank cap.');
 return input.resolvedSlotRank+(input.slot36PlusOne?1:0);
}
export function nativeHouYi16930PhysicalAmountPrepared(input:{resolvedOrdinaryLevel:number;actualCurrentExtraPhysicalAD:number;ordinarySelector0NoOtherTerms:true}){
 admit(input.ordinarySelector0NoOtherTerms);const level=input.resolvedOrdinaryLevel;
 if(!Number.isInteger(level)||level<1||level>65535)throw new RangeError('Prepared source level required.');
 const extra=i32(input.actualCurrentExtraPhysicalAD,'actual extra physical AD');
 const flat=(800+Math.imul(level-1,400))|0;
 const extraTerm=Number(BigInt(extra)*12000n/10000n);
 const preparedPhysicalAmount=flat+extraTerm;i32(preparedPhysicalAmount,'prepared amount');
 return {flat,extraTerm,preparedPhysicalAmount,mitigationAndHurtAdmitted:false as const};
}
export function nativeHouYi16930SlowContributionPrepared(input:{resolvedOrdinaryLevel:number;resistanceProperty44:number;previousPercent64:number;ordinaryOverlay1PercentModeControllerAllows:true}){
 admit(input.ordinaryOverlay1PercentModeControllerAllows);const l=input.resolvedOrdinaryLevel,r=input.resistanceProperty44;
 if(!Number.isInteger(l)||l<1||l>65535)throw new RangeError('Prepared source level required.');
 if(!Number.isInteger(r)||r<0||r>10000)throw new RangeError('Prepared resistance requires 0..10000.');
 const old=i32(input.previousPercent64,'previous percent64'),sourceAmount=(3000+Math.imul(l-1,1500))|0;
 const removedAmount=r>0?Math.trunc(Math.imul(sourceAmount,10000-r)/10000):sourceAmount;
 return {sourceAmount,removedAmount,nextPercent64:(old-removedAmount)|0,completeSlowLifecycleAdmitted:false as const};
}
export function nativeHouYi16930ControlScalePrepared(configuredMs:number,unmodifiedRowAndScalableEvent:true){
 admit(unmodifiedRowAndScalableEvent);
 if(![750,1000,1500,2000,2500,3000,3500].includes(configuredMs))throw new RangeError('Requires one of original169390..396 row durations.');
 return {actionLength:configuredMs,eventStart:0,eventDuration:configuredMs,controllerActivationAdmitted:false as const};
}
/** Prefix only: actual conditional runner/reset and published dependency must be supplied. */
export function nativeHouYi16930ConditionalPrefixPrepared(actualEffectiveDeltaMs:number,actualPublishedTrack4:boolean,actualFreshConditionalReset:true){
 admit(actualFreshConditionalReset);i32(actualEffectiveDeltaMs,'effective action delta');if(actualEffectiveDeltaMs<0)throw new RangeError('Negative delta unsupported.');
 return {freshLocalMs:actualEffectiveDeltaMs,orderedPrefixTracks:actualPublishedTrack4?[8,9,11]:[],fullStopAndCleanupAdmitted:false as const};
}
