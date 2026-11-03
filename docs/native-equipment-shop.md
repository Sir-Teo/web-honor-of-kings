# Standalone source-backed equipment shop

`src/native-equipment-shop.ts` mounts the recovered normal equipment form as a standalone DOM view. It uses the synchronous117-item source profile, exact native equipment icons, names, descriptions, prices, recipe ingredient IDs and category masks. Purchase decisions remain with host callbacks.

```ts
const shop = mountNativeEquipmentShop(container, {
  close: () => closeShop(),
  buy: id => game.buyEquipment(id),
  sell: slotIndex => game.sellEquipment(slotIndex),
  quote: id => ({ price: hostPrice(id), canBuy: hostMayBuy(id) }),
});
shop.update({ gold, inventory: equipmentIds });
shop.dispose();
```

Quote fields are `price`, `canBuy`, optional `reason`, `salePrice`, and `canSell`. Without a quote, the view displays the source base price and disables Buy; it does not infer eligibility from gold or inventory size. Item selection remains available. Sell is exposed only when its callback is supplied and an owned slot is selected; the callback must enforce actual sale rules. Optional quote sale fields control its displayed price and availability. Six common slots filter source `bType=0`; the separate `horizonEquipItem` shows source `bType=2` only while owned, preserving its authored hidden-empty state. Sell receives the original inventory index even if a horizon item precedes common items. Inventory updates are authoritative; clicks never mutate gold or equipment locally. Duplicate prerequisite IDs remain duplicate component buttons, without inferred discounts or consumption.

Tab and Shift+Tab wrap through currently visible, enabled shop buttons. Escape/B close the view; the match host restores focus to its Shop button when hiding the cached view. Scoreboard opening focuses Close, and closure returns focus to its HUD button. This is browser keyboard behavior, separate from native UI parity. `npm run test:browser -- --match` exercises the actual match screen for all three heroes, including changing quotes, an owned inventory slot and cached reopening.

Successful match purchases and sales refresh gold, quotes and inventory synchronously. Inventory changes clear an old slot selection even when another copy of the same item shifts into that slot; two rapid Sell clicks therefore cannot sell a different inventory entry through a stale index. Ordinary HUD gold refreshes preserve the current selection. Item descriptions and component buttons rebuild only when the selected item changes, preserving recipe focus during income/quote updates. Host callbacks still enforce transactions, prices and source stat application; the view never edits inventory locally.

## Preserved geometry and visuals

The normal match mounts this view only on the first shop opening. It retains the view for later openings, refreshes current gold/inventory and disposes it with the match. An unopened match creates no shop DOM or equipment icon/chrome requests. Explicit standalone mounts retain their existing behavior. [The performance audit](runtime-performance.md#build-the-equipment-shop-on-first-use) records the resource counts and purchase/reopen/restart checks.

The selected logical source is `UGUI/SystemRes/012_Battle/Form/Form_Battle_Equip.prefab`, registry root `a9f107c3dbd457ed`, as retained in `public/reference/native-equipment-layout/form-selection.json`. The generated `src/native-equipment-layout.ts` contains only selected controls and their full ancestor chains, reduced to the fields consumed by the shared `native-ui-geometry.ts` solver. The generator retains hashes of both input files. Run `python3 tools/extraction/generate_native_equipment_layout_module.py` after changing source layout evidence.

The form reference is1280×720. Main panel is1280×650 at top35.6; category menu140×575; Buy button216×48; each source item template94×92 with vertical list spacing6; item icons76×76. The source inventory HorizontalLayoutGroup has left padding7, spacing18, and child preferred width86/height102; the parent expands child height. Inventory icons78×78 and empty background80×80 come from serialized children. The view uses the form's fit scaling and centers the reference canvas when the containing aspect differs. Outer controls use the shared authored-chain solver, rather than hand-entered panel coordinates.

`public/assets/native/equipment-chrome/manifest.json` supplies native sprite crops, source nine-slice borders, pixels-per-unit and tint alpha. The view uses original sprite crops with CSS border-image for sliced controls; it does not stretch the edges of a pre-rendered panel raster. Source Frame/Image, bottom background, close button background/icon and Buy/Sell paths are resolved independently. Decorative alpha lives on a separate layer so it does not dim a button's child text. The catalog's117 item textures use their verified exported PNGs.

## Remaining prototype behavior

The source Simple branch contains **five** item groups whose authored rectangles overlap before runtime population/layout. The exact native grouping and content-layout method has not yet been recovered. The browser therefore uses one scrollable category grid with the recovered VerticalGrid2 enum, item-template size, native list width and spacing (seven columns at the reference size), instead of claiming the five uninitialized rectangles are final positions. The right panel's content uses CSS vertical layout corresponding to its serialized VerticalLayoutGroup. It uses the host's `Native HOK Text` font; native text-engine sizing and line breaking are not reproduced.

Seven populated source usage-mask categories1–7 expose all117 admitted items. Labels are English semantic labels for the recovered enum categories, rather than a verified localization-key-to-category UI join. Category0 Recommend has no population in this source profile and is not synthesized. The right-panel component navigation is a browser interaction using the exact prerequisite IDs; the native recipe-tree layout and pre-purchase controls are not implemented. Selection glow, recipe flow, focus handling, and overflow behavior remain browser implementations. The gold icon also resolves through the native chrome manifest. None of these qualifications appears as implementation text inside the product UI.

This is a view, not the native equipment purchase engine. Discounts, actor stat application, mutex rules, shop-range eligibility and native equipment replacement remain host-owned. The native form identity is retained APK12.1.1.6 static evidence; active gameplay form overrides were not observed. Runtime resource caches may contain a startup-merged12.1.1.7 diff.

## Validation

`node --test tests/native-equipment-shop.test.mjs` checks the117-item category partition, source panel/cell/button geometry, common/horizon index preservation, fit scaling, source hashes and native chrome borders. TypeScript compilation passes. No browser was controlled by this subtask; the parent task owns integrated browser QA. This subtask changed no Game, main or global style source.
