/** Original12.1.1.6 conditional function113 mask consumer. No live buff admission. */
export const NATIVE_HOU_YI_STRENGTHENED_SELECTION_PROOF = { url: '/reference/native-combat/hou-yi-strengthened-selection.json', sha256: '8623ab1183db7653d97753b46bfda05b40d49f9cd5232ff91abdbd21e9a99823' } as const;
export function nativeHouYiStrengthenedBulletPrepared(masks: readonly number[], slot: number): boolean {
  if (!Number.isInteger(slot) || slot < 0 || slot > 31) throw new RangeError('slot must be0..31');
  for (const mask of masks) if (!Number.isInteger(mask) || mask < -2147483648 || mask > 2147483647) throw new RangeError('mask must be signed32');
  return masks.some(mask => mask === 0 || (mask & (1 << slot)) > 0);
}
export function nativeHouYiOrdinaryBulletActionPrepared(masks: readonly number[]): string {
  return 'prefab_characters/prefab_hero/169_HouYi/skill/' + (nativeHouYiStrengthenedBulletPrepared(masks, 0) ? 'a1b10' : 'a1b1');
}
