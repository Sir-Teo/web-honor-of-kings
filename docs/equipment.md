# Equipment and builds

[Play](../README.md) · [Guides](README.md) · [Tests](checks.md#equipment)

[Buying](#buying-and-planning) · [Auto-buy](#automatic-purchases) · [Exchanges](#item-effects-and-exchanges) · [Roaming](#roaming-and-support) · [Defense](#magic-and-defense) · [Execute](#execute-timing) · [Smite](#jungle-equipment-and-smite)

## Buying and planning

In a 5v5, open **Equipment → Key** or press **B** then **K** for gear suggestions. Each row pairs an item with an opponent, using their hero, public equipment or the physical and magic damage they have dealt to you. Select a row to inspect it. **Preorder** puts one copy ahead of your build in Quick Buy. The browser keeps your saved builds intact.

The [key item recommendations described in the game’s update notes](https://www.taptap.cn/moment/309739763248663740) use matchup data. This offline version uses local rules. For example, against Cai Yan it suggests Blazing Cape for tanks, Venomous Staff for magic users and Mortal Punisher for physical attackers. Each reduces healing by 35% for 2.5 seconds.

In a 5v5 match, drag the chat bubble onto the gold bag or press **Enter** then **B** to report how much gold you need for your preorder or next build item. The cost includes owned components. If auto-buy changes the target mid-drag, release to cancel. To [share the price difference for a specific item](https://www.taptap.cn/moment/128967790387266875), inspect it in Equipment and tap the paper plane or press **Y**. Select an inventory slot to report ownership. In portrait Classic view, open **Recipe** to reach the send button.

The icon is `BattleEquip_Btn_Send` from the supplied APK. The browser adds the gold bag gesture and keyboard shortcuts. Sending resumes play and puts the item in team chat history. It leaves purchases and tactical orders unchanged.

During a match, tap the icon at the top left of Equipment or press **B**, then **T**. Choose **1 Classic** for direct purchases, **2 Compact** for a dense grid of icons and prices, or **3 Detailed** for the item list alongside its recipe. The browser saves this choice. In Compact and Detailed, select an item to inspect it before pressing **Buy**. With a catalog item focused, use the arrow keys, Home or End to move and Enter to inspect.

When an upgrade consumes equipment, **Net stats** in the item details and recipe shows what changes after you buy. For example, combining Swiftstrike Lance, Ironbrand and Iron Sword into Tempest adds 150 max HP and costs 5 attack. The attack speed stays the same. A free switch also names the item you’ll give up.

The comparison uses your current level, Arcana, permanent equipment bonuses and stat caps. It updates as you level up, earn jungle stacks or change roaming priority. **Inactive** means an ally would keep roaming priority. If buying the item consumes a Ruby, you can lose its HP until priority changes. Max HP measures capacity. Check the item descriptions for active skills and effects that depend on combat.

In Detailed, tap Basic, Advanced or Final to filter by tier. Tap the selected filter again to clear it. Choose a component in the tree and buy it to update the original recipe in place. Select **Show tree** to switch to a component or upgrade. Each owned copy gives credit on one branch. When a separate purchase could use credit allocated to a different branch, the detail panel explains the difference.

The 12.1.1.10 `Form_Battle_Equip` prefab supplies three layout choices, the 554-unit list and 320-unit tree, tier frames and price plate. The [shop update notes](https://www.taptap.cn/moment/30012035009875114) describe the compact option and saved layout. The browser uses English labels, moves details below the list on narrow screens and infers tiers from full prices under 700, 700–1,999 and 2,000 gold or higher.

Open Equipment → Edit build, choose a hero, select a slot and pick its replacement. Changes save locally per hero. Reset restores that hero's role defaults. You can also edit the active hero's build from the match shop. Moving boots to a different slot swaps the two items.

During a match, press **V** to buy the first offer or **Shift + V** for the second. Tap either item on touch, even while steering. Tap the gold bag or press **B** to browse the full shop. A second finger can open the shop, choose equipment and close it while your first finger stays on the screen. In 5v5, the match clock below **Close** keeps running. A ground route keeps running, and a thumb already on the joystick can still steer. Movement keys held when you open the shop keep working until you release them. Close the shop to start a new movement gesture or key press. Opening the shop cancels held attacks and skill aim. Combat, respawns, income, auto-buy and free switch timers continue. Press **B** again, press **Escape** or tap **Close** to return. Use **Pause** to stop the match. Practice still pauses while you shop.

The shop, Presets and the sale confirmation show your health and current action. **Steering** means you’re holding a direction. **On route** and **Attack-move** show a ground order. Recall and Teleport count down to arrival. A hit turns the health display red for two seconds. When you’re down, the timer shows when you’ll return.

In the live shop, **Route** opens the [return planner](controls.md#walking-and-queued-routes) while you wait for a fountain respawn. Once you have a route, **Stop** or **X** cancels the entire walk and leaves the shop open. The time beside **Stop** estimates arrival at the final destination, including any wait to respawn. When space allows, a queued route also shows the time to the next stop before the arrow. A recent hit takes priority over the estimate. Boots and other speed changes update the times.

Run `node tests/shop-steering.cjs` to check movement, purchases, a hit and respawn while shopping. Run `node tests/live-shop.cjs` for the 5v5 checks. With 247 gold at 0:29 and the Boots of Speed recipe open, the first three passive gold enable the purchase at 0:30. The test checks both sides of a price threshold in Classic, Compact and Detailed. It also covers auto-buy under the presets panel, the free switch deadline and pausing when the window loses focus. Run `node tests/practice.cjs` for the Practice shop.

Quick buy follows the six build slots in order. It offers up to two distinct affordable components of the current item. An affordable upgrade takes priority over its parts. Auto-buy only counts down on the first offer. The gold bag, shop plate, icon frame, price plate, exchange symbol and description background come from the 12.1.1.10 battle interface. Wide screens stack the offers as in the APK’s `Panel_quicklyBuy`. Portrait and compact screens put them side by side.

On touch screens, hold either Quick Buy price for one second to inspect the item. After a quarter second, a prompt above the action shows the item name and the price after component credit. If auto-buy is counting down, the prompt shows the time left. The panel shows the planned upgrade, the stat changes after using your components, and how much gold you would have left. Lift to close it. A short tap buys the item. Auto-buy keeps counting down during inspection. If it buys the item, the panel closes and lifting won’t buy another copy.

When you cannot afford an offer, the ring beside the gold bag shows how much of the next price you have saved. **Need 175** means you’re 175 gold short. This can be the price of a component. Tap the ring to inspect that item’s recipe without buying anything. **Shift + B** opens the same recipe or the first affordable offer. **Back** returns to that item in the catalog.

If a payout makes the item affordable while you’re holding the ring, lift and tap the price to buy. The ring gives way to camp and objective shortcuts on touch screens. To hide the ring, turn off **Settings → Battle → Show next item**. Affordable offers and auto-buy work independently of this setting.

An exclamation mark on the gold bag means an affordable planned item needs an empty slot and Quick Buy has no other offer. If another planned upgrade can use a component in your bag, the ring keeps showing how much you need for it. Otherwise, tap **Full** beside the bag to inspect the blocked recipe. You can also open Equipment and select **Inventory full**. While you browse, the warning updates as you earn gold. It disappears when you can afford a planned upgrade that fits, and the catalog stays in place. If only the slot limit blocks your purchase, select **Replace…** on the recipe or in the item details. Choose one of the six items in your bag or press **1–6**. Each option shows the sale price and how much gold you would have left or still need.

Select a slot to see the net stat change for the whole trade. On touch screens you can choose a slot, cancel or confirm with a second finger while the first stays on the field. Select **Sell & buy** to complete both steps. If you change slots while holding that button, or earn enough gold during the press, lift and tap again to confirm. **Cancel** or **Esc** returns to the shop without selling anything. The match keeps running in 5v5. If auto-buy changes the bag, review the new inventory before trying again. A sale returns 60% of the item price and the new item goes at the end of the bag. The purchase history records both steps. Upgrades still use component credit and eligible switches stay free.

To sell an item on its own, select it in the inventory and choose **Sell**. The badge uses `EquipBtn/Image_EquipRcmdLock` and its `Battle_Img_TanHao` sprite from the supplied APK. The browser infers when to show it from the current purchase quote and the [description of blocked recommendations](https://www.taptap.cn/moment/30012035009875114).

Use **Shop → Presets** to switch Quick Buy between the hero’s three saved equipment plans, following the [in-match preset flow](https://www.reddit.com/r/honorofkings/comments/1imkiub/). On desktop press **B**, then **P**, then **1–3**. Green borders mark owned copies. The preview shows an affordable purchase or the target you are saving for, with component credit. Existing preorders stay first. Switching lasts for this match and keeps your inventory, common skill, Arcana and skill order. **Edit build** and **Reset** save changes to the selected slot.

Select **Recipe** under any item or on a selected inventory slot to inspect its components, credit and upgrades. Select **Preorder** to prioritize one copy for this match, following the [in-game preorder flow](https://www.zhihu.com/en/answer/1438525190). Quick Buy offers affordable components and waits when you need more gold. You confirm each purchase unless [auto-buy](#automatic-purchases) is on. Open the order above the inventory to cancel it, or choose another recipe to replace it. Buying the target or an incompatible item clears the order and resumes the saved build.

## Automatic purchases

In **Settings → Battle**, enable **Auto-buy equipment** to follow the active shop preset and buy affordable parts. An explicit preorder takes priority. Tap the offer or press **V** to buy early. You can buy while steering and aiming. If auto-buy finishes while you hold the offer, lift and tap again to buy another copy. Pausing stops the countdown. Editing any slot in the plan, changing the offer or buying or selling an item restarts the five-second countdown. The option defaults to off.

In the live 5v5 shop, **Auto 5s** under your gold means the pictured item will be bought in five seconds of match time. Wider screens also show the item name and price. The icon and countdown stay visible while you review presets or choose an item to sell. Switching to a different build cancels the old countdown immediately, even if both plans start with the same item. Identical plans keep their countdown.

If an automatic purchase changes the inventory while you hold a shop button, check the new price and press again. In Detailed view, the recipe and its price return to the main item when a component branch changes.

If you switch away from Smite, Quick Buy replaces the jungle slot with an unused item from the lane or role plan. If you already have all five non-boot recommendations in the plan, it chooses the recommended boots. Switching back to Smite restores your saved jungle setup unless you edited the build.

Quick Buy counts an upgraded active item toward its original slot. It matches exact copies first, so a build that calls for two copies still needs two. If your build includes a Pearl of Origin upgrade, you can buy its base item before 20:00 and keep working on the other slots. Quick Buy returns to the upgrade when a Pearl becomes available.

After your second revival, Quick Buy skips Sage’s Sanctuary. The preset shows **Sanctuary spent**. You can still preorder or buy the item for its stats. Rebuying it leaves the revival count unchanged.

When auto-buy completes, the item icon rises beside your health bar for one second using the APK’s `AutoBuyEquip` motion and fade. Reduced motion holds it still. The icon stays beside your own health bar even while you follow a nearby teammate. It starts on whichever side clears heroes, bars and controls. If something crosses that spot, the icon disappears while the spot is occupied. If neither side fits, the usual purchase message still works. Compact layouts reserve both offer slots so buying an item keeps the camera steady.

The [auto-purchase guide](https://revolutionarena.com/english/honor-of-kings-basic-game-guide-with-the-main-information-about-the-mobile-moba/) describes following a preset. APK 12.1.1.10 includes `AutoBuyEquipModeToggle` and `AutoBuyEquipCounting`. The five-second delay is a browser tuning choice.

## Item effects and exchanges

[Shadow Ripper](https://hokstats.gg/items/1136/) combines [Thunderclap Brand](https://hokstats.gg/items/1116/) with [Twinblades of Destruction](https://hokstats.gg/items/1123/). The three new icons, including Plume of Enchantment, come from APK 12.1.1.10.

The shop uses [HoK Hub](https://hub-game.com/hok/en/items) and HoKStats prices for [Iron Sword](https://hokstats.gg/items/1111/) (275 gold), [Dagger](https://hokstats.gg/items/1112/) and [Vampiric Scythe](https://hokstats.gg/items/1114/) (300 each). [Bloodweeper](https://hokstats.gg/items/1132/) costs 2,000 gold. Combining Bloodsoul (800) and [Sunglow Striker](https://hokstats.gg/items/1122/) (760) costs another 440. Each branch can use one Iron Sword. The shop credits each owned component once and keeps the amounts paid in saved match receipts. Bloodweeper uses HoK Hub’s 80 attack, consistent with the [Season 16 change](https://www.offstage.ru/industry/news/obnovlenie-honor-of-kings-ot-23-06-2026-start-16-go-sezona-edinyj-potok-i-dve-novye-roli-ditya-potoka). These are external balance references and may differ from APK 12.1.1.10.

**Lifesteal** in Pause → Stats and match reports separates [ordinary attacks from physical skills](https://m.hupu.com/bbs/633640908.html). For example, with Vampiric Scythe alone, Arthur heals from basic attacks and Valiant Charge. Whirling Strike needs [Bloodweeper’s Recuperation](https://vgvd.gg/en/items/bloodweeper) for 25% physical skill lifesteal. One copy enables the passive. Multiple copies add ordinary attack lifesteal and keep the same skill rate. Healing uses actual HP lost after defenses and shields. True damage, secondary effects and buildings are excluded. The browser uses the full rate on each eligible skill hit. Individual area and multi-hit modifiers remain unverified.

All six upgraded boots use the [global equipment reference](https://hub-game.com/hok/en/items) for passive values. In the battle shop, open Boots and select a different pair to switch for free after five minutes. The browser starts that timer on purchase and after each switch, independently of roaming gear. Level bonuses scale linearly from level 1 to 15. Resistance combines multiplicatively with Frenzy. It shortens hero stuns, silences and slows, but not the short slows renewed while standing in a zone or those from equipment. Dexterity heals once per basic attack against units. Divine Wind appears on the HUD while the speed bonus is active.

During battle, press **B** or tap the gold counter to open Equipment. On landscape screens at least 600 pixels wide and 1.2 times as wide as tall, select an item name to inspect its stats and purchase conditions. Select the icon or price to buy immediately, or use the detail panel’s Buy or Preorder button. The chevron opens the recipe. Use **Tabs left** or **Tabs right** to move the categories to the opposite side. The browser saves this preference. Narrow screens show full descriptions in the scrolling list with a Recipe button under each item.

The eye button beside **Presets** opens the six-item Quick Buy plan from the APK’s `PreviewEquipPanel`. Tap a planned item to inspect its recipe without buying it. Back returns to the same slot. Each owned copy checks off one slot, even when a plan lists an item twice. To change plans, press **P** and choose **1**, **2** or **3**, or tap **Presets**. The preview updates immediately and stays open until you hide it or close the shop.

The layout follows the 1280 × 650 `Form_Battle_Equip` panel and the `Equip_Left` and `Equip_Right` clips from the supplied APK. The browser widens the info panel for English text and keeps the six inventory slots visible below the catalog. `tools/field.py` checks the panel dimensions and extracts the shared battle sprites.

Browse 115 items by category in the lobby or open the shop during battle. The price shown in battle already credits owned components. Upgrades consume those components, including duplicate ingredients. Select a bag slot and press Sell to recover 60% of the price. Each role has a separate bot purchase plan.

The numbers over inventory icons show seconds left on active equipment, roaming skills, Dark Curtain, Mana Shield and Revive. Check the recipe or hold a Quick Buy offer before buying an upgrade to see any cooldown it inherits. The replacement window shows the timers on both the incoming item and the items you could sell. A **×** on Sage’s Sanctuary means both revives are spent. Starburst waits for the team cooldown and a charge. The web shop reuses the APK’s `Battle_SkillCd_2` overlay inside the equipment frames.

## Roaming and support

Start with Knowledge Gem and upgrade to Guardian for defense and regeneration or Crimson Shadow for attack speed, cooldown reduction and mana. The finished items add an active skill. Press **Y** on desktop or tap the item above Recovery on a phone. Redemption shields allies, Starspring links to an injured ally, Howl accelerates the team and Radiance reveals hidden enemies. Teammates share one active cooldown. Switch for free within the same branch once every five minutes.

Hover over a ready roaming item or hold its button on a touchscreen to check its range. On touch, release to cast or slide off the button to cancel. **Y** still casts immediately. The browser shows the following previews.

| Skill | What to look for |
| --- | --- |
| Rescue | The portrait numbers show how much shield each teammate receives. A green ring marks a projected save. An orange ring warns that incoming damage could still be lethal. |
| Starburst | A dotted line points to the ally with the lowest HP percentage within eight units. The numbers estimate how much HP and mana each hero can receive. A blue pulse means only mana was restored. |
| Rally | Purple rings mark allies within eight units. The caption shows the peak movement bonus before speed limits and counts everyone in range, including you. |
| Mirror Domain | The circle shows the 12-unit radius. The preview marks only visible, targetable enemies. It shows the slow percentage or **Reveal** if a hero resists control. |

When the item glows, hover or hold to see [why the game recommends a cast](teamplay.md#bot-decisions). The item icon on a teammate’s portrait identifies who could benefit.

**Rescue** shields you and allies within eight units at cast time for four seconds. The shield stays with each recipient after they leave. Hold the button to preview visible attacks due in the next 0.9 seconds. **Blocks** estimates how much the new shield will absorb. **Prevents KO** means the forecast changes from lethal to survivable. **Still lethal** means the shield alone falls short. With a backup life or Dark Curtain ready, the preview only estimates absorption. Movement, new attacks and other interventions can change the result. Inspect the active effect to see how much damage it has absorbed, or open **Pause → Stats** to compare remaining and original strength.

**Rally** lasts five seconds. In the browser, the bonus reaches +100% to +200% after two seconds, based on the caster’s level when they activate Howl. Allies who join later pick up the current bonus and share the original deadline. Leaving the circle keeps the acceleration going. Dealing or taking hero damage after joining sets your own bonus to +20% for the remaining time, even if a shield absorbs the hit. Inspect the effect or open **Pause → Stats** to check your bonus.

**Mirror Domain** follows you for two seconds. The circle shows the 12-unit range and its bright arc counts down the remaining time. Each of four half-second sweeps can hit each enemy hero once for 3% of their current HP as magic damage. Entering halfway through a sweep counts, even in the final half second. A complete miss refunds 75% of the cooldown.

The first hit reveals the target through brush and stealth until the field ends. The gold bar above the target counts down that reveal. Leaving the circle or cleansing the slow does not hide you again. Cleansing also prevents a repeat slow from the same sweep. The next sweep can still hit you. Flash and Rescue previews account for upcoming contacts from visible casters.

Starburst restores HP and mana every half second for five seconds. Hero combat cuts each participant’s own recovery by 80% for one second. The line and the partner’s portrait ring turn gold at ten units. Move closer before the distance exceeds twelve units or the link will break. With **Lead moving targets** on, the estimate follows both heroes at their observed pace and stops at the first projected break. The estimate allows for ordinary regeneration between pulses and assumes current stats and aura coverage. A turn, new damage or a change of gear can change the total. Inspect the effect for both estimates. **Pause → Stats** shows the partner, distance, last pulse and your expected remaining recovery. The item holds two charges and regains one every 50 seconds. Stats shows the next charge timer. New battlefield replays include the link and the final pulse.

**Guardian and Crimson Shadow** share half their aura bonuses within eight units. The game checks who qualifies every half second. Step out just after a check and you keep the bonus until the next one. The effect ends when the holder dies or sells the item. If a different holder takes priority, the game checks their range immediately.

Hover over the aura icon above the battlefield or hold it on a touchscreen. The dashed circle shows the holder’s range. Smaller rings mark allies who currently receive the bonus. The holder can also see how many allies benefit. **Pause → Stats** shows the applied defenses or attack speed, cooldown reduction and regeneration.

Entering a teammate’s Guardian or Crimson Shadow aura plays the [Season 16 aura effect](https://wiki.bittopup.com/hok/news/724d0e35a5e53a4c7eab8a4ace13fde43bde). The browser checks entry every 0.2 seconds, so the animation and the stat change can start at different times. The badge follows the stats. The 30-second animation limit applies separately to each recipient across both item types. Re-entering can restore bonuses even while the animation is on cooldown.

`tools/roam_aura.py` reads the GuWuZhiDun particle and the JiYing mesh, material and 60 Hz entrance clip in APK 12.1.1.10. Both quality tiers share the same assets. Detached textures are visual matches and shader blending is approximate. Reduced motion holds the texture in place. Live matches hide the burst with its recipient. New field replays restore each entry time in the existing all-vision view.

A sale or a spent Sanctuary conversion can make you the least wealthy holder. The game applies the sale or conversion first, then transfers the roaming bonuses while keeping both wearers at their resulting health percentages.

An inactive roaming item stays in its inventory slot, dimmed with the APK shop warning icon. Inspect it to see which ally has priority. The live scoreboard updates the same warning as ownership shifts. Saved reports keep the purchase value but exclude inactive bonuses. Older reports cannot identify those items and retain their original stat calculation.

Open **Pause → Stats** with active roaming gear to see your current share of minion and monster rewards, the next Guerrilla XP payment and who would receive the gold at current wealth. [Knowledge Gem](https://zilliongamer.com/honor-of-kings/c/roaming-items/knowledge-gem-hok) and [Guardian · Radiance](https://vgvd.gg/en/items/guardian-radiance) describe a separate reward that starts at 25% and reaches 50% at 20:00. The browser estimates a linear increase between those points. It rounds each payout after applying the share and any last-hit bonus. The clock and payout checks in `tests/roaming.test.js` cover 20, 30 and 60 simulation steps per second.

The [global equipment guide](https://hub-game.com/hok/en/items) informs the auras, charges, income and cooldowns. Rules are approximations. Every three seconds the active holder receives 5 XP (6 at tier three). The [team’s least wealthy hero](https://www.taptap.cn/moment/587296784879977373), including the holder, gets the same amount in gold. Purchased gear counts toward wealth. If several heroes buy roaming equipment, [only the least wealthy holder’s item applies](https://www.taptap.cn/moment/453302247959298088), including its base stats. The browser keeps the current holder on a tie, gives the holder priority on tied payouts, preserves health percentage during transfers and keeps one clock per team. These tie and transfer rules are estimates. Monster reward range is seven map units, nearby ally range is eight and link break distance is twelve. Unclaimed minions drop [half their base gold](https://hok.mundbox.com/en/items/guardian), rounded down at death. A first-wave Farm Lane caster drops 24 gold and a late cannon drops 45. The [pickup limit](https://crypto-monsters.jp/otom-lingbao/en/guide/roam-core-build/) is 450 gold at tier two and 600 at tier three. The [regional equipment update](https://www.wangyoushe.com/info/Ej6yj) describes one limit per team. Selling, changing branches or passing the active item to a teammate preserves the team's total. The browser keeps unclaimed coins available until pickup or the final team cap. The [Season 16 change](https://playaware.gg/games/honor-of-kings/wiki/article/9-23-season-16-flow-as-one-patch-notes) replaces the former four-minute tower transfer at tier three. It gives no expiration time for the remaining drops, so their lifetime is an estimate. [Tier-three Guerrilla retrieves one coin every ten seconds](https://wiki.bittopup.com/ru/hok/news/724d0e35a5e53a4c7eab8a4ace13fde43bde). The browser starts the countdown at purchase and shows it in the active effects row. It resolves nearby pickups first, then brings the oldest remaining coin into pickup range with the APK coin animation. The active holder must be alive and below the cap. Swaps preserve the timer and missed intervals do not accumulate. The pickup order, placement and timer behavior are estimates. Team objectives use their own reward rules.

On both renderers, unclaimed roaming gold uses the JinBi_Mid coin mesh, texture and both 30 Hz animation clips from the supplied APK. The prefab links the model, material, texture record and clips. The 128 × 128 texture stream was matched visually. The browser chooses the display scale and height and reuses the first 850 ms of the spawn clip for personal minion last hits. Reduced motion holds pickups still and suppresses the last-hit animation. A text label marks the drop while the model loads on Canvas.

**Pause → Stats → Team roaming gold** shows the team's total and the active item's cap. A holder who upgrades after collecting 450 gold can collect another 150. The battlefield mesh requires team vision. Both maps show the [coin marker](https://jingyan.baidu.com/article/d621e8da80f69f6965913f98.html) only for the active holder with room to collect. This map marker can appear in fog and grants no sight. The supplied APK's `Map_SupportCoin` prefab links `Icon_MiniMap_SupportCoin` in `MiniMap_Atlas`. The browser uses its centered 10 × 10 pixel size. New replays track the drops and the eligible hero separately for each team. Switching heroes or seeking restores the corresponding view.

Run `node tools/progression.mjs --roaming` to see median pickup gold, remaining drops and holder wealth every two minutes. Only teams still playing at each checkpoint count. Between fights, a roaming bot can move up to six map units to collect a coin on open ground outside enemy tower range.

The shop includes all 115 IDs in the equipment list used for comparison. Each has a separate icon from the supplied APK. Deepfrost Siege, Tempest, Spikemail, Frostscar’s Embrace, Dawnlight and Dragon’s Rage follow the [global item reference](https://hub-game.com/hok/en/items). The browser models Countersiege with a linear falloff to half damage at ten map units. Frostscar shares Savagery with Master Sword and Staves of Sorcery. The reflection falloff, shared-passive priorities and component recipes are approximations. Shadow Dart follows the [season 16 announcement](https://wiki.bittopup.com/hok/news/4b6f90b5aa713a45d7abc31a40321295613f) for healing and the half-second delay before attacks break stealth.

**Active equipment** uses **N** or the item icon beside the combat controls. You can keep aiming a skill when you use an item that allows casting. Activating Moonguard or losing your hero cancels aim. To switch abilities, open the shop, choose an owned item in the inventory and press **Equip**. The first active item binds automatically. Roaming abilities keep their own control. The [global item reference](https://hub-game.com/hok/en/items) lists the values for Pure Sky, Sunchaser and their Pearl upgrades. Each family keeps its own cooldown across switches, sales and upgrades. Sky Dome returns the hero to the last walkable position if it expires inside a wall.
**Daybreak** lasts five seconds. Sunchaser grants 20% movement speed and Sunpool grants 40%. Ranged heroes also gain 125 attack range. A gold ring shows the new limit until you aim or hold Attack. Luban’s Strafe keeps its fixed reach. Selling or upgrading the item leaves the current cast unchanged.

With **Sunpool**, a smaller gold ring previews the extra hit on a ranged basic attack. For piercing attacks, the preview starts at the first enemy the projectile can hit, which may be closer than the selected target. The target can change as enemies move or leave vision. At contact, the closest visible enemy within four map units of the victim takes 30% of your physical attack before mitigation. Structures cannot trigger or receive this extra hit. The browser uses 1.25 map units for the bonus range. With **Lead moving targets** on, the ring accounts for visible movement during windup and flight for homing shots, Keen Feathers and Strafe. Range scaling, recipes and secondary targeting are approximations.

In Roaming, [Lian Po](https://hub-game.com/hok/en/heroes/lian-po) builds Guardian · Radiance and Frigid Charge. [Liu Shan](https://hub-game.com/hok/en/heroes/liu-shan) builds Crimson Shadow · Radiance and Blood Rage. Their bots upgrade to Winter and Phantom respectively when a Pearl becomes available. [Sun Bin](https://hub-game.com/hok/en/heroes/sun-bin) and [Cai Yan](https://hub-game.com/hok/en/heroes/cai-wenji) build Crimson Shadow · Redemption. The [global equipment list](https://hub-game.com/hok/en/items) supplies stats and cooldowns. Blood Fury converts 30% of the HP held at activation over four seconds, stopping at 1 HP. Phantom uses a [six-unit damage field](assets.md#defensive-equipment-contacts). Impact follows the caster and checks range again after 0.75 seconds. The browser approximates Winter’s slow at 90% and treats stun, freeze, launch, petrification and fear as hard control for Ice Armor.

The strip beneath **Immune** counts down Moonguard or Destiny’s Dark Curtain. Beneath **Physical** it tracks Consort Yu’s Protecting Winds. The strip shows how long the protection lasts. The scoreboard tracks when the item can activate again. If your team misses the start of an enemy’s Moonguard or loses sight of them, only the badge appears when you see them again.

**Moonguard** activates with **N** or the Splendor icon. For 1.5 seconds your hero holds a gold-tinted pose, takes no damage and cannot act. The browser blocks activation during stuns, silence, travel skills and Angela’s beam. The 75-second cooldown carries across sales and upgrades. [Splendor](https://hok-scrim-lab.com/items/63) builds from Vampire Book and Saint’s Codex. [Moon Goddess](https://vgvd.gg/en/items/enigma-moon-goddess) adds Pearl of Origin and 460 gold. Buy the Pearl at 20:00 or use one from a spent Sanctuary. After immunity ends, the upgrade restores 1,000 HP plus magic attack over two seconds and grants 60% movement speed that fades over that time. Where the guides differ, both items use 170 magic attack from the [global equipment reference](https://hub-game.com/hok/en/items).

With **Incoming shot warnings** on, look for **Guard** on the equipped Splendor or Moon Goddess button. Press the button or **N** before the countdown ends. It shows the time until visible attacks would deplete your HP, trigger Destiny or cost you a revival. If a stun or silence would disable the button first, the countdown uses that earlier hit. The estimate looks up to 0.9 seconds ahead and changes as you move.

**Frigid Charge** slows enemies within 4.5 units by 30–60% depending on level. **Amble · Winter** reaches 6 units and slows by 90%. The slow affects enemies in range at activation. The ring follows the wearer for 0.75 seconds. At detonation, Impact freezes enemies inside and deals magic damage, including to anyone who entered after activation. It bypasses Wukong’s Shroud. Consort Yu can resist the freeze with a well-timed Protecting Winds and still take damage. [Practice the timing](setup.md#enemy-cast) with either item.

**Maim** affects how much damage you deal to the enemy who marked you. The effect badge shows separate timers for the damage penalty and the movement slow. Resistance or a cleanse can end the slow early. Hold the badge to see which visible enemies still take 20% less physical and magic damage from you. Each enemy has a separate three-second timer.

**Pure Sky** and **Sky Dome** can activate even while stunned. Dispel reduces physical and magical damage for three seconds by 30% with Pure Sky and 35% with Sky Dome. True damage goes through. Sky Dome also removes current control. When **Clear** appears, the timer shows how much control time you can skip. A later stun can still land.

Look above a hero’s health bar for **−30%** or **−35%**. The strip beneath the number shows time remaining. You can see the strip on an enemy only if your team saw the activation and kept the hero in sight. A control or immunity badge takes priority. Your own effect icon keeps counting down in tenths of a second even if you sell or upgrade the item. Each hero kill during Sky Dome refills the timer to three seconds.

With **Incoming shot warnings** on, **Guard** counts down to the first hit Dispel can reduce. The browser compares the next 0.9 seconds of visible attacks with and without Dispel. It recommends a cast if you would survive an otherwise lethal sequence or save at least 5% of maximum HP. Below 45% HP, the threshold falls to 2% of maximum HP. These thresholds are guidance for the browser game.

**Mortal Punisher** starts healing when a hit leaves you below 30% HP. **Longnight Guardian** starts when hits cost you more than 30% of your maximum HP within three seconds. Each badge shows the remaining HP it can restore and a countdown. Hold the badge to see your current healing rate. **Pause → Stats** shows when the item can trigger again.

The green preview on your HP bar combines active healing effects and leaves room for shields. The estimate accounts for healing penalties as they expire and stops at full HP. Incoming damage warnings count only healing due before the hit. A hit on the same tick as a passive heal lands first.

**Shadow Dart** activates Traceless. You move 30% faster and heal for up to 2.5 seconds as a ranged hero or 1.25 seconds in melee. The healing rate depends on your level and the HP you lost during the three seconds before activation. The HP bar previews the remaining healing. Open **Stats** to see how much Traceless contributes.

The eye above your HP bar says **Hidden** when the other team cannot see you. A tower, the enemy fountain or a reveal skill can make you **Visible** while you keep the speed and healing. The timer counts down the item effect. Attacking or casting a hero skill cuts the remaining time to at most half a second. The effect icon says **Ending** if that shortened the duration. Another attack cannot extend it.

**Spikemail** reflects up to 35% of the HP you lose for three seconds. Only damage that reaches HP counts. At ten units or farther, the return drops to 17.5%. Reflected hits deal true damage and can be absorbed by shields. Two wearers cannot bounce one hit back and forth. The red thorns mark the wearer. If you missed the activation or lost sight of an enemy, the timer stays hidden.

With **Incoming shot warnings** on, **Reflect** estimates what your next ready basic attack will cost in HP. It accounts for travel time, lunges, split hits, shields and overkill. With **Lead moving targets** on, melee swings that keep your hero in place, homing shots, Keen Feathers, Strafe and Devara’s punches, waves and lightning bounces use the last visible steps of the target and nearby enemies. An enemy can walk into or out of an extra hit before your shot lands. A turn can change the estimate. With Lead off, the forecast assumes walkers stay put. Both settings follow visible Nimbus flights and account for a rider landing after an interrupt. When a second enemy reflects damage, the warning names the source of the extra hit, such as **Sunpool** or **Volley**. If an enemy blocks the first Strafe round or icicle, a later hit can still trigger Sunpool and return damage. Walking to interrupt Strafe can change the warning. An attack on a minion can put you at risk. The forecast resolves each enemy’s shields separately and spends your own shields in the order the hits return. A close Volley arrow can return damage before the main shot grants Firstlight.

The forecast includes visible enemies hit by melee swings, enhanced strikes, Devara’s wave and bounces, Strafe, Keen Feathers, Volley, Sunpool, Frostscar and chain lightning. It accounts for shared melee lifesteal and HP gained from leveling up on a hero or lane minion kill before damage returns. The number shows HP lost to reflection alone. It excludes unseen enemies, other area effects, delayed burns and attacks already in flight.

Consort Yu sees a range when she might fire an extra bolt. **KO risk** means one outcome could be lethal. **Self KO**, **Uses Destiny** or **Uses Revive** means automatic attacks will hold. You can still attack directly.

**Blood Rage** and **Ravage · Phantom** trade 30% of the HP you have at activation for a shield that builds over four seconds. Check the Blood Fury icon for the shield you still have and how much HP you may spend before it expires. Selling or upgrading the item leaves the current conversion unchanged.

**Phantom** creates a six-unit ring that follows the wearer for 4.8 seconds. It hits you on first contact and once per second while you stay inside. Stepping out and back in keeps your personal hit timer. Each bright diamond marks a remaining hit for you. With **Incoming shot warnings** enabled, look for a countdown and an escape direction. The ring can still catch a new enemy for 0.8 seconds after the shield expires. Wukong’s Shroud cannot block these equipment hits.

When **Blood Fury** is active, forecasts account for the shield that will have built up by each impact. The last payment comes out of your HP on the tick the shield expires. Time Flux can recover damage you take from attacks, but it cannot refund the HP you spent on Blood Fury.

To practice, play Hou Yi against Angela. Give yourself gold, buy Splendor and raise Angela to level 15. Use **Practice → Enemy cast → Blazing Brilliance**. Stay in the beam until **Guard** appears. Activate Moonguard, then check the blocked pulses in **Damage → Recent hits**.

Ardent Dominion, Golden Blade, Staves of Sorcery and Nebulon Wood use APK icons and [global equipment values](https://hub-game.com/hok/en/items). The browser applies Mana Shield after a surviving hit below 30% HP. It lasts four seconds independently of hero shields. Golden Blade stacks once per successful basic attack, with bonus magic damage starting on the next hit after two stacks. Staves of Sorcery takes priority over Master Sword for their shared Savagery charge. These interaction rules and build recipes are approximations.

## Magic and defense

Nine additional Magic items, Holy Grail recovery and Void Staff penetration follow the [global equipment reference](https://hub-game.com/hok/en/items). Recipes are approximate. Torment triggers separately per target at 0, 1, 2 and 3 seconds. The browser counts direct hits for Purge and excludes secondary equipment damage. The mage build now includes Scepter of Reverberation and Insatiable Tome.

**Scepter of Reverberation** triggers Echo on a damaging skill hit. Each enemy within four map units of the impact point takes magic damage once per burst. The fixed circle stays active for half a second, so walking into it late can still hurt. Once you’ve taken the hit, you can cross the same circle safely. The item has a five-second cooldown.

Ten additional Physical items use the [global equipment reference](https://hub-game.com/hok/en/items) for stats and passive effects. Recipes and map distances are approximate. Multi-hit basic attacks trigger weapon bonuses once per attack. Destiny protects against lethal damage before Sage’s Sanctuary can trigger. Marksman and assassin builds now include the new weapons.

**Sparkforged Dagger** triggers Chain lightning on every third basic attack. The first target takes damage immediately. Each jump locks onto the nearest visible enemy within five map units of the last hit and travels at 30 map units per second. A moving target can draw the next jump closer to another enemy. The chain never hits the same unit twice. Losing the target before impact ends the chain. The browser keeps the four-target limit because the APK action omits the count.

In Practice, equip the dagger and choose Targets → Line. Land three basic attacks and open Recent hits to compare the three impact times. Tower and reflection warnings account for travel between hits.

Nine finished Defense items use the [global equipment reference](https://hub-game.com/hok/en/items) for prices, stats and passive effects. The browser approximates the recipes and uses linear level scaling. Duplicate copies grant their base stats but share passives. Mist Veil only absorbs magical damage, so Execute ignores it. The stronger of Imperil and the Tempest Dragon's healing penalty applies. Open Pause → Stats for shield strength, Fearless stacks and defensive cooldowns.

**Dawnlight** grants Firstlight when your basic attack or skill damages an enemy hero. You and the teammate with the lowest HP percentage within six map units gain a three-second shield. If nobody is in range, your shield absorbs 50% more damage. A stronger Firstlight already on a recipient keeps its remaining amount and expiry time. The opening flash and gold shield follow each recipient separately and disappear when that shield breaks.

**Blazing Cape** burns enemies within 3.75 map units of its wearer once a second. The pale arc counts down to each pulse. Move or Flash past the outer circle before the pulse to avoid both damage and Imperil. A shield can absorb the damage while Imperil still cuts healing by 35% for 2.5 seconds. Invincibility and Teleport protection block both effects. The aura follows the wearer, so a new movement command can change the predicted hit. Pause → Stats shows the time until your next pulse.

**Frostscar’s Embrace** lights both hands for up to two seconds after you cast a skill. The Savagery badge shows how long the charged attack remains available, up to five seconds. The next qualifying basic hit bursts once, damaging and slowing enemies within three map units of the target. The red circle left by an enemy strike fades after three seconds. Crossing it after impact is safe. Teleport protection and Practice invincibility block both damage and the slow.

**Glacial Buckler** fires ice at the attacker’s position when one hit takes at least 10% of the wearer’s current HP. Other units cannot intercept it. Move or Flash outside the marked circle before impact to dodge Frost Shock. Stay clear for half a second after impact. Anyone who enters within three map units of the center during that time can still take damage and a slow once per burst.

The first purchase of either item loads the effects for the selected quality. `tools/frost_items.py` reads the eight mobile prefabs from 12.1.1.10, including the smaller Eco variants, the particle curves, the mirrored ring mesh and Frostscar’s 30 Hz animation. The exporter checks material and texture references and records visual matches for the separate pixel files. Particle trajectories, brightness and world scale are approximations. The charge uses a weapon attachment when a model lacks both hand bones.

**Sage’s Sanctuary** costs 2,280 gold and grants 900 HP, 150 physical and magical defense, and 5% cooldown reduction. The browser follows the [global item database](https://hub-game.com/hok/en/items) for those values and interpolates the 2,000–3,000 revival HP by level. It uses [the standalone purchase and two-use limit](https://zilliongamer.com/honor-of-kings/c/defense-items/sages-sanctuary-hok). A fatal hit starts a two-second revival at the same location, with a nearby walkable point used for blocked terrain. The attacker gets no kill, bounty or Execute refund. Selling and rebuying shares the same 150-second cooldown and two uses across the match. The second revival converts one Sanctuary into Pearl of Origin, keeping its defense stats. WebGL and Canvas use three meshes and the 114-frame FuHuoJia animation from APK 12.1.1.10. The first 60 frames play during revival and the light ray appears when the hero returns. The browser adapts the particle sizes and uses existing APK flame and glow textures. Ordinary respawns use the fountain arrival effect.

All item icons come from APK textures. The [item ID and stat reference](https://github.com/chenzhanyi/hok-quickref/blob/main/items.md) and [global physical item guide](https://zilliongamer.com/honor-of-kings/c/physical-items/novice-physical-items-hok/) inform the shop. Prices, recipes, critical hits, defense formulas and ability scaling are provisional. Only listed stat effects are implemented. Advanced item passives are incomplete.

## Execute timing

When Execute is available, a marker on visible enemy health bars shows how much HP you can finish through current shields. The button glows for a certain kill in range unless a Spikemail warning takes priority. Tap it or press **G**. A kill reduces the cooldown to six seconds. The marker uses the APK health atlas and the browser match’s damage rules.

Hold **Execute** to check each visible target in range. The highlighted part of the bar shows how much HP and shield the hit would remove. A red **KO** means the hit would earn the shorter cooldown. The button details show the cooldown with Calm Boots applied. A surviving enemy shows their predicted HP, rounded up.

**KO possible** means Wuyan’s petrification could trigger Ice Armor before the hit and save the target. A range shows the two possible HP outcomes. Execute and Smite leave Gao Changgong’s dagger mark available for a basic attack, Split or Strike. These follow-up hits can trigger Ice Armor before damage. The bar only highlights damage to health and shields already visible.

With **Incoming shot warnings** on, hold Execute or Smite Aura to see the damage Spikemail could return, even from a defeated enemy. Execute adds up returns from visible targets and spends your shields once. A red **!** warns that the return could defeat you or use Destiny or Revive. You can still cast. Bots hold a cast that would certainly defeat them or spend a protection.

**Shielded** means a shield absorbs the whole hit. **Destiny** leaves the hero at 1 HP. **Revive** triggers Sage’s Sanctuary. **Guarded** marks a protected practice target. These labels use the current combat state. Losing sight removes the preview, but Execute can still hit concealed enemies.

## Jungle equipment and Smite

Jungle entrances use the PVP_16 spawn groups in the supplied APK. Spiketail Beast starts at 26 seconds, Mountain Bear at 27 and the boars at 28.132. The cub and piglet follow their parent’s clock. The browser fits the first animation to a shared 30-second combat start, then uses each group’s two-, three- or four-second display window for later entrances. This is an approximation of how the client handles the delay. Both renderers check team vision at the spawn point before showing an entrance.

The [S37 update notes](https://www.taptap.cn/moment/587296784879977373) describe nearby minions switching to a hero who basic-attacks an opposing hero. In the browser, starting that attack draws enemy minions within eight map units for 2.5 seconds. Further basic attacks refresh the timer. Minions finish committed swings and drop pursuit if the attacker dies, leaves range or breaks vision. The range, timing and treatment of swings are estimates. Skill damage alone does not trigger retaliation.

A yellow mark beside a minion’s health bar shows it is pursuing or attacking you. A red horned mark identifies monsters targeting you. During a swing the mark follows the committed victim, even if another hero draws the monster’s attention. The browser uses `Battle_MinionHatred` and `Battle_MonsterIcon` from the APK’s Battle_Atlas. Placement and timing are browser choices.

When a camp is chasing you, an amber boundary and **Near reset** appear within one map unit of losing aggression. The fan shows the monster’s pursuit area from PVP_16. Each camp has its own origin, angle, direction and reach. A circle appears if you approach the browser’s separate 12-unit limit from the spawn point. The nearest boundary takes priority across all monsters chasing you. **Resetting** means the monster is returning home and cannot take damage. The warning distance and reset timing are browser adaptations.

Smite Aura uses the same [hero hit preview](#execute-timing) as Execute for its selected hero. Both spells ignore magic-only shields.

If you lock a visible boss, golem, Fire Falcon or Teleportation Sprite within Smite range, tapping Smite prioritizes that monster over closer targets. The preview follows the same choice. If the locked monster is outside Smite range or protected when you start, the usual tap priority applies.

The ready Smite button shows damage against the visible target a tap would hit. Drag or hold G and aim to preview a different target. Release to hit the last unit marked by the ring. Sliding back to the center restores tap targeting. Smite skips minions protected by Teleport.

A sword on the health bar marks the monster a tap will hit. Red means the monster would survive. Gold means Smite can finish it. Other monsters keep their ordinary threshold ticks. The button’s accessible description names the current target and keeps its lock status alongside the countdown. Hold Smite to see the sword with hints off or to check a lane minion.

The sword artwork comes from `Battle_punishLine_line` and `Battle_punishLine_line2` in the APK’s Battle_Atlas. The browser assigns the colors and positions the blade at the damage threshold.

If your locked or drag-aimed target dies, disappears from sight, becomes protected or leaves range during a hold, the button shows a dash and **Target unavailable**. Releasing saves the cooldown, even if the target returns before you lift. Aim again to choose another target.

Without a lock, a quick tap uses live priority. Hold the button still and the ring follows the current tap target. Release to hit the last unit the ring showed. If that unit becomes unavailable before the next frame, you keep the cooldown.

Hold Smite over a visible monster to see how much more HP it needs to lose. If a hero covers the marked monster’s bar, the bar and sword can rise together. Tap the bar where you see it. The highlighted bar segment shows the damage a release would do now. **Smite now** means the current hit can finish it. **Monster Health → Hide** hides the numeric gap.

With **Last-hit, tower, camp and sharing hints** on, a finish or countdown can appear before you press Smite. It follows the one visible major monster a tap would hit. Hold Smite for the full preview even with hints off.

**Hunter → Smite**, **Crimson → Smite** and **Shot → Smite** count down to the first hit expected to bring the target within finishing range. **KO** means the indicated damage could finish the monster without Smite. **Bond ends** marks a lethal opening when Primal Bond expires. Hits on the same tick resolve together before you can cast.

**Furious Advance → Smite** counts down to Wukong’s first contact. Another unit can intercept him. Below 15% HP, his dash can finish a regular monster on its own. Bosses are exempt.

**Whirl → Smite** follows Arthur’s shields as he moves. **Seal → Smite** checks the 3.5-unit circle from the first hit of **Might of Excalibur**. The countdown can start while Arthur is still in the air. If he loses sight of the target, the circle stays at the last tracked position. A monster can enter either circle while chasing a hero. Each hit starts a separate 0.9-second wait for that monster in that circle. The seal can burn it up to five times.

**Golden Cudgel → Smite** appears once Wukong releases the slam. A monster chasing a hero into the ring can still take the hit on the last pulse. Each monster takes damage only once.

**Echo bolt → Smite** and **Echo landing → Smite** show which part of Devara’s **Millennium Echo** should bring the monster into range. A bolt can switch targets. Wait for **Smite now** before releasing.

**Thunderblaze → Smite** counts down to the part of Devara’s dash that hits the monster. The tip can reach past her landing point. If **Burst Ram** hits on the same tick, the guide names the hit that puts the monster in range.

**Burst Ram → Smite** appears if Lian Po’s dash should put the monster in finishing range. Wait for **Smite now** before releasing, especially when only the tip will connect.

**Tremor Smash → Smite** counts down to the hit that brings a monster into Smite range. Watch for **Smite now** even if the final blow launches the monster.

Watch **Magma Slam → Smite** when Lian Po pulls a monster toward the center of his charge. A wall can keep it in a weaker damage ring. **Close in for Smite** warns that the pull will leave it out of reach.

Dian Wei’s **Cleave → Smite**, **Outburst → Smite** and **Leap of Fury → Smite** count down to the hit that puts a monster in range. **Fury → Smite** means the extra true damage after Outburst makes the difference. A monster can enter either area just after it lands.

Lu Bu’s **Thrust → Smite** follows his position while the swing keeps its original direction. **Halberd sweep → Smite** counts down to the swing after his landing. Wait for **Smite now** before releasing.

Wuyan’s **Shock and Awe → Smite** checks where the monster will be when the hammer lands. **Hurricane → Smite** counts the turns needed to reach finishing range. **Hurricane edge → Smite** includes the extra damage at the rim. The browser estimates that the bonus starts at 3 map units, within a reach of 3.5.

Liu Shan’s **Robo Smash → Smite** and **Slam → Smite** count down to the hit that should put the monster in finishing range. **Mech spin → Smite** may point to a later pulse. If the monster still has too much HP after the first pulse, hold until **Smite now** appears.

**Blade Tempest → Smite** counts down to the slash that puts the monster in range. Each slash hits once per monster. A nearby soldier can take the first hit and fall, leaving the monster isolated for a stronger second hit. If the dash stops early, check the updated countdown before you release Smite.

**Armor blast → Smite** marks the moment Kaizer’s transformation should bring a monster into range. **Armor burn → Smite** points to a later pulse. The guide checks the distance between Kaizer and the monster at each hit, including both steps of Blade Tempest. Wait for **Smite now** before releasing.

**Wildfire → Smite** follows Ying’s released wave to the monster. A stun after launch won’t stop it. A closer target can take the next critical hit first, so the estimate accounts for who the wave reaches along the way.

After Ying turns back, **Spin → Smite** or **Sweep → Smite** means the opening strike should bring the monster into finishing range. **Spear burn → Smite** counts down to a later hit from the fire. If the monster walks out, the countdown can disappear.

**Starburn → Smite** marks Ying’s outward pass. **Starburn stab** and **Starburn return** identify later hits that could bring the monster into range. A monster chasing Ying can miss a stab, so check the countdown again if it moves or Ying turns back early.

**Cloudchaser → Smite** counts down to the first contact with Ying’s dash. A monster beside the trail can still be caught by the wider closing slash. Charge time affects both reach and damage.

**Moonslash → Smite** counts down to the cut that should bring a stationary monster into finishing range. If Ying’s first cut launches the monster, the second can still land before it moves. River bosses resist the launch.

**Swing → Smite** means a melee attack already underway should put the monster within finishing range. **Swing KO** means the attack itself could finish it. The guide also checks for swings aimed at a nearby enemy that can hit the monster, including Kaizer’s empowered attack on landing and Devara’s enhanced punch. Watch for changes if the attacker is interrupted, loses the main target or the monster moves.

**Stay in Smite range** warns that continuing in your current direction would take you too far from a stationary target before the opening. Stop or turn back to check the countdown again.

A cyan strip below the monster’s bar shows how much HP allied hits should remove by the opening. The shaded area inside the bar still shows the damage from releasing Smite now. For example, **Grenade → Smite · 0.5s** means the grenade should bring the monster into range in half a second. A coral **Grenade KO** warns that the grenade itself could finish it.

The guide looks up to two seconds ahead. When Smite is already lethal, it checks the next half second for a KO. For stationary monsters, it counts visible allied shots, Afterglow, Blowfish Grenade, marked Air Support shells, Arrows of Gold, Frigid Prison and Winter Is Here. Each monster has its own repeat timer. A prison can raise Wang Zhaojun’s Smite damage if it freezes the target. River bosses resist the freeze.

**Feathers**, **Strafe**, **Oak Bolt** and **Sling** appear once the projectile is in flight. The last quarter second shows hundredths so you can tell consecutive ticks apart. Each Strafe round counts separately, even if Luban stops firing. Keen Feathers and Strafe can refresh Crimson. Oak Bolt loses power for each target it pierces.

**Split → Smite** counts Gao’s opening cut once while the monster stays in the circle. **Shadow → Smite** appears only after the shadow picks that monster. A hero can draw the shadow away, and several monsters in the circle can split the odds. Once locked, the shadow follows its target even if it moves.

**Strike → Smite** tracks Gao’s dash and the short damage window at his landing. The countdown covers stationary monsters and counts each one once. A stun during the dash cancels the prediction. A stun after landing leaves the remaining hits active for monsters the dash missed.

**Sling → Smite** means the dagger should put the monster within Smite range on impact. A hero can intercept it even through immunity. A hidden hero can change the result. **Sling burst → Smite** refers to the detonation three seconds after the mark lands. The guide estimates the burst using the monster’s missing HP at that moment, including earlier Hunter damage. The mark follows a moving monster until it detonates or the camp resets.

**Wish → Smite** follows Devara’s released wave, including its wider edges during Legacy. The wave keeps traveling if the locked bolt loses its target. **Shot** counts the primary hit, including an ordinary Legacy strike during its windup. **Echo** counts a lightning bounce. A closer unit can redirect the next jump. Bots keep Smite available when a finish depends on a bounce.

**Fireballs → Smite** counts Angela’s five lanes after release. A hero can block individual lanes. The guide includes reduced damage from repeat hits and any Burning stacks still active at impact. **Cinders → Smite** tracks the orb to its first collision, then follows the drifting field as it pulses every half second. A monster can walk out of the field while its partner stays inside.

**Volley → Smite** and **Burst → Smite** count visible arrows Garuda has already fired. Each arrow stops on the first target it hits. If an arrow defeats a hero in front of the monster, later arrows can get through, even within the same Burst wave. The guide follows the monster as it moves. **Volley KO** or **Burst KO** warns that the arrows could finish the camp before you release Smite.

**Beam → Smite** counts the remaining pulses of Angela’s Blazing Brilliance along the current beam. Burning stacks from Fireballs and Cinders increase later hits. The countdown updates as Angela turns or the monster moves. It clears when the channel stops or the camp resets. A bot keeps Smite available because Angela can turn away.

**Judgment → Smite** tracks Devara’s released orb. A nearby soldier or monster can trigger the early blast at 0.3 seconds. The late blast lands at 0.5 seconds. If knockback would push the monster beyond Smite range, **Close in for Smite** replaces the damage preview. A monster that would start returning home gets no countdown.

**Earworm → Smite** follows Cai Yan’s note after release. **Earworm bounce** means the note reaches the monster through another unit. **Earworm repeat** counts a second visit at one quarter of the original damage and stun duration. The guide drops a locked bounce if its target dies or leaves sight.

**Time Bomb → Smite** and **Time Lapse → Smite** follow Sun Bin’s shots after release. **Bomb burst** tracks the carrier for the three-second fuse. If a visible allied attack kills a soldier carrying the bomb, the blast can open a Smite window early. A new bomb on the same target replaces the old fuse. **Lapse burst** checks which monsters are still inside the field when it collapses after five seconds.

**Fan → Smite** tracks Xiao Qiao’s outward pass. **Fan return → Smite** follows the fan back to her, including her speed boost after a hit. Walking sideways can change which monsters it crosses. Each successful hit reduces damage on the next target, down to half power. **Breeze** checks for monsters entering the whirlwind during its brief active window. **Meteor** appears only after the storm picks the monster for that fall.

**Soul Impact** follows the wave through a moving pack. **Strike a Pose** can stop a chasing monster. **Heartbreaker** counts each heart once it launches and picks its target. If several hearts hit the same monster, the first successful hit deals full damage and later hits from that cast deal half before defenses. Each hit can lower magic defense for the next one through Captivate.

A camp that loses its last attacker and resets clears Captivate, crowd control and slows. Those effects keep their usual timers if the camp switches attackers.

Movement can change the forecast. When a shot hits one member of a pack, the guide follows its partner’s first steps toward that same shot. A turn around a bank can delay a hit or take the monster out of range. If a monster starts chasing a distant attacker, the guide drops later ground hits and keeps tracking attached Hunter and Crimson damage. It leaves out enemy attacks, draws that can still be interrupted, future Air Support selections and shots with uncertain equipment effects. You decide when to cast.

A bot can save Smite if its own released spell, feather or Strafe round will finish an uncontested camp within half a second. For Oak Bolt, the bot checks whether the weakest possible hit will finish the monster. It still tries to secure a contested camp or river objective.

Primal Bond and frozen-target bonus damage affect the number. A gold outline means the current target is within lethal range. The HUD uses the APK’s monster escape badge and separate health strips for camps, golems and river bosses.

In 5v5, if you chose another common skill, look for **Ally Smite** above a visible river boss, golem, Fire Falcon or Teleportation Sprite. A cyan tick marks the most damage one nearby ally can deal with Smite right now. It turns gold at lethal HP. Losing range, a stun or a cooldown removes that ally’s marker. **Monster Health → Hide** keeps the tick and hides its number. Your own Smite uses the usual white and gold markers.

**Scoreboard → Objectives** names the available caster and shows their damage. If nobody can cast in range, it shows why, such as a cooldown or distance. The check uses allied spells only and leaves the card blank for creatures outside team vision.

Smite deals damage immediately. The sword and impact use the [APK’s Chengjie effects](assets.md#smite). Eco keeps the blade and flare. Reduced motion skips the drop and moving sparks.

Pick Smite to unlock seven [jungle items](https://hub-game.com/hok/en/items) with icons from APK 12.1.1.10. Buy Hunting Knife and upgrade toward Rapacious Bite for attack, Runeblade for magic or Giant’s Grip for health. The shop credits components and allows one jungle item at a time. For a camp defeated by an ally within seven map units of the item holder, the browser also applies [jungle equipment bonuses](https://hok.mundbox.com/en/items/relentless-blade) to the holder’s own share. Hunting Knife gives 20% extra XP. The two higher tiers give 30% extra XP and 20% extra gold. Only the finisher gets the last-hit bonus before equipment scaling. Applying the modifiers to [nearby allied kills](https://en.thegioigameviet.com/2024/10/honor-of-kings-all-jungle-equipment.html) is an estimate for 12.1.1.10. Nearby monster defeats grant Reward stacks on the second and third tiers. Selling the item clears stacks. Hunter deals damage every half second for two seconds. Its scaling and the 4:00 and 10:00 minion rules follow the [jungle equipment guide](https://crypto-monsters.jp/otom-lingbao/en/guide/jungle-core-build/). Team-wide objective payouts remain separate. Advanced recipes use available components and are approximate.

[Smite scales with level](https://crypto-monsters.jp/otom-lingbao/en/guide/arcana-building/) from 1,500 to 2,200. When ready, the button shows its damage and a white tick marks the threshold on large monster health bars. A white health fill and gold tick indicate an in-range monster at or below the threshold. Hold G and point or drag the skill to choose among monsters. A tap favors the closest monster over minions. [Hunting Knife upgrades Smite to Smite Aura](https://liquipedia.net/honorofkings/Common_Skills). Aim at a visible hero or drag onto their portrait to steal movement speed. On desktop, hover over an enemy portrait and press G. An explicit portrait cast fails if the hero leaves range or vision. A tap prefers a monster, then a visible hero, then a minion. Selling the gear restores ordinary Smite and keeps the current cooldown.

The browser uses [1,600–3,000 monster damage](https://www.taptap.cn/moment/128967790387266875), [200–410 hero damage](https://www.sohu.com/a/313831969_120099907) and [30% movement speed for two seconds](https://bbs.4399.cn/thread-view-tid-41994403). These figures come from different Chinese patches. Their match to the supplied global version is unverified. The HUD reuses the APK Smite icon and blade effect. The speed boost uses the APK Sprint trails while moving and a steady glow with reduced motion. Each affected player sees the duration and speed change. While aiming at a hero, a marker on that hero’s health bar shows the damage threshold after shields. The comparison screen, scoreboard signals and live and saved reports use the spell granted by the equipped gear. Run `node tests/hunting.cjs` to check the purchase, shield threshold, portrait targeting, speed effect and report.
