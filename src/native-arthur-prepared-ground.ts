import { nativeFlatNavPointNode, type NativeFlatNavMesh } from './native-flat-navigation-resolver';
import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_PREPARED_GROUND_SOURCE = {
  url: '/reference/native-combat/arthur-prepared-ground.json', sha256: '735806bb25eb2d91d63b0c5793d15a900369a5e6e18cc49163bcdbf4716202f1',
} as const;
export interface NativePreparedPrimaryNavInput {
  positionRaw: NativeRawInt3; frame: number; includeMask: number;
  excludedFrameMask: number; secondaryMask: number; excludeNodeMask: number;
}
export interface NativePreparedPrimaryNavAdmission {
  selectedFrozenPrimaryMap: true;
  frozenFullGridAndGeometryResolved: true;
  primaryMapEnabledAndMaskOverride: true;
  identityPrimaryFrameTransform: true;
  sameInitializedFrame0: true;
  entityMasksResolved: true;
  noInterveningMapMutation: true;
}
function point(p: NativeRawInt3) {
  for (const n of p) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 point required');
}
function admit(a: NativePreparedPrimaryNavAdmission) {
  for (const k of ['selectedFrozenPrimaryMap','frozenFullGridAndGeometryResolved','primaryMapEnabledAndMaskOverride','identityPrimaryFrameTransform','sameInitializedFrame0','entityMasksResolved','noInterveningMapMutation'] as const)
    if (a[k] !== true) throw new RangeError(`Unproved ${k}`);
}
const i = (v: number) => v | 0;
const s64 = (v: bigint) => BigInt.asIntN(64,v);
/** Whole2388848 integer height computation, including its degenerate branch.
 * The caller supplies the actual selected triangle in its native mesh frame. */
export function nativeGroundBarycentricHeightRaw(triangle: readonly [NativeRawInt3,NativeRawInt3,NativeRawInt3], p: NativeRawInt3): number {
  point(p);for (const v of triangle) point(v);
  const [a,b,c] = triangle;
  const ax=BigInt(i(a[0]-c[0])), az=BigInt(i(a[2]-c[2]));
  const cbx=BigInt(i(c[0]-b[0])), bcz=BigInt(i(b[2]-c[2]));
  const px=BigInt(i(p[0]-c[0])), pz=BigInt(i(p[2]-c[2]));
  const denominator=s64(az*cbx+ax*bcz);
  if (denominator===0n) {
    const sum=i(i(a[1]+b[1])+c[1]);
    return i(Math.trunc(i(sum+(sum<0?-1:1))/3));
  }
  const weight=(numerator:bigint)=>{
    const scaled=s64(numerator<<10n), half=denominator/2n;
    const rounded=s64(scaled+(((scaled<0n)!==(denominator<0n))?-half:half));
    const quotient=s64(rounded/denominator);
    return quotient<0n?0n:quotient>1024n?1024n:quotient;
  };
  const wa=weight(s64(px*bcz+pz*cbx));
  const wb=weight(s64(px*BigInt(i(c[2]-a[2]))+pz*ax));
  const wc=wa+wb>1024n?0n:1024n-wa-wb;
  const total=s64(wa*BigInt(a[1])+wb*BigInt(b[1])+wc*BigInt(c[1]));
  return Number(BigInt.asIntN(32,BigInt.asUintN(64,total)>>10n));
}
/** Positive35b3570 key0 path. Null primary queries and all other-map fallbacks
 * stay unsupported; this never substitutes a projected destination. */
export function nativePreparedPrimaryNavPointAcceptance(input: NativePreparedPrimaryNavInput, admission: NativePreparedPrimaryNavAdmission) {
  admit(admission);point(input.positionRaw);
  if (input.frame!==0 || input.includeMask!==129 || input.excludedFrameMask!==0 || input.secondaryMask!==0 || input.excludeNodeMask!==0)
    return { status:'unsupported' as const, reason:'Unadmitted point-predicate frame or masks' };
  const [x,,z]=input.positionRaw;
  if (x < -59858 || x > 59158 || z < -59858 || z > 59158)
    return { status:'unsupported' as const, reason:'Outside prepared primary map bounds' };
  const mesh: NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
  const nodeIndex=nativeFlatNavPointNode(mesh,input.positionRaw,129,0);
  if (nodeIndex===null) return { status:'unsupported' as const, reason:'Null primary point query; other-map fallback unresolved' };
  return { status:'accepted' as const,accepted:true as const,selectedMapKey:0 as const,nodeIndex,positionRaw:[...input.positionRaw] as [number,number,number],projectionPerformed:false as const,actorPositionCommitted:false as const };
}
/** Prepared full-cache positive key0 ground branch. Outputs are separate from
 * candidate XYZ, as in2385180; the actual installed height receiver adds worldY. */
export function nativePreparedPrimaryGround(input: NativePreparedPrimaryNavInput & {worldHeightY:number}, admission: NativePreparedPrimaryNavAdmission & { currentHeightReceiverWorldYResolved:true }) {
  if (admission.currentHeightReceiverWorldYResolved!==true) throw new RangeError('Unproved current height receiver');
  if (input.worldHeightY!==0) return { status:'unsupported' as const, reason:'Prepared height receiver requires captured worldY0' };
  const acceptance=nativePreparedPrimaryNavPointAcceptance(input,admission);
  if (acceptance.status!=='accepted') return acceptance;
  const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
  const indices=mesh.nodes[acceptance.nodeIndex].indices;
  const triangle=indices.map(j=>mesh.vertices[j]) as [NativeRawInt3,NativeRawInt3,NativeRawInt3];
  const barycentricHeightRaw=nativeGroundBarycentricHeightRaw(triangle,input.positionRaw);
  return { status:'resolved' as const,callbackAccepted:true as const,selectedMapKey:0 as const,nodeIndex:acceptance.nodeIndex,barycentricHeightRaw,outputHeightRaw:i(barycentricHeightRaw+input.worldHeightY),outputMetadataByte:0 as const,candidateUnchanged:[...input.positionRaw] as [number,number,number],actorPositionCommitted:false as const };
}
