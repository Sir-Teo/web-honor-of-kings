import { nativeArthurFiveMapCorePointResult, type NativeArthurFiveMapCoreAdmission } from './native-arthur-five-map-core';
import { nativeGroundBarycentricHeightRaw } from './native-arthur-prepared-ground';
import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import type { NativeFlatNavMesh } from './native-flat-navigation-resolver';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_FIVE_MAP_GROUND_SOURCE={url:'/reference/native-combat/arthur-five-map-ground.json',sha256:'7b9098c8ae2e5a47eca020e72706b9ec6d0ee41158ce7791a4565845bedc8200'}as const;
export interface NativeArthurFiveMapGroundAdmission extends NativeArthurFiveMapCoreAdmission {
  currentPrimaryHeightReceiverWorldY0Resolved:true;
}
const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
/** Raw2385180 outcome under actual five-map core admission. False has no usable
 * height/material outputs for40fe714's caller; preserve its actual output seeds.
 * The raw callback's local height still becomes pointY before the failed query. */
export function nativeArthurFiveMapCoreGroundResult(input:{positionRaw:NativeRawInt3},admission:NativeArthurFiveMapGroundAdmission){
  if(admission.currentPrimaryHeightReceiverWorldY0Resolved!==true)throw new RangeError('Unproved currentPrimaryHeightReceiverWorldY0Resolved');
  const point=nativeArthurFiveMapCorePointResult(input,admission);
  if(point.status==='unsupported')return point;
  if(!point.accepted)return{status:'resolved'as const,callbackAccepted:false as const,usableOutputs:false as const,localHeightBeforeDiscardRaw:input.positionRaw[1],localMetadataWritten:false as const,nodeIndex:null,registryMapCount:5 as const,actorPositionCommitted:false as const};
  const triangle=mesh.nodes[point.nodeIndex!].indices.map(index=>mesh.vertices[index])as unknown as readonly[NativeRawInt3,NativeRawInt3,NativeRawInt3];
  return{status:'resolved'as const,callbackAccepted:true as const,usableOutputs:true as const,outputHeightRaw:nativeGroundBarycentricHeightRaw(triangle,input.positionRaw),outputMetadataByte:0 as const,nodeIndex:point.nodeIndex,registryMapCount:5 as const,actorPositionCommitted:false as const};
}
