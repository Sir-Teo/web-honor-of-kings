import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import { nativeFlatNavPointNode, type NativeFlatNavMesh } from './native-flat-navigation-resolver';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_SINGLE_MAP_POINT_SOURCE={url:'/reference/native-combat/arthur-single-map-point.json',sha256:'29f72a2f88b43b98b409575b83bf385f1224b96f4bd872c1e24cafe56e28d23f'}as const;
export interface NativeArthurPreparedSingleMapPointAdmission {
  selectedPreparedRegistryExactlyOneKey0:true;
  fullFrozenGridAndGeometryResolved:true;
  primaryEnabledAndMaterialOverride:true;
  identityPrimaryFrame0:true;
  selectedDefault10NavReceiver:true;
  entityMasks129_0_0Resolved:true;
  noInterveningMapMutation:true;
}
const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
/** Whole35b3570 result for the explicitly chosen one-map prepared registry.
 * A null point query here proves false only under this policy. It does not
 * alter the older positive-only actual-world helper's unsupported boundary. */
export function nativeArthurPreparedSingleMapPointResult(input:{positionRaw:NativeRawInt3},admission:NativeArthurPreparedSingleMapPointAdmission){
  for(const k of ['selectedPreparedRegistryExactlyOneKey0','fullFrozenGridAndGeometryResolved','primaryEnabledAndMaterialOverride','identityPrimaryFrame0','selectedDefault10NavReceiver','entityMasks129_0_0Resolved','noInterveningMapMutation']as const)
    if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
  for(const n of input.positionRaw)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 point required');
  const [x,,z]=input.positionRaw;
  const inBounds=x>=-59858&&x<=59158&&z>=-59858&&z<=59158;
  const nodeIndex=inBounds?nativeFlatNavPointNode(mesh,input.positionRaw,129,0):null;
  return {status:'resolved'as const,accepted:nodeIndex!==null,nodeIndex,positionRaw:[...input.positionRaw]as NativeRawInt3,registryMapCount:1 as const,projectionPerformed:false as const,actorPositionCommitted:false as const};
}
