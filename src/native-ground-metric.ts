/** Derivative of NativeBattlefield's reflected affine position bridge.
 * This aligns an actor's +Z forward axis with a simulation direction despite
 * unequal X/Y scales. It does not establish native movement units or physics. */
export function nativeBridgeYaw(heading: number, simulationWidth: number, simulationHeight: number, groundWidth: number, groundDepth: number): number {
  return Math.atan2(-Math.cos(heading) * groundWidth / simulationWidth,
    -Math.sin(heading) * groundDepth / simulationHeight);
}
