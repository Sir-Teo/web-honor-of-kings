export {NATIVE_ARTHUR_16630_SOURCE,NATIVE_ARTHUR_16630_PROFILE} from './native-arthur-16630-profile';
const int=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 required');return n;};
/** Original growthType4 resolves SOURCE slot3. Encoded virtual slot+A4 storage
 * and any additional growth overrides are excluded. Not hero soul level. */
export function nativeArthur16630AmountPrepared(input:{combineId:166300|166310;sourceSlot3RawRank:number;slot36:boolean;slotA4:false;targetMaximumHp:number},g:{actualSourceSlot3Resolved:true;ordinarySingleOverlayNoGrowthOrAmountOverride:true;allOptionalDamageTermsZero:true}){
 if(g.actualSourceSlot3Resolved!==true||g.ordinarySingleOverlayNoGrowthOrAmountOverride!==true||g.allOptionalDamageTermsZero!==true||input.slotA4!==false||typeof input.slot36!=='boolean'||![166300,166310].includes(input.combineId))throw new RangeError('Original ordinary ultimate slot3/amount admission required');
 const raw=int(input.sourceSlot3RawRank),hp=int(input.targetMaximumHp);if(raw<0||raw>2147483646||hp<0)throw new RangeError('Nonnegative ordinary slot3 and maximumHP required');
 const level=raw+Number(input.slot36),coefficient=input.combineId===166300?4:20,base=input.combineId===166300?16:85,flat=(base+Math.imul(coefficient,level-1))|0;
 const amount=input.combineId===166300?Number(BigInt.asIntN(64,BigInt(hp)*BigInt(flat))/100n):flat;
 if(amount< -2147483648||amount>2147483647)throw new RangeError('Prepared final ordinary signed32 amount required');
 return{resolvedGrowthLevel:level,sourceSlot:3 as const,selector:input.combineId===166300?1 as const:0 as const,resolvedFlat:flat,rawBaseline:amount,damageType:'magical' as const};
}
export type NativeArthur16630FieldTrack='knockup'|'damage';
export interface NativeArthur16630QueryClock{first:boolean;previousRelativeMs:number;accumulatorMs:number}
export const createNativeArthur16630QueryClock=():NativeArthur16630QueryClock=>({first:true,previousRelativeMs:0,accumulatorMs:0});
/** Independent U1B1 normal component clock, not root U1 age. Entry, leave,
 * actual spawn, geometry, filters, selection and target request success external. */
export function advanceNativeArthur16630FieldQuery(s:NativeArthur16630QueryClock,track:NativeArthur16630FieldTrack,fieldMs:number,eligible:boolean,g:{actualOriginalFieldTrackNormalUpdate:true;ordinaryFixedIntervalAndUnitRate:true;entryExitHandledSeparately:true}){
 if(g.actualOriginalFieldTrackNormalUpdate!==true||g.ordinaryFixedIntervalAndUnitRate!==true||g.entryExitHandledSeparately!==true||!['knockup','damage'].includes(track))throw new RangeError('Actual original field normal update required');
 int(fieldMs);int(s.previousRelativeMs);int(s.accumulatorMs);if(fieldMs<0||fieldMs>(track==='knockup'?500:5000)||s.previousRelativeMs<0||s.previousRelativeMs>fieldMs||s.accumulatorMs<0||typeof eligible!=='boolean'||typeof s.first!=='boolean')throw new RangeError('Actual independent field clock/state required');
 if(!eligible)return{state:{...s},workerInvoked:false};let a=s.accumulatorMs,q=s.first;const interval=track==='knockup'?1000:100;if(!s.first){a=(a+fieldMs-s.previousRelativeMs)|0;q=a>=interval;if(q)a=(a-interval)|0;}
 return{state:{first:false,previousRelativeMs:fieldMs,accumulatorMs:a},workerInvoked:q};
}
export function nativeArthur16630FieldRepeatRejected(track:NativeArthur16630FieldTrack,fieldMs:number,h:{acceptedCount:number;lastAcceptedFieldMs?:number},exactTrackHistory:true){
 if(exactTrackHistory!==true||!['knockup','damage'].includes(track)||int(fieldMs)<0||int(h.acceptedCount)<0)throw new RangeError('Exact ultimate field history required');
 if(h.lastAcceptedFieldMs!==undefined&&((fieldMs-int(h.lastAcceptedFieldMs))|0)<=(track==='knockup'?1000:900))return true;return h.acceptedCount>=(track==='knockup'?1:5);
}
export function nativeArthur16630RootTickPrepared(track:6|17|18,actualClampedRootMs:number,consumed:boolean,actualOriginalTickDriverAndConditionAdmitted:true){
 if(actualOriginalTickDriverAndConditionAdmitted!==true||![6,17,18].includes(track)||int(actualClampedRootMs)<0||actualClampedRootMs>2000||typeof consumed!=='boolean')throw new RangeError('Admitted actual ultimate root tick required');const start=track===6?150:track===17?350:0,enter=!consumed&&actualClampedRootMs>start;return{enter,consumed:consumed||enter};
}
export function nativeArthur16630DirectRequestsPrepared(move9Result:boolean,distance10Result:boolean,actualConditionalTick14Delivered:true){if(actualConditionalTick14Delivered!==true||typeof move9Result!=='boolean'||typeof distance10Result!=='boolean')throw new RangeError('Actual ultimate move/distance/tick admission required');return move9Result&&distance10Result?[166300,166130]as const:[]as const;}
export function nativeArthur16630ChildStartupPrepared(combineId:166300|166310|166390,originalRowAndInsideManagerSnapshotAdmitted:true){if(originalRowAndInsideManagerSnapshotAdmitted!==true||![166300,166310,166390].includes(combineId))throw new RangeError('Actual selected child context required');return{initializationUpdateRequested:false as const,earliestNormalUpdate:'next-manager-pass' as const,authoredActionMs:combineId===166390?500:1000,immediateStop:false as const};}
