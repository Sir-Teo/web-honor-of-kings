/** Prepared ordinary original source inputs; root targeting and native actor installation are separate. */
export const NATIVE_HOU_YI_S2_SPAWN_PROOF = {
  url: '/reference/native-combat/hou-yi-s2-spawn.json',
  sha256: '9c3b2029ba758fc4bccc275807ebc09c5f80c6f887dcc59647e2d3861c879ec7',
} as const;
type RawPoint = readonly [number, number, number];
export function nativeHouYiS2PreparedSpawn(input: {
  resolvedTargetRaw: RawPoint;
  sourcePhysicalForwardAtSpawnRaw: RawPoint;
  sourceContextValid: true;
  primaryPhysicalTransform: true;
  contextOverride1ea: false;
  sameCellZeroInteger: true;
}) {
  if (input.sourceContextValid !== true || input.primaryPhysicalTransform !== true || input.contextOverride1ea !== false || input.sameCellZeroInteger !== true)
    throw new Error('Requires unchanged ordinary source context, primary transform, integer cell0 and no context override.');
  for (const vector of [input.resolvedTargetRaw,input.sourcePhysicalForwardAtSpawnRaw]) {
    if (vector.length !== 3 || vector.some(v=>!Number.isInteger(v)||v < -2147483648||v > 2147483647))
      throw new RangeError('Native source vectors must contain three signed32 integers.');
  }
  return {positionRaw:[...input.resolvedTargetRaw] as [number,number,number],forwardRaw:[...input.sourcePhysicalForwardAtSpawnRaw] as [number,number,number]};
}
