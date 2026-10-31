/** Concrete prepared native 2D predicates; current registration is caller-owned. */
export type NativeWorldProviderPoint = readonly [number, number, number];
export type NativeWorldProviderGeometry =
  | { kind: 'circle'; center: NativeWorldProviderPoint; radius: number }
  | { kind: 'rect'; corners: readonly [NativeWorldProviderPoint, NativeWorldProviderPoint, NativeWorldProviderPoint, NativeWorldProviderPoint]; cachedBounds: readonly [number, number, number, number] };
export interface NativeWorldProviderGeometryAdmission {
  actualProviderClassAndGeometryResolved: true;
  currentParentlessGeometryCacheResolved: true;
  sameInitializedNativeCell: true;
  neutralEntityFilters50And44Resolved: true;
}
function int32(n: number) {
  if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 term required');
  return n;
}
function point(p: NativeWorldProviderPoint) { for (const n of p) int32(n); }
function contains(g: NativeWorldProviderGeometry, p: NativeWorldProviderPoint) {
  point(p);
  if (g.kind === 'circle') {
    point(g.center);int32(g.radius);
    if (g.radius < 0) throw new RangeError('Admitted nonnegative native circle radius required');
    const dx=BigInt((p[0]-g.center[0])|0), dz=BigInt((p[2]-g.center[2])|0);
    return BigInt.asIntN(64,dx*dx+dz*dz)<=BigInt(g.radius)*BigInt(g.radius);
  }
  if (g.kind !== 'rect') throw new RangeError('Unsupported native provider geometry');
  for (const c of g.corners) point(c);
  for (const n of g.cachedBounds) int32(n);
  const [minX,minZ,maxX,maxZ]=g.cachedBounds;
  if (minX>maxX || minZ>maxZ) throw new RangeError('Resolved native rectangle bounds required');
  if (p[0]<minX || p[0]>maxX || p[2]<minZ || p[2]>maxZ) return false;
  return g.corners.every((a,i)=>{
    const b=g.corners[(i+1)%4];
    return BigInt((p[2]-a[2])|0)*BigInt((b[0]-a[0])|0)<=BigInt((b[2]-a[2])|0)*BigInt((p[0]-a[0])|0);
  });
}
export function nativeWorldPreparedProviderPredicate(input: {
  kind: 'area'|'block'|'enhancedBlock'; geometry: NativeWorldProviderGeometry;
  point: NativeWorldProviderPoint; mode: number; providerMode40: number;
  entityRawE4: number; entityRawE5: number; geometryGenerationValid: boolean;
}, admission: NativeWorldProviderGeometryAdmission) {
  for (const key of ['actualProviderClassAndGeometryResolved','currentParentlessGeometryCacheResolved','sameInitializedNativeCell','neutralEntityFilters50And44Resolved'] as const)
    if (admission[key]!==true) throw new RangeError(`Unproved ${key}`);
  if (!['area','block','enhancedBlock'].includes(input.kind)) throw new RangeError('Registered concrete native provider required');
  for (const n of [input.mode,input.providerMode40,input.entityRawE4,input.entityRawE5]) int32(n);
  if (input.entityRawE4<0||input.entityRawE4>255||input.entityRawE5<0||input.entityRawE5>255) throw new RangeError('Actual native entity bytes required');
  point(input.point);
  const modeActive=input.kind==='enhancedBlock'||input.mode===0||input.mode===input.providerMode40;
  const entityAdmitted=input.kind==='area'
    ? !(input.entityRawE4!==0&&input.entityRawE5!==0&&input.providerMode40!==1)
    : input.entityRawE5===0;
  const geometryCalled=input.geometryGenerationValid&&modeActive&&entityAdmitted;
  const geometryContains=geometryCalled?contains(input.geometry,input.point):undefined;
  return { accepted: geometryCalled?(input.kind==='area'?geometryContains!:!geometryContains):true,
    geometryCalled, geometryContains, actorPositionCommitted:false as const, navigationSolvedByHelper:false as const };
}
