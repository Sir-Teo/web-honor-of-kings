import type { NativeArthurRawPosition } from './native-arthur-s1-target-offset';
export const NATIVE_ARTHUR_LEAVE_POSITION_SOURCE = { url: '/reference/native-combat/arthur-s1-leave-position.json', sha256: '6074f659ef83ecca753bf04d928a5b1899b47523f636145fa12fecbcc7497efd' } as const;
/** Selected381221c valid-destination correction requests. Does not infer the
 * outer leave route, solve navigation, or silently apply an actor setter. */
export function nativeArthurValidDestinationLeaveRequest(destination: NativeArthurRawPosition, resolvedHeight: number, a: {
 outerMoveActorLeaveReaches381221c: true;
 selectedContext1901911a8CdC4FlagsZero: true; contextType0AndTemplateMoveType0: true;
 noFieldReferencesAndTemplate170False: true; targetDimensionLookupFalse: true;
 currentDimensionZeroAndSameInitializedFrame: true; sourceDestinationValid: true;
 nativeDestinationHeightQueryResolved: true; finalPointValidatorAccepted: true;
 sourceGroundingLeavesDestinationUnchanged: true; frameServiceCallbacksDoNotMutate: true;
}) {
 for (const k of ['outerMoveActorLeaveReaches381221c','selectedContext1901911a8CdC4FlagsZero','contextType0AndTemplateMoveType0','noFieldReferencesAndTemplate170False','targetDimensionLookupFalse','currentDimensionZeroAndSameInitializedFrame','sourceDestinationValid','nativeDestinationHeightQueryResolved','finalPointValidatorAccepted','sourceGroundingLeavesDestinationUnchanged','frameServiceCallbacksDoNotMutate'] as const) if (a[k] !== true) throw new RangeError(`Unproved ${k}`);
 for (const v of [destination.x,destination.y,destination.z,resolvedHeight]) if (!Number.isInteger(v)||v < -2147483648||v > 2147483647) throw new RangeError('Native signed32 position/height required');
 const correctedDestination = {x:destination.x,y:resolvedHeight,z:destination.z};
 return { correctedDestination, dimensionChangeRequest:0 as const, physicalCommitRequest:{position:{...correctedDestination},flag:false as const}, physicalArrivalProved:false as const, actorPositionCommitted:false as const };
}
