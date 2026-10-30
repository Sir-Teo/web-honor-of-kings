/** Ordinary native maximum-pool transition, positive pool branch.
 * Source412581c rescales HP/MP with half-up integer division; normal HP setter
 * 2fd186c clamps to[0,max]. Mode/link overrides and MP's concrete setter remain
 * separate. The normal purchase path applies each ingredient removal before
 * the resulting item addition, preserving each intermediate rounding.
 * Sources: /reference/native-equipment/stat-application.json and
 * docs/native-movement-property-bridge.json levelUpPoolResponse. */
export function rescaleNativePool(current: number, oldMaximum: number, newMaximum: number): number {
  const oldMax = Math.max(0, Math.trunc(oldMaximum)), newMax = Math.max(0, Math.trunc(newMaximum));
  if (oldMax === 0 || newMax === 0) return 0;
  const value = Math.floor((Math.max(0, Math.trunc(current)) * newMax + Math.floor(oldMax / 2)) / oldMax);
  return Math.max(0, Math.min(newMax, value));
}
