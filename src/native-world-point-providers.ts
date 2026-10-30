export interface NativeWorldPoint { x: number; y: number; z: number }
export interface NativeWorldPointProvider {
  present: boolean;
  generationMatches: boolean;
  currentAccepted?: boolean;
  destinationAccepted?: boolean;
  /** Null means an actual provider projection failure; omitted is unresolved. */
  projectedPoint?: NativeWorldPoint | null;
}
export interface NativeWorldPointAdmission {
  actualProviderListResolved: true;
  actualProviderGeometryResultsResolved: true;
  sameInitializedNativeCell: true;
  providerListStableDuringCallbacks: true;
}
export const NATIVE_WORLD_POINT_PROVIDER_SOURCE = {
  url: '/reference/native-combat/world-point-provider-loops.json',
  sha256: '2c171726a40a0bedc1d37439ce17ff18b34fe50c944c34f036b0cd955cd2a2c1',
} as const;
type ProviderCall = { call: 'accept'; provider: number; phase: 'current' | 'destination'; mode: 1 }
  | { call: 'project'; provider: number; mode: 1 };
function admit(a: NativeWorldPointAdmission) {
  for (const k of ['actualProviderListResolved', 'actualProviderGeometryResultsResolved', 'sameInitializedNativeCell', 'providerListStableDuringCallbacks'] as const)
    if (a[k] !== true) throw new RangeError(`Unproved ${k}`);
}
function point(p: NativeWorldPoint): NativeWorldPoint {
  for (const n of [p.x, p.y, p.z]) if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Native signed32 point required');
  return { ...p };
}
function present(p: NativeWorldPointProvider) {
  if (typeof p.present !== 'boolean' || typeof p.generationMatches !== 'boolean') throw new RangeError('Actual provider handle validity required');
  return p.present && p.generationMatches;
}
function predicate(p: NativeWorldPointProvider, phase: 'current' | 'destination') {
  const result = phase === 'current' ? p.currentAccepted : p.destinationAccepted;
  if (typeof result !== 'boolean') throw new RangeError(`Unresolved ${phase} provider predicate`);
  return result;
}
/** 2a12a40→2a115d8 after the actual candidate/radius1000 region refresh.
 * No empty retained array is substituted for that refresh. */
export function nativeWorldValidateFromRefreshedProviders(
  providers: readonly NativeWorldPointProvider[],
  admission: NativeWorldPointAdmission & { candidateRefreshForRadius1000Resolved: true },
) {
  admit(admission);
  if (admission.candidateRefreshForRadius1000Resolved !== true) throw new RangeError('Unresolved candidate provider refresh');
  const calls: ProviderCall[] = [];
  for (const [i, p] of providers.entries()) {
    if (!present(p)) continue;
    calls.push({ call: 'accept', provider: i, phase: 'destination', mode: 1 });
    if (!predicate(p, 'destination')) return { accepted: false, calls, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
  }
  return { accepted: true, calls, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
}
function distanceXZ(a: NativeWorldPoint, b: NativeWorldPoint) {
  const dx = BigInt((a.x - b.x) | 0), dz = BigInt((a.z - b.z) | 0);
  return BigInt.asIntN(64, dx * dx + dz * dz);
}
/** Whole 2a11d60 arbitration with actual provider results supplied.
 * It does not calculate provider geometry or admit an identity projection. */
export function nativeWorldProjectFromProviderResults(input: {
  current: NativeWorldPoint; outputBefore: NativeWorldPoint;
  providers: readonly NativeWorldPointProvider[];
}, admission: NativeWorldPointAdmission) {
  admit(admission);
  const current = point(input.current), before = point(input.outputBefore), calls: ProviderCall[] = [];
  let selected: NativeWorldPoint | undefined;
  for (const [i, p] of input.providers.entries()) {
    if (!present(p)) continue;
    calls.push({ call: 'accept', provider: i, phase: 'current', mode: 1 });
    if (!predicate(p, 'current')) continue;
    calls.push({ call: 'accept', provider: i, phase: 'destination', mode: 1 });
    if (predicate(p, 'destination')) continue;
    calls.push({ call: 'project', provider: i, mode: 1 });
    if (p.projectedPoint === undefined) throw new RangeError('Unresolved provider projection');
    if (p.projectedPoint === null) return { success: true, outputPoint: current, outputWritten: true, calls, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
    const candidate = point(p.projectedPoint);
    if (!selected || distanceXZ(current, candidate) < distanceXZ(current, selected)) selected = candidate;
  }
  return { success: !!selected, outputPoint: selected ?? before, outputWritten: !!selected, calls, actorPositionCommitted: false as const, navigationSolvedByHelper: false as const };
}
