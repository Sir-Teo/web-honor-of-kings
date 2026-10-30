import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
import {NATIVE_ANGELA_TARGETING} from './native-angela-targeting-profile';
export {NATIVE_ANGELA_TARGETING};
function int32(v:number){if(!Number.isInteger(v)||v < -2147483648||v > 2147483647)throw new RangeError('Signed32 raw targeting input required');return v;}
function point(v:NativeRawPoint){int32(v.x);int32(v.y);int32(v.z);return v;}
/** Valid unchanged14210 configuration plus caller-supplied slot extension.
 * This is the range getter input, not the separate effective commit threshold. */
export function nativeAngelaS1ConfiguredRangeRaw(slotExtensionRaw:number):number {
  return (NATIVE_ANGELA_TARGETING.configuredMaxAttackRangeRaw+int32(slotExtensionRaw))|0;
}
/** Distinct native source-kind3 direction endpoint. Ordinary14210 request-gate
 * route requireskind2; selecting this adapter is an explicit caller policy.
 * Supply y=0 explicitly for a flat input; native helper retains all XYZ. */
export function nativeAngelaS1Kind3AimEndpointRaw(origin:NativeRawPoint,direction:NativeRawPoint,slotExtensionRaw:number):NativeRawPoint {
  point(origin);point(direction);const range=nativeAngelaS1ConfiguredRangeRaw(slotExtensionRaw);
  const offset=nativeDirectionDisplacementRaw(direction,range);
  return{x:(origin.x+offset.x)|0,y:(origin.y+offset.y)|0,z:(origin.z+offset.z)|0};
}
/** Route-scoped ordinary range-mode2/targetRule30 position predicate.
 * Caller supplies the effective native threshold after slot/global/property
 * consumers. This function neither chooses that threshold nor clamps input. */
export function nativeAngelaS1GroundRequestWithinThresholdRaw(origin:NativeRawPoint,target:NativeRawPoint,effectiveThresholdRaw:number):boolean {
  point(origin);point(target);const r=BigInt(int32(effectiveThresholdRaw));
  const dx=BigInt((origin.x-target.x)|0),dz=BigInt((origin.z-target.z)|0);
  return BigInt.asUintN(64,dx*dx+dz*dz)<=BigInt.asUintN(64,r*r);
}
