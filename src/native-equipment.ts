/** Source-bound equipment reference. Raw stats/prices are not a purchase engine. */
export interface NativeEquipmentRow {
  id: number; name: string | null; buyPriceRaw: number; salePriceRaw: number;
  usageMaskRaw: number; invalidRaw: number; forbidInShopRaw: number;
  prerequisiteIds: number[]; requiredEquipIds: number[];
  sourceIconName: string | null; normalIconLogicalPath: string | null;
  raw: Record<string, number>; description: string | null; description2: string | null;
  additionalDescription: string | null; matchesDefaultCategoryListAdmission: boolean;
  passive: unknown; effects: unknown; active: unknown;
  sourceRow: number; sourceByteOffset: number;
}
export interface NativeEquipmentProfile {
  defaultTable: { nativeTableId: number; sourceKey: string; sha256: string; recordSize: number; recordCount: number; fullResidentBytesEqualSource: boolean };
  rows: NativeEquipmentRow[]; limits: string[];
}
interface Icon {
  name: string; equipmentIds: number[]; textureId: string; settingsRaw: number;
  alphaTexturePPtr: { m_PathID: string | number }; rendererFlipX: boolean; rendererFlipY: boolean;
  rendererColor: { r: number; g: number; b: number; a: number };
  textureRect: { x: number; y: number; width: number; height: number };
}
interface IconManifest {
  icons: Icon[]; textures: Record<string, { url: string; width: number; height: number; pngSha256: string }>;
}
const sourceSha = '480fdbc1b2a945adcc4fde29f007c813c20cfdd4069146c83842ddf60ce41d03';

/** Exact native default category-list predicate. This does not decide whether
 * the actor may purchase the equipment in a battle. */
export function matchesNativeDefaultEquipment(row: NativeEquipmentRow): boolean {
  const r = row.raw;
  return r.bIsBelongLevel === 0 && r.bLevel >= 1 && r.bLevel <= 3 && r.bInvalid === 0 && r.bIsAttachEquip === 0;
}
/** Utility.CheckMask fallback @0x42dcde0. Category zero is Recommend;
 * its native recommendation population is a separate source path. */
export function nativeEquipmentCategoryMember(row: NativeEquipmentRow, category: number): boolean {
  if (!Number.isInteger(category) || category < 0 || category >= 32) throw new Error('Native category index must be 0..31');
  return ((row.raw.wUsageMask >>> category) & 1) !== 0;
}

/** Native max-own guard only. Other mutex, mode, capacity, currency and stock
 * checks remain separate. Zero means this particular limit does not apply. */
export function nativeEquipmentOwnLimitReached(row: NativeEquipmentRow, counts: { owned: number; bought: number }): boolean {
  const limit = row.raw.wMaxOwnCount;
  if (limit === 0) return false;
  const count = row.raw.bImmediatelyUse !== 0 ? counts.bought : counts.owned;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Native equipment count must be a nonnegative integer');
  return count >= limit;
}

export class NativeEquipmentCatalog {
  readonly rows: readonly NativeEquipmentRow[];
  readonly source;
  readonly limits: readonly string[];
  private byId: Map<number, NativeEquipmentRow>;
  constructor(profile: NativeEquipmentProfile, private images?: IconManifest) {
    if (profile.defaultTable.nativeTableId !== 249 || profile.defaultTable.sourceKey !== '664a018b345c3281'
      || profile.defaultTable.sha256 !== sourceSha || !profile.defaultTable.fullResidentBytesEqualSource
      || profile.rows.length !== 660 || profile.defaultTable.recordSize !== 584) throw new Error('Unproven native equipment source');
    this.rows = profile.rows; this.source = profile.defaultTable; this.limits = profile.limits;
    this.byId = new Map(profile.rows.map((row) => [row.id, row]));
    if (this.byId.size !== profile.rows.length) throw new Error('Duplicate native equipment IDs');
    for (const row of profile.rows) if (row.matchesDefaultCategoryListAdmission !== matchesNativeDefaultEquipment(row)) throw new Error(`Equipment admission mismatch: ${row.id}`);
  }
  get(id: number) { return this.byId.get(id); }
  referenceCategory(category: number) {
    return this.rows.filter((row) => matchesNativeDefaultEquipment(row) && nativeEquipmentCategoryMember(row, category));
  }
  /** Retain duplicate ingredient IDs. Discounts, consumption/upgrade and
   * required-equipment semantics need native purchase-status evidence. */
  recipe(id: number) {
    const row = this.get(id);
    return row ? { prerequisiteIds: [...row.prerequisiteIds], requiredEquipIds: [...row.requiredEquipIds] } : undefined;
  }
  /** Return only an exact full-texture, unrotated, white-tinted native icon. */
  icon(id: number) {
    const icon = this.images?.icons.find((entry) => entry.equipmentIds.includes(id));
    if (!icon || (icon.settingsRaw >> 2 & 15) !== 0 || Number(icon.alphaTexturePPtr.m_PathID) !== 0
      || icon.rendererFlipX || icon.rendererFlipY || Object.values(icon.rendererColor).some((value) => value !== 1)) return undefined;
    const texture = this.images!.textures[icon.textureId], rect = icon.textureRect;
    if (!texture || rect.x !== 0 || rect.y !== 0 || rect.width !== texture.width || rect.height !== texture.height) return undefined;
    return texture;
  }
}

export async function loadNativeEquipmentCatalog(request: typeof fetch = fetch) {
  const read = async (url: string) => { const response = await request(url); if (!response.ok) throw new Error(`Native equipment: ${response.status}`); return response.json(); };
  const [profile, images] = await Promise.all([read('/reference/native-equipment/profile.json'), read('/assets/native/equipment-icons/manifest.json')]);
  return new NativeEquipmentCatalog(profile, images);
}
