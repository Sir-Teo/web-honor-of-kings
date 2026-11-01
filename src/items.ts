import { nativeEquipmentRuntimeProfile, type NativeEquipmentRuntimeRow } from './native-equipment-runtime-profile';

export type EquipmentCategory = 'Attack' | 'Magic' | 'Defense' | 'Movement' | 'Jungle' | 'Vision' | 'Support';
export interface Equipment {
  id: string; nativeId: number; name: string; icon: string; category: EquipmentCategory; usageMask: number;
  cost: number; salePrice: number; description: string; native: NativeEquipmentRuntimeRow;
  attack: number; power: number; health: number; mana: number; armor: number; magicArmor: number;
  haste: number; moveSpeedBasisRaw: number; moveSpeedPercent: number; attackSpeedPercent: number;
  slot: 'common' | 'horizon';
}
const categories: readonly EquipmentCategory[] = ['Attack', 'Magic', 'Defense', 'Movement', 'Jungle', 'Vision', 'Support'];
const plain = (text: string | null) => (text ?? '').replace(/<\/?(?:color|size|b|i)(?:=[^>]*)?>/gi, '');
/** Exact default native catalog and displayed basis values. Actor-property
 * overrides and other effect/active groups remain separate; Game handles only the seven proven boots movement effects in group1411.
 * The practice calculator uses these base flat/percentage values explicitly;
 * it does not claim the native actor-property engine has been reconstructed. */
export const EQUIPMENT: Equipment[] = nativeEquipmentRuntimeProfile.map(row => ({
  id: String(row.id), nativeId: row.id, name: row.name ?? String(row.id), icon: row.iconUrl,
  category: categories.find((_, index) => (row.usageMaskRaw & (1 << (index + 1))) !== 0) ?? 'Attack', usageMask: row.usageMaskRaw,
  cost: row.buyPriceRaw, salePrice: row.salePriceRaw, description: [row.description, row.description2, row.additionalDescription].map(plain).filter(Boolean).join('\n'), native: row,
  attack: row.raw.dwPhyAttack, power: row.raw.dwMagicAttack, health: row.raw.dwHealthPoint, mana: row.raw.dwMagicPoint, armor: row.raw.dwPhyDefence, magicArmor: row.raw.dwMagicDefence,
  haste: row.raw.dwCDReduce / 10000, moveSpeedBasisRaw: row.raw.dwMoveSpeed, moveSpeedPercent: row.raw.dwMoveSpeed / 10000, attackSpeedPercent: row.raw.dwAttackSpeed / 10000,
  slot: row.raw.bType === 2 ? 'horizon' : 'common',
}));
const equipment = new Map(EQUIPMENT.map(item => [item.id, item]));
export const getEquipment = (id: string | number | undefined) => equipment.get(String(id));

/** Source recursive ingredient walk: direct owned ingredient wins before its
 * own recipe is traversed. Counts are reserved independently, so duplicate
 * ingredient IDs never consume one inventory item twice. Base-price baseline;
 * native mode/status price modifiers and special purchase branches remain open. */
export function quoteEquipmentRecipe(id: string, inventory: readonly string[]) {
  const item = getEquipment(id); if (!item) return undefined;
  const consumedIndices: number[] = []; let price = item.cost;
  const consume = (ingredient: number, ancestors: readonly number[]) => {
    if (ancestors.includes(ingredient)) throw new Error(`Cyclic native equipment recipe ${ingredient}`);
    const index = inventory.findIndex((owned, index) => owned === String(ingredient) && !consumedIndices.includes(index));
    if (index >= 0) { const owned = getEquipment(ingredient); if (owned) { consumedIndices.push(index); price = Math.max(0, price - owned.cost); } return; }
    for (const child of getEquipment(ingredient)?.native.prerequisiteIds ?? []) consume(child, [...ancestors, ingredient]);
  };
  for (const ingredient of item.native.prerequisiteIds) consume(ingredient, [item.nativeId]);
  return { item, price, consumedIndices };
}
