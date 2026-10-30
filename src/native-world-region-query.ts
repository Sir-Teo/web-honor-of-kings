export type NativeWorldGridParameters = readonly [number, number, number, number, number, number, number];
export interface NativeWorldRegionSnapshot {
  fallbackIndex: 0 | 1; regionOwner: string; candidateFrame: number; resolvedFrame: number;
  gridParameters: NativeWorldGridParameters;
  capturedCells: readonly { cellIndex: number; category9Count: number }[];
}
export const NATIVE_WORLD_EMPTY_QUERY_SOURCE = {
  url: '/reference/native-combat/world-region-empty-query.json', sha256: 'd43833d5a2f30c2c8cd47fccfa052095384b9af03a68106b07fccbc6abddd404',
} as const;
export const NATIVE_WORLD_EMPTY_QUERY_SNAPSHOTS: readonly NativeWorldRegionSnapshot[] = [
  { fallbackIndex: 0, regionOwner: '0x6ee8e84120', candidateFrame: 0, resolvedFrame: 0, gridParameters: [10000,-61458,-61458,13,13,12,12], capturedCells: [{ cellIndex: 56, category9Count: 0 }] },
  { fallbackIndex: 1, regionOwner: '0x706ebfbb50', candidateFrame: 0, resolvedFrame: 0, gridParameters: [10000,-61458,-61458,13,13,12,12], capturedCells: [{ cellIndex: 56, category9Count: 0 }] },
];
function i32(n: number) {
  if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 term required');
  return n;
}
/** Whole35c57c0 arithmetic, after the original frame-to-grid mapping is resolved. */
export function nativeWorldRegionRectangle(parameters: NativeWorldGridParameters, x: number, z: number, radius: number) {
  for (const n of [...parameters,x,z,radius]) i32(n);
  const [size,ox,oz,width,height,maxX,maxZ] = parameters;
  if (size <= 0 || radius < 0 || width <= 0 || height <= 0 || width > 32767 || height > 32767 || maxX < 0 || maxX >= width || maxZ < 0 || maxZ >= height) throw new RangeError('Resolved positive native grid required');
  const axis = (v: number, origin: number, dimension: number, max: number) => {
    const lower = (v - ((origin + radius) | 0)) | 0;
    const start = Math.max(0,Math.min(Math.trunc(lower / size),max));
    const upper = (lower + ((radius * 2) | 0)) | 0;
    const rest = (upper - Math.imul(size,start)) | 0;
    const count = Math.max(0,Math.min((Math.trunc(rest / size) + 1) | 0,(dimension-start) | 0));
    return [start,count] as const;
  };
  const [startX,countX] = axis(x,ox,width,maxX), [startZ,countZ] = axis(z,oz,height,maxZ);
  return { startX,startZ,countX,countZ };
}
/** A discovered-empty provider conjunction, not a navigation or position commit.
 * Missing/nonempty cell records remain unresolved. No native scope bits are written. */
export function nativeWorldEmptyValidationFromRegionSnapshot(input: {
  snapshot: NativeWorldRegionSnapshot; x: number; z: number; frame: number;
}, admission: { callerAdmitsSnapshotForPreparedQuery: true; actualFrameMappingResolved: true; regionRegistrationStableDuringQuery: true }) {
  for (const key of ['callerAdmitsSnapshotForPreparedQuery','actualFrameMappingResolved','regionRegistrationStableDuringQuery'] as const)
    if (admission[key] !== true) throw new RangeError(`Unproved ${key}`);
  const { snapshot } = input;
  if (input.frame !== snapshot.candidateFrame) return { status: 'unresolved' as const, reason: 'Uncaptured frame mapping' };
  const rectangle = nativeWorldRegionRectangle(snapshot.gridParameters,input.x,input.z,1000);
  const records = new Map<number,number>();
  for (const c of snapshot.capturedCells) {
    if (!Number.isInteger(c.cellIndex) || c.cellIndex < 0 || !Number.isInteger(c.category9Count) || c.category9Count < 0 || c.category9Count > 32767 || records.has(c.cellIndex)) throw new RangeError('Actual unique native category9 counts required');
    records.set(c.cellIndex,c.category9Count);
  }
  const cells: number[] = [];
  for (let row=0;row<rectangle.countZ;row++) for (let col=0;col<rectangle.countX;col++) {
    const cell = (rectangle.startZ+row)*snapshot.gridParameters[3]+rectangle.startX+col;
    cells.push(cell);
    if (!records.has(cell)) return { status: 'unresolved' as const, reason: 'Uncaptured category9 cell', rectangle,cells };
    if (records.get(cell)! > 0) return { status: 'unresolved' as const, reason: 'Nonempty category9 cell needs provider traversal', rectangle,cells };
  }
  return { status: 'empty' as const, rectangle,cells, discoveredProviderCount: 0 as const, worldProviderConjunction: true as const, actualTlsSelectionObserved: false as const, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
}
