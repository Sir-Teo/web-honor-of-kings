/** Queries derived from the exported authored mesh. This is not native A* or collision. */
export interface SourceNavigationMesh {
  verticesRawInt3: readonly (readonly number[])[];
  triangleIndices: readonly number[];
}
export interface RawNavigationXZ { x: number; z: number }
function int32(v: number) {
  if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError('Signed32 raw navigation coordinate required');
  return BigInt(v);
}
function cross(a: readonly number[], b: readonly number[], x: bigint, z: bigint) {
  const ax = BigInt(a[0]), az = BigInt(a[2]);
  return (BigInt(b[0]) - ax) * (z - az) - (BigInt(b[2]) - az) * (x - ax);
}
/** Inclusive exact XZ membership; shared edges choose the first authored triangle.
 * Height remains rational. No native rounding, radius, flags, snapping or cuts assumed.
 */
export function sourceNavigationTriangleAtXZ(mesh: SourceNavigationMesh, point: RawNavigationXZ) {
  const x = int32(point.x), z = int32(point.z);
  for (let i = 0; i < mesh.triangleIndices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => mesh.verticesRawInt3[mesh.triangleIndices[i + j]]);
    let wa = cross(b, c, x, z), wb = cross(c, a, x, z), wc = cross(a, b, x, z);
    let denominator = wa + wb + wc;
    if (denominator === 0n) continue;
    if (denominator < 0n) { wa = -wa; wb = -wb; wc = -wc; denominator = -denominator; }
    if (wa < 0n || wb < 0n || wc < 0n) continue;
    return {
      triangleIndex: i / 3,
      heightRawNumerator: wa * BigInt(a[1]) + wb * BigInt(b[1]) + wc * BigInt(c[1]),
      denominator,
      barycentricNumerators: [wa, wb, wc] as const,
    };
  }
  return null;
}
/** Fewest authored triangle transitions, with ascending-index ties.
 * This returns a corridor only, not movement waypoints or the native pathfinder.
 */
export function sourceNavigationCorridor(
  mesh: SourceNavigationMesh,
  neighbors: readonly (readonly number[])[],
  start: RawNavigationXZ,
  end: RawNavigationXZ,
) {
  const first = sourceNavigationTriangleAtXZ(mesh, start), last = sourceNavigationTriangleAtXZ(mesh, end);
  if (!first || !last) return null;
  const count = mesh.triangleIndices.length / 3;
  if (neighbors.length !== count) throw new RangeError('Matching exported triangle adjacency required');
  const previous = new Int32Array(count).fill(-1), queue = [first.triangleIndex];
  previous[first.triangleIndex] = first.triangleIndex;
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor];
    if (current === last.triangleIndex) {
      const result = [current];
      while (result[result.length - 1] !== first.triangleIndex) result.push(previous[result[result.length - 1]]);
      return result.reverse();
    }
    for (const next of neighbors[current]) {
      if (!Number.isInteger(next) || next < 0 || next >= count) throw new RangeError('Invalid triangle adjacency');
      if (previous[next] !== -1) continue;
      previous[next] = current; queue.push(next);
    }
  }
  return null;
}
