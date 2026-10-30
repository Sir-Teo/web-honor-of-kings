import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const built = await build({entryPoints:['src/native-equipment.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NativeEquipmentCatalog,nativeEquipmentCategoryMember,nativeEquipmentOwnLimitReached,loadNativeEquipmentCatalog} = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const profile = JSON.parse(await readFile('public/reference/native-equipment/profile.json','utf8'));
const icons = JSON.parse(await readFile('public/assets/native/equipment-icons/manifest.json','utf8'));
const catalog = new NativeEquipmentCatalog(profile,icons);

test('source249 retains660 records and admits117 default category-list rows with complete native icons', () => {
  assert.equal(catalog.rows.length,660);
  const defaults = catalog.rows.filter((row) => row.matchesDefaultCategoryListAdmission);
  assert.equal(defaults.length,117);
  assert.ok(defaults.every((row) => catalog.icon(row.id)), 'all source default category-list rows have exact native icon chains');
  assert.ok(profile.instructions['il2cpp:0x5400658'].some((i) => i.operation === 'mov w0, #0xf9'));
  assert.ok(profile.instructions['il2cpp:0x5417f80'].some((i) => i.operation === 'mov w0, #0x264'));
  assert.ok(catalog.rows.some((row) => row.raw.bInvalid === 1 && !row.matchesDefaultCategoryListAdmission));
});

test('source names/prices/raw stats and duplicate recipe ingredients survive without inferred discounts', () => {
  const sword = catalog.get(1111);
  assert.equal(sword.name,'Iron Sword'); assert.equal(sword.buyPriceRaw,275); assert.equal(sword.salePriceRaw,165);
  assert.equal(sword.raw.dwPhyAttack,20); assert.equal(sword.raw.dwSameReduceRatio,10000);
  assert.equal(nativeEquipmentCategoryMember(sword,1),true);
  assert.equal(nativeEquipmentCategoryMember(sword,2),false);
  assert.deepEqual(catalog.recipe(1121).prerequisiteIds,[1111,1111]);
  assert.ok(catalog.referenceCategory(1).some((row) => row.id===1111));
  assert.throws(() => nativeEquipmentCategoryMember(sword,-1));
  const wrong = structuredClone(profile); wrong.defaultTable.sha256='alternative450';
  assert.throws(() => new NativeEquipmentCatalog(wrong,icons),/Unproven/);
});

test('source zero maxOwn permits duplicates; actual nonzero limit compares owned count', () => {
  assert.equal(catalog.get(1111).raw.wMaxOwnCount,0);
  assert.equal(nativeEquipmentOwnLimitReached(catalog.get(1111),{owned:6,bought:9}),false);
  const limited=catalog.get(21352);
  assert.equal(limited.raw.wMaxOwnCount,1); assert.equal(limited.raw.bImmediatelyUse,0);
  assert.equal(nativeEquipmentOwnLimitReached(limited,{owned:0,bought:5}),false);
  assert.equal(nativeEquipmentOwnLimitReached(limited,{owned:1,bought:5}),true);
  assert.ok(catalog.rows.filter((r)=>r.matchesDefaultCategoryListAdmission).every((r)=>r.raw.wMaxOwnCount===0));
});

test('native PNG and source links are exact; unsupported icon processing fails closed', async () => {
  const image = catalog.icon(1111), bytes=await readFile('public'+image.url);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),image.pngSha256);
  const row=icons.icons.find((i) => i.equipmentIds.includes(1111));
  assert.equal(row.fullRegistryKey,'e98d418e1b09e049');
  assert.equal(row.gameObject.fileKey,'978d9d8965cd6312');
  assert.equal(row.gameObject.pathId,'3047248628566169451');
  const packed=structuredClone(icons);packed.icons.find((i) => i.equipmentIds.includes(1111)).settingsRaw=4;
  assert.equal(new NativeEquipmentCatalog(profile,packed).icon(1111),undefined);
});

test('reference loader reads only proven catalog and image manifests', async () => {
  const requested=[];
  const loaded=await loadNativeEquipmentCatalog(async(url)=>{requested.push(url);return {ok:true,json:async()=>url.includes('profile')?profile:icons};});
  assert.equal(loaded.get(1111).buyPriceRaw,275);
  assert.deepEqual(requested,['/reference/native-equipment/profile.json','/assets/native/equipment-icons/manifest.json']);
});

test('synchronous117-item module exactly preserves qualified source rows and icon hashes', async () => {
  const output = await build({entryPoints:['src/native-equipment-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
  const {nativeEquipmentProfile: rows,nativeEquipmentSource: source} = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
  assert.equal(rows.length,117); assert.equal(source.tableId,249);
  assert.deepEqual(rows.find((r) => r.id===11110).displayStats.dwMoveSpeed,{value:5,unit:'percent'});
  assert.deepEqual(rows.find((r) => r.id===1115).displayStats.dwMoveSpeed,{value:7.5,unit:'percent'});
  assert.deepEqual(rows.find((r) => r.id===1111).displayStats.dwPhyAttack,{value:20,unit:'integer'});
  assert.ok(profile.instructions['il2cpp:0x4862428'].some((i) => i.operation==='fdiv d8, d8, d9'));
  for (const row of rows) {
    const original=catalog.get(row.id); assert.equal(original.matchesDefaultCategoryListAdmission,true);
    assert.deepEqual(row.raw,original.raw); assert.deepEqual(row.prerequisiteIds,original.prerequisiteIds);
    assert.equal(row.buyPriceRaw,original.buyPriceRaw); assert.equal(row.name,original.name);
    assert.equal(row.iconSha256,catalog.icon(row.id).pngSha256);
  }
});
