import type {NativeArthurRawPosition} from './native-arthur-s1-target-offset';
export {NATIVE_ARTHUR_INDEXED_POSITION_STORE_SOURCE} from './native-arthur-indexed-position-store-profile';
export interface NativeArthurPositionStoreAdmission {
 candidateResolvedAfterAllSourceConstraints:true; sourcePointValidatorAccepted:true;
 installedCommonReceiverAndOwnerSelectionResolved:true; initializedFrame0NoParentOrOverrides:true;
 separateGroundOutputsAndNoCallbackPositionMutation:true;
}
/** Selected40fe684/40fded8 accepted branch. Ground scalar becomes transformB0
 * after physical XYZ storage; it is not an implicit replacement of physical Y.
 * Receiver notifications and later MoveActor observers remain caller-owned. */
export function nativeArthurAcceptedPositionAndGround(input:{current:NativeArthurRawPosition;candidate:NativeArthurRawPosition;ownerLockY:boolean;entityMode:0|1;groundHeightRaw:number},admission:NativeArthurPositionStoreAdmission){
 for(const v of Object.values(admission))if(v!==true)throw new RangeError('Resolved source storage admission required');
 for(const k of ['candidateResolvedAfterAllSourceConstraints','sourcePointValidatorAccepted','installedCommonReceiverAndOwnerSelectionResolved','initializedFrame0NoParentOrOverrides','separateGroundOutputsAndNoCallbackPositionMutation'] as const)if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
 for(const n of [...Object.values(input.current),...Object.values(input.candidate),input.groundHeightRaw])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 position/height required');
 if(typeof input.ownerLockY!=='boolean'||(input.entityMode!==0&&input.entityMode!==1))throw new RangeError('Resolved ownerF3 and direct/indexed selection required');
 const positionRaw={x:input.candidate.x,y:input.ownerLockY?input.current.y:input.candidate.y,z:input.candidate.z};
 return{positionRaw,transformBaseHeightRaw:input.groundHeightRaw,positionChanged:positionRaw.x!==input.current.x||positionRaw.y!==input.current.y||positionRaw.z!==input.current.z,sourceReturn:0 as const,actorPositionCommitted:false as const};
}
