import { nativeFlatNavPointNode, type NativeFlatNavMesh } from './native-flat-navigation-resolver';
import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_GROUND_CANDIDATE_SOURCE = {
  url: '/reference/native-combat/arthur-ground-candidate.json',
  sha256: 'ca9f23c66948c06f7fbb206513f567b545fb992177782e70d946a38128ae6a05',
} as const;
/** Current source-joined positive key0 ground callback, restricted to the
 * freshly verified point-grid cell340. This does not clamp candidate XYZ. */
export function nativeArthurGroundFromCapturedPrimaryCell(input: {
  candidate: NativeRawInt3; frame: number; initialized: boolean;
  includeMask: number; secondaryMask: number;
}, admission: {
  currentFrame0Key0MapAndGeometryJoinResolved: true;
  currentCell340CandidateOrderResolved: true;
  currentMapEnabledAndMaskOverrideResolved: true;
  currentCachedWorldPositionAndHeightReceiverResolved: true;
  noInterveningMeshOrCallbackMutation: true;
}) {
  for (const key of ['currentFrame0Key0MapAndGeometryJoinResolved','currentCell340CandidateOrderResolved','currentMapEnabledAndMaskOverrideResolved','currentCachedWorldPositionAndHeightReceiverResolved','noInterveningMeshOrCallbackMutation'] as const)
    if (admission[key] !== true) throw new RangeError(`Unproved ${key}`);
  for (const n of input.candidate) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 candidate required');
  if (input.frame !== 0 || input.initialized !== true || input.includeMask !== 129 || input.secondaryMask !== 0)
    return { status: 'unsupported' as const, reason: 'Unadmitted ground frame, initialization or masks' };
  const mesh: NativeFlatNavMesh = NATIVE_FLAT_NAV_MESH, grid = mesh.grid;
  const x = Math.trunc(((input.candidate[0]-grid.minimumX)|0)/grid.cellSize);
  const z = Math.trunc(((input.candidate[2]-grid.minimumZ)|0)/grid.cellSize);
  if (x < 0 || z < 0 || x >= grid.columns || z >= grid.rows || z*grid.columns+x !== 340)
    return { status: 'unsupported' as const, reason: 'Uncaptured point-grid cell' };
  const expected = [477,478,480,481,501,540], candidates: readonly number[] = grid.cells[340];
  if (candidates.length !== expected.length || candidates.some((v,i)=>v!==expected[i])) throw new RangeError('Unproved current cell candidate order');
  const node = nativeFlatNavPointNode(mesh,input.candidate,129,0);
  if (node === null) return { status: 'unsupported' as const, reason: 'Key0 point query failed; other-map fallback unresolved' };
  const triangle = mesh.nodes[node].indices.map(i=>mesh.vertices[i]);
  if (triangle.some(p=>p[1]!==0)) return { status: 'unsupported' as const, reason: 'Unadmitted nonflat ground triangle' };
  return {
    status: 'resolved' as const, callbackAccepted: true as const, selectedMapKey: 0 as const,
    selectedNode: node, outputHeight: 0 as const, outputMetadataByte: 0 as const,
    candidateUnchanged: [...input.candidate] as [number,number,number],
    actorPositionCommitted: false as const, navigationSolvedByHelper: false as const,
  };
}
