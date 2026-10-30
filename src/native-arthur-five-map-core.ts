import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import { nativeFlatNavPointNode, type NativeFlatNavMesh } from './native-flat-navigation-resolver';
import { nativeArthurPreparedPrimaryProjection } from './native-arthur-primary-projection';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_FIVE_MAP_CORE_SOURCE={url:'/reference/native-combat/arthur-five-map-core.json',sha256:'f5f8fb3f10f28c3c07e4d91b58da58e2844e535648f9b096a04a0af915643947'}as const;
export interface NativeArthurFiveMapCoreAdmission {
  actualFiveMapRegistryResolved:true;
  key5And6InstalledConversionCopyResolved:true;
  key13And14ExcludedBySecondaryMask0:true;
  entityMasks129_0_0Resolved:true;
  frame0InitializedPoints:true;
  primaryFrozenGeometryResolved:true;
  noInterveningRegistryOrTransformMutation:true;
}
const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
function admit(a:NativeArthurFiveMapCoreAdmission){
  for(const key of ['actualFiveMapRegistryResolved','key5And6InstalledConversionCopyResolved','key13And14ExcludedBySecondaryMask0','entityMasks129_0_0Resolved','frame0InitializedPoints','primaryFrozenGeometryResolved','noInterveningRegistryOrTransformMutation']as const)
    if(a[key]!==true)throw new RangeError(`Unproved ${key}`);
}
function domain(p:NativeRawInt3){
  for(const n of p)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 point required');
  return p.every(n=>Math.abs(n)<=100000);
}
/** Actual five-map result:13/14 are mask-excluded, and installed5/6 B9false
 * conversions copy XYZ into disjoint bounds. No secondary geometry is guessed. */
export function nativeArthurFiveMapCorePointResult(input:{positionRaw:NativeRawInt3},admission:NativeArthurFiveMapCoreAdmission){
  admit(admission);if(!domain(input.positionRaw))return{status:'unsupported'as const,reason:'outside-proved-five-map-core-domain'};
  const [x,,z]=input.positionRaw;
  const inPrimaryBounds=x>=-59858&&x<=59158&&z>=-59858&&z<=59158;
  const nodeIndex=inPrimaryBounds?nativeFlatNavPointNode(mesh,input.positionRaw,129,0):null;
  return{status:'resolved'as const,accepted:nodeIndex!==null,nodeIndex,positionRaw:[...input.positionRaw]as NativeRawInt3,registryMapCount:5 as const,excludedSecondaryKeys:[5,6,13,14]as const,projectionPerformed:false as const,actorPositionCommitted:false as const};
}
/** The actual five-map provider reduces exactly to a primary-only geometry
 * view under these source-proved exclusions. The reused kernel evaluates that
 * reduced view; the actual registry still has five records. */
export function nativeArthurFiveMapCoreProjection(input:{trial:NativeRawInt3;center:NativeRawInt3},admission:NativeArthurFiveMapCoreAdmission){
  admit(admission);if(!domain(input.trial)||!domain(input.center))return{status:'unsupported'as const,reason:'outside-proved-five-map-core-domain'};
  const result=nativeArthurPreparedPrimaryProjection(input,{
    selectedPreparedSinglePrimaryMap:true,fullFrozenGridAndGeometryResolved:true,
    enabledPrimaryMaterialOverride:true,sourceBoundsAndZero1ad1b0Resolved:true,
    validQueryGenerationResolved:true,sameInitializedFrame0:true,
    entityMasks129_0_0AndFlags0:true,excludedFrameKeysEmpty:true,noInterveningMapMutation:true,
  });
  return{...result,registryMapCount:5 as const,excludedSecondaryKeys:[5,6,13,14]as const,primaryReductionProved:true as const};
}
