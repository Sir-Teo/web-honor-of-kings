import './native-equipment-shop.css';
import { nativeEquipmentRuntimeProfile, nativeEquipmentRuntimeCategories, type NativeEquipmentRuntimeRow } from './native-equipment-runtime-profile';
import { nativeEquipmentLayout } from './native-equipment-layout';
import { groupNativeShopTiers, layoutNativeShopTiers, nativeShopTierPolicy } from './native-shop-tier-policy';
import { solveNativeShopRoot } from './native-shop-root-policy';
import { solveNativeUiRect } from './native-ui-geometry';

export interface NativeEquipmentQuote { price: number; canBuy: boolean; reason?: string; salePrice?: number; canSell?: boolean }
export interface NativeEquipmentShopOptions {
  close(): void; buy(id: number): void; sell?(slotIndex: number): void;
  /** No quote means reference-price inspection with buying disabled. */
  quote?(id: number): NativeEquipmentQuote | undefined;
}
export interface NativeEquipmentShopState { gold: number; inventory: number[] }
const MAIN = 'Form_Battle_Equip/Center/Panel_Main';
const SIMPLE = `${MAIN}/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple/Panel_ItemList0`;
const rows: readonly NativeEquipmentRuntimeRow[] = nativeEquipmentRuntimeProfile;
const byId = new Map(rows.map(row => [row.id, row]));
const categoryLabels: Record<number, string> = { 1: 'Attack', 2: 'Magic', 3: 'Defense', 4: 'Movement', 5: 'Jungle', 6: 'Vision', 7: 'Roaming' };
/** Native usage-mask predicate; recommendation population is a separate source path. */
export function nativeShopCategory(category: number) { return rows.filter(row => ((row.usageMaskRaw >>> category) & 1) !== 0); }
export function nativeShopInventorySlots(inventory: readonly number[]) {
  const indexed = inventory.map((id, index) => ({ row: byId.get(id), index }));
  return { common: indexed.filter(entry => entry.row?.raw.bType === 0).slice(0, 6), horizon: indexed.find(entry => entry.row?.raw.bType === 2) };
}
export const nativeShopCategories = nativeEquipmentRuntimeCategories.filter(category => rows.some(row => ((row.usageMaskRaw >>> category.value) & 1) !== 0));
interface ChromeEntry {
  canonicalPng?: string;
  canonicalIncludesCanvasGroupAlpha?: boolean;
  canvasGroups?: { component: { data: { m_Enabled?: number; m_Alpha: number; m_IgnoreParentGroups: boolean } } }[];
}
interface ChromeManifest { paths: Record<string, ChromeEntry> }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
  const node = document.createElement(tag); node.className = className; if (text !== undefined) node.textContent = text; return node;
};
function icon(row: NativeEquipmentRuntimeRow) { const image = el('img', 'native-equip-icon'); image.src = row.iconUrl; image.alt = ''; image.draggable = false; return image; }
function textOnly(value: string | null | undefined) { return (value ?? '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, ''); }
function formatGold(value: number) { return Math.max(0, Math.trunc(Number.isFinite(value) ? value : 0)).toLocaleString('en-US'); }
/** Standalone normal-form view. Gameplay pricing/eligibility is supplied by the host. */
export function mountNativeEquipmentShop(container: HTMLElement, options: NativeEquipmentShopOptions) {
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const root = el('section', 'native-equipment-shop'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Equipment shop'); root.setAttribute('aria-modal', 'true');
  const stage = el('div', 'native-equip-stage'); root.append(stage); container.append(root);
  const controller = new AbortController(); const signal = controller.signal;
  let chrome: ChromeManifest | null = null;
  let state: NativeEquipmentShopState = { gold: 0, inventory: [] }, selectedId = rows[0].id, category = 1, inventoryIndex: number | null = null, disposed = false;
  const positioned = new Map<HTMLElement, string>(); const chromeTargets = new Map<HTMLElement, string>();
  function place(node: HTMLElement, path: string, image = false) { stage.append(node); positioned.set(node, path); if (image) chromeTargets.set(node, path); return node; }
  // This source image has a CUIFullScreenAdapter ancestor. Its cover-sized
  // backdrop is independent of the fixed1280 Main panel and tier geometry.
  const backdrop = el('div', 'native-equip-source-backdrop'); root.prepend(backdrop); chromeTargets.set(backdrop, `${MAIN}/Bg/Bg`);
  place(el('div', 'native-equip-background'), `${MAIN}/BG`, true);
  place(el('div', 'native-equip-frame'), `${MAIN}/Frame/Image`, true);
  place(el('div', 'native-equip-bottom-background'), `${MAIN}/BG/Image_BottomBg`, true);
  place(el('div', 'native-equip-close-background'), `${MAIN}/Button_Close/Img_BtnBG1`, true);
  place(el('div', 'native-equip-close-background'), `${MAIN}/Button_Close/Img_BtnBG1/closeIcon`, true);
  const close = place(el('button', 'native-equip-close'), `${MAIN}/Button_Close`, true) as HTMLButtonElement;
  close.type = 'button'; close.setAttribute('aria-label', 'Close equipment shop'); close.addEventListener('click', options.close, { signal });
  const goldIcon = place(el('div', 'native-equip-gold-icon'), `${MAIN}/Panel_Gold/Image`, true); goldIcon.setAttribute('aria-hidden', 'true');
  const gold = place(el('div', 'native-equip-gold'), `${MAIN}/Panel_Gold/goldCntText`); gold.setAttribute('aria-label', 'Gold');
  const tabs = place(el('nav', 'native-equip-tabs'), `${MAIN}/Panel_EquipTab/MenuList`); tabs.setAttribute('aria-label', 'Equipment categories');
  const categoryButtons = nativeShopCategories.map(entry => {
    const button = el('button', 'native-equip-category', categoryLabels[entry.value] ?? entry.name.replace('en_EquipUsage_', ''));
    button.type = 'button'; button.dataset.category = String(entry.value); button.addEventListener('click', () => { category = entry.value; inventoryIndex = null; renderItems(); renderSelection(); }, { signal }); tabs.append(button); return button;
  });
  const viewport = place(el('div', 'native-equip-viewport'), `${MAIN}/Panel_EquipItemSimple/ScrollRect`);
  const content = el('div', 'native-equip-tier-content'); viewport.append(content);
  const tierViews = Array.from({ length: 3 }, (_, index) => {
    const group = el('section', 'native-equip-tier'), title = el('h2', 'native-equip-tier-title'), grid = el('div', 'native-equip-grid');
    group.dataset.tier = String(index + 1); group.append(title, grid); content.append(group); return { group, title, grid };
  });
  let tierRows = groupNativeShopTiers(nativeShopCategory(category));
  const info = place(el('div', 'native-equip-info'), `${MAIN}/Panel_InfoRoot/Panel_EquipInfo`);
  const name = el('h2', 'native-equip-name'); const description = el('div', 'native-equip-description'); const recipe = el('div', 'native-equip-recipe'); info.append(name, description, recipe);
  let renderedId: number | undefined;
  const buy = place(el('button', 'native-equip-buy'), `${MAIN}/Panel_InfoRoot/Panel_BuyEquip/buyBtn`, true) as HTMLButtonElement; buy.type = 'button';
  const sale = place(el('button', 'native-equip-sell'), `${MAIN}/Panel_InfoRoot/Panel_SaleEquip/saleBtn`, true) as HTMLButtonElement; sale.type = 'button';
  const buyLabel = el('span', 'native-equip-button-label'), saleLabel = el('span', 'native-equip-button-label'); buy.append(buyLabel); sale.append(saleLabel);
  const bag = place(el('div', 'native-equip-bag'), `${MAIN}/Panel_EquipBag`); bag.setAttribute('aria-label', 'Inventory');
  function inventoryButton(label: string) {
    const slot = el('button', 'native-equip-slot'); slot.type = 'button'; slot.setAttribute('aria-label', label);
    slot.addEventListener('click', () => { const index = Number(slot.dataset.inventoryIndex), id = state.inventory[index]; if (!Number.isInteger(index) || !byId.has(id)) return; selectedId = id; inventoryIndex = index; renderSelection(); }, { signal }); bag.append(slot); return slot;
  }
  const slots = Array.from({ length: 6 }, (_, index) => inventoryButton(`Inventory ${index + 1}`));
  const horizon = inventoryButton('Vision equipment'); horizon.classList.add('native-equip-horizon-slot'); horizon.hidden = true;
  buy.addEventListener('click', () => { if (options.quote?.(selectedId)?.canBuy) options.buy(selectedId); }, { signal });
  sale.addEventListener('click', () => { if (inventoryIndex !== null && state.inventory[inventoryIndex] === selectedId && options.quote?.(selectedId)?.canSell !== false) options.sell?.(inventoryIndex); }, { signal });
  root.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape' || event.key.toLowerCase() === 'b') { event.preventDefault(); options.close(); }
    if (event.key === 'Tab') {
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(button => button.getClientRects().length > 0);
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (event.shiftKey ? index <= 0 : index < 0 || index === buttons.length - 1) {
        event.preventDefault(); (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
  }, { signal });
  for (const event of ['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'keyup'] as const) root.addEventListener(event, e => e.stopPropagation(), { signal });
  root.addEventListener('contextmenu', event => { event.preventDefault(); event.stopPropagation(); }, { signal });
  function applyChrome(node: HTMLElement, entry?: ChromeEntry) {
    if (!entry?.canonicalPng) return;
    const layer = el('span', 'native-equip-chrome'); node.prepend(layer); node.classList.add('native-equip-has-chrome');
    // The fixed 1280×720 stage uses canonical rasters with source Image tint,
    // nine-slicing, GradientColor and CUIMirror already applied in source order.
    // CanvasGroup alpha remains a separate ancestor operation.
    if (!entry.canonicalIncludesCanvasGroupAlpha) {
      let alpha = 1;
      for (const { component: { data } } of entry.canvasGroups ?? []) {
        if (data.m_Enabled === 0) continue;
        if (data.m_IgnoreParentGroups) alpha = 1;
        alpha *= data.m_Alpha;
      }
      layer.style.opacity = String(alpha);
    }
    layer.style.backgroundImage = `url(${JSON.stringify(entry.canonicalPng)})`;
  }
  function renderItems() {
    tierRows = groupNativeShopTiers(nativeShopCategory(category));
    tierViews.forEach(({ title, grid }, index) => {
      grid.replaceChildren();
      // Exact native key-to-English localization; conditional Aid title mode
      // remains separate until its caller setting is identified.
      const nativeTitle = nativeShopTierPolicy.regularCategory.titles[index];
      title.textContent = nativeTitle.english; title.dataset.nativeTextKey = nativeTitle.key;
      for (const row of tierRows[index]) {
        const card = el('button', 'native-equip-card'); card.type = 'button'; card.dataset.itemId = String(row.id); card.title = row.name ?? String(row.id);
        card.setAttribute('aria-label', `${row.name}, ${row.buyPriceRaw} gold`); card.append(icon(row), el('span', 'native-equip-price', formatGold(row.buyPriceRaw)));
        card.addEventListener('click', () => { selectedId = row.id; inventoryIndex = null; renderSelection(); }); grid.append(card);
      }
    });
    categoryButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.category) === category)));
    resize();
  }
  function renderSelection() {
    const row = byId.get(selectedId)!; const quote = options.quote?.(selectedId);
    // Source descriptions/recipes are immutable. Quote and inventory refreshes
    // must not replace a focused component or reset description scroll.
    if (renderedId !== selectedId) {
      name.textContent = row.name ?? String(row.id);
      description.textContent = [...new Set([row.description, row.description2, row.additionalDescription].map(textOnly).filter(Boolean))].join('\n\n');
      recipe.replaceChildren();
      if (row.prerequisiteIds.length) {
        recipe.append(el('h3', 'native-equip-recipe-title', 'Components'));
        for (const id of row.prerequisiteIds) { const ingredient = byId.get(id); if (!ingredient) continue; const button = el('button', 'native-equip-component'); button.type = 'button'; button.append(icon(ingredient), el('span', '', ingredient.name ?? String(id))); button.addEventListener('click', () => { selectedId = id; inventoryIndex = null; renderSelection(); }); recipe.append(button); }
      }
      renderedId = selectedId;
    }
    buyLabel.textContent = `Buy  ${formatGold(quote?.price ?? row.buyPriceRaw)}`; buy.disabled = quote?.canBuy !== true; buy.title = quote?.reason ?? ''; buy.hidden = inventoryIndex !== null;
    sale.hidden = inventoryIndex === null || !options.sell; saleLabel.textContent = `Sell  ${formatGold(quote?.salePrice ?? row.salePriceRaw)}`; sale.disabled = quote?.canSell === false;
    content.querySelectorAll<HTMLButtonElement>('.native-equip-card').forEach(card => {
      const id = Number(card.dataset.itemId), item = byId.get(id)!; const price = options.quote?.(id)?.price ?? item.buyPriceRaw;
      card.setAttribute('aria-pressed', String(id === selectedId && inventoryIndex === null));
      card.setAttribute('aria-label', `${item.name}, ${formatGold(price)} gold`);
      const label = card.querySelector('.native-equip-price'); if (label) label.textContent = formatGold(price);
    });
    const { common, horizon: vision } = nativeShopInventorySlots(state.inventory);
    function renderSlot(slot: HTMLButtonElement, entry: typeof vision, label: string) {
      const owned = entry?.row; slot.replaceChildren();
      if (entry) slot.dataset.inventoryIndex = String(entry.index); else delete slot.dataset.inventoryIndex;
      if (chrome) { const bg = chrome.paths[`${MAIN}/Panel_EquipBag/equipItem0/imgBg`]; if (bg?.canonicalPng) slot.style.backgroundImage = `url(${JSON.stringify(bg.canonicalPng)})`; }
      if (owned) slot.append(icon(owned)); slot.disabled = !owned; slot.title = owned?.name ?? label;
      slot.setAttribute('aria-label', owned ? `${label}: ${owned.name}` : `Empty ${label.toLowerCase()}`);
      slot.setAttribute('aria-pressed', String(entry !== undefined && inventoryIndex === entry.index));
    }
    slots.forEach((slot, index) => renderSlot(slot, common[index], `Inventory ${index + 1}`));
    horizon.hidden = !vision; renderSlot(horizon, vision, 'Vision equipment');
  }
  function resize() {
    if (disposed) return; const { width, height } = root.getBoundingClientRect(); if (width <= 0 || height <= 0) return;
    const { scale, referenceStage, backdrop: cover } = solveNativeShopRoot({ width, height });
    Object.assign(stage.style, { width: '1280px', height: '720px', left: `${referenceStage.left}px`, top: `${referenceStage.top}px`, transform: `scale(${scale})` });
    Object.assign(backdrop.style, { left: `${cover.left}px`, top: `${cover.top}px`, width: `${cover.width}px`, height: `${cover.height}px` });
    for (const [node, path] of positioned) { const rect = solveNativeUiRect(nativeEquipmentLayout, path, { width: 1280, height: 720 }).cssBounds; Object.assign(node.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` }); }
    const viewportRect = solveNativeUiRect(nativeEquipmentLayout, `${MAIN}/Panel_EquipItemSimple/ScrollRect`, { width: 1280, height: 720 }).cssBounds;
    const contentRect = solveNativeUiRect(nativeEquipmentLayout, `${MAIN}/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple/Panel_ItemList0`, { width: 1280, height: 720 });
    const firstList = solveNativeUiRect(nativeEquipmentLayout, `${SIMPLE}/List`, { width: 1280, height: 720 });
    const factor = firstList.cssBounds.width / firstList.logicalSize.x;
    const contentWidth = viewportRect.width / factor;
    const layout = layoutNativeShopTiers(tierRows.map(rows => rows.length), contentWidth);
    Object.assign(content.style, { left: '0px', top: `${contentRect.cssBounds.top - viewportRect.top}px`, width: `${contentWidth}px`, height: `${layout.contentHeight}px`, transform: `scale(${factor})` });
    tierViews.forEach(({ group, title, grid }, index) => {
      const geometry = layout.groups[index]; group.hidden = !geometry.visible;
      Object.assign(group.style, { left: `${geometry.groupLeft}px`, top: `${geometry.top}px`, width: `${geometry.groupWidth}px`, height: `${geometry.height}px` });
      const titleRect = solveNativeUiRect(nativeEquipmentLayout, `${MAIN}/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple/Panel_ItemList${index}/TitleImage/TitleText`, { width: 1280, height: 720 }).cssBounds;
      Object.assign(title.style, { left: `${(titleRect.left - contentRect.cssBounds.left) / factor}px`, top: '0px', width: `${titleRect.width / factor}px`, height: `${titleRect.height / factor}px` });
      Object.assign(grid.style, { width: `${geometry.listWidth}px`, height: `${geometry.height}px`, gridTemplateColumns: `repeat(${geometry.columns}, ${nativeShopTierPolicy.layout.elementWidth}px)`, gridAutoRows: `${nativeShopTierPolicy.layout.elementHeight}px`, columnGap: `${nativeShopTierPolicy.layout.spacingX}px`, rowGap: `${nativeShopTierPolicy.layout.spacingY}px` });
    });
  }
  const observer = new ResizeObserver(resize); observer.observe(root);
  void fetch('/assets/native/equipment-chrome/manifest.json', { signal }).then(response => response.ok ? response.json() as Promise<ChromeManifest> : null).then(manifest => {
    if (!manifest || disposed) return;
    chrome = manifest;
    for (const [node, path] of chromeTargets) applyChrome(node, manifest.paths[path]);
    const tabPath = `${MAIN}/Panel_EquipTab/MenuList/ScrollRect/Content/ListElement_Template_Template_Template/Glow/Img_SelectBg`;
    const tabImage = manifest.paths[tabPath];
    if (tabImage?.canonicalPng) categoryButtons.forEach(button => button.style.setProperty('--native-equip-tab-selected', `url(${JSON.stringify(tabImage.canonicalPng)})`));
    renderSelection();
  }).catch(() => { /* Keep synchronous source geometry/catalog available if optional chrome cannot load. */ });
  gold.textContent = formatGold(state.gold); renderItems(); renderSelection(); resize(); close.focus({ preventScroll: true });
  return {
    update(next: NativeEquipmentShopState) {
      // Slot indices identify this inventory snapshot. Even an identical copy
      // shifting into a sold slot must not inherit the old Sell selection.
      const changed = next.inventory.length !== state.inventory.length || next.inventory.some((id, index) => id !== state.inventory[index]);
      state = { gold: next.gold, inventory: [...next.inventory] }; gold.textContent = formatGold(state.gold);
      if (changed) inventoryIndex = null;
      renderSelection();
    },
    dispose() { if (disposed) return; disposed = true; controller.abort(); observer.disconnect(); root.remove(); previousFocus?.focus({ preventScroll: true }); },
  };
}
