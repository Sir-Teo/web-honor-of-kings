import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
async function module(path) {
  const output = await build({ entryPoints: [path], bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'empty' } });
  return import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
}
const { nativeShopCategories, nativeShopCategory, nativeShopInventorySlots } = await module('src/native-equipment-shop.ts');
const { nativeEquipmentLayout: layout, nativeEquipmentLayoutSource: source, nativeEquipmentLayoutMetrics: metrics } = await module('src/native-equipment-layout.ts');
const { solveNativeUiRect, solveNativeUiScale } = await module('src/native-ui-geometry.ts');
const main = 'Form_Battle_Equip/Center/Panel_Main';
const near = (a,b) => assert.ok(Math.abs(a-b)<.001, `${a} != ${b}`);
test('populated native usage-mask categories expose all117 exact source items once', () => {
  assert.deepEqual(nativeShopCategories.map(x=>x.value),[1,2,3,4,5,6,7]);
  const items = nativeShopCategories.flatMap(c => nativeShopCategory(c.value));
  assert.equal(items.length,117); assert.equal(new Set(items.map(x=>x.id)).size,117);
  assert.equal(nativeShopCategory(0).length,0); // No invented recommendation population.
  assert.equal(nativeShopCategory(1).find(x=>x.id===1111).buyPriceRaw,275);
  assert.ok(items.every(x=>x.iconUrl.startsWith('/assets/native/equipment-icons/')));
});
test('normal form geometry preserves source panels and fit scaling', () => {
  const bounds = path => solveNativeUiRect(layout,main+path,{width:1280,height:720}).cssBounds;
  const panel = bounds(''); near(panel.left,0); near(panel.top,35.6); near(panel.width,1280); near(panel.height,650);
  const tabs = bounds('/Panel_EquipTab/MenuList'); near(tabs.width,140); near(tabs.height,575);
  const buy = bounds('/Panel_InfoRoot/Panel_BuyEquip/buyBtn'); near(buy.left,1037); near(buy.width,216); near(buy.height,48);
  const cell = bounds('/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple/Panel_ItemList0/List/ScrollRect/Content/ListElement_Template'); near(cell.width,94.002879858); near(cell.height,92.002818584);
  assert.equal(solveNativeUiScale({width:1920,height:1080},{x:1280,y:720},false),1.5);
  assert.equal(solveNativeUiScale({width:1280,height:960},{x:1280,y:720},false),1);
  const metric=metrics[main+'/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple/Panel_ItemList0/List'].CUIListScript;
  assert.equal(metric.m_listType,2); assert.deepEqual(metric.m_elementSpacing,{x:0,y:6});
});
test('selected generated geometry stays bound to exact normal form source and chrome', async () => {
  const raw = await readFile('public/reference/native-equipment-layout/layout.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),source.layoutSha256);
  assert.equal(source.root.fileKey,'a9f107c3dbd457ed');
  const chrome=JSON.parse(await readFile('public/assets/native/equipment-chrome/manifest.json','utf8'));
  const bg=chrome.paths[main+'/BG']; assert.equal(bg.imageType,1);
  assert.deepEqual(bg.nineSlice.sourceBorderLeftBottomRightTop,[7,6,1,1]);
  assert.ok(chrome.paths[main+'/Button_Close/Img_BtnBG1/closeIcon'].spritePng);
});

test('common and horizon slots retain authoritative inventory indices', () => {
 const vision=nativeShopCategory(6).find(row=>row.raw.bType===2); assert.ok(vision);
 const slots=nativeShopInventorySlots([vision.id,1111,1111]);
 assert.deepEqual(slots.common.map(entry=>entry.index),[1,2]); assert.equal(slots.horizon.index,0);
 assert.equal(nativeShopInventorySlots([]).horizon,undefined);
 assert.ok(layout.selected[main+'/Panel_EquipBag/horizonEquipItem']);
});
