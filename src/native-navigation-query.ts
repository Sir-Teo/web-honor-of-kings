/** Source triangle-layer admission only; caller masks remain an explicit policy.
 * This does not perform actor-radius clearance, dynamic cuts or native pathfinding.
 */
export function nativeNavigationLayerAdmitted(flags: number, include: number, exclude: number): boolean {
  for (const value of [flags, include, exclude]) {
    if (!Number.isInteger(value) || value < -2147483648 || value > 4294967295) throw new RangeError('Expected 32-bit mask');
  }
  return (flags & include) !== 0 && ((exclude | 0) < 1 || (flags & exclude) === 0);
}
