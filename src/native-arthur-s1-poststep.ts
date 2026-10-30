import type { NativeArthurRawPosition } from './native-arthur-s1-target-offset';
export const NATIVE_ARTHUR_POSTSTEP_SOURCE = { url: '/reference/native-combat/arthur-s1-poststep.json', sha256: '1f402e6bef4897db4c37c3598d8eb7a30dd26fd0fdae400267da4352f425f059' } as const;
/** Native2383d24 after the caller has resolved2383444 navigation. This never
 * substitutes identity navigation or interprets include masks as actor radii. */
export function nativeArthurPoststepFromNavigationResult(input: {
 current: NativeArthurRawPosition; resolvedNavigationPosition: NativeArthurRawPosition;
 transformBaseHeight: number; transformHeightOffset: number;
 resolverStatus: number; resolverCollision: boolean; resolverOwnerE0: boolean;
}, admission: {
 actual2383444NavigationResultResolved: true; currentMatchesResolverPhysicalPosition: true;
 sameInitializedNativeCell: true; actualTransformHeightTermsResolved: true;
 noInterveningCallbackMutation: true;
}) {
 for (const k of ['actual2383444NavigationResultResolved', 'currentMatchesResolverPhysicalPosition', 'sameInitializedNativeCell', 'actualTransformHeightTermsResolved', 'noInterveningCallbackMutation'] as const) if (admission[k] !== true) throw new RangeError(`Unproved ${k}`);
 const { current, resolvedNavigationPosition: p } = input;
 for (const n of [...Object.values(current), ...Object.values(p), input.transformBaseHeight, input.transformHeightOffset, input.resolverStatus]) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 terms required');
 if (typeof input.resolverCollision !== 'boolean' || typeof input.resolverOwnerE0 !== 'boolean') throw new RangeError('Resolved native output flags required');
 const endpointAfterHeight = { x: p.x, y: Math.max(p.y, (input.transformBaseHeight + input.transformHeightOffset) | 0), z: p.z };
 return { adjustedDelta: { x: (endpointAfterHeight.x-current.x)|0, y: (endpointAfterHeight.y-current.y)|0, z: (endpointAfterHeight.z-current.z)|0 }, endpointAfterHeight, outputStatus: input.resolverStatus, outputCollision: input.resolverCollision, ownerE0After: input.resolverOwnerE0, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
}
