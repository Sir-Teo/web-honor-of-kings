# Battle and progression

[Play](../README.md) · [Guides](README.md) · [Tests](checks.md#battle)

[Health warnings](#match-settings-and-health-warnings) · [Recall](#spawn-and-recall) · [Arcana](#arcana-and-attributes) · [Lane rewards](#lane-rewards) · [Income](#skill-order-and-income) · [Movement](#clock-and-movement)

## Match settings and health warnings

When you lose HP to a visible enemy hero, boss, tower or crystal, an arrow beside your hero points toward the attacker’s position at impact. Orange means physical damage, violet means magical damage and white means true damage. Hits from the same direction share an arrow, with the strongest hit setting the color. Arrows fade within 0.75 seconds. With reduced motion, each arrow stays steady and then disappears. Turn off **Damage direction** in **Settings → Battle** to hide the arrows during play.

When your hero drops below 20% HP, a red warning pulses at the screen edges. Below 10% it pulses faster. Healing fades the warning out. The borders clear immediately on defeat or when Sage’s Sanctuary triggers. Turn off **Low HP warning** in Battle settings to hide it. With reduced motion enabled, the edges stay steady.

The [Honor of Kings guide on the Epic Games Store](https://store.epicgames.com/news/honor-of-kings-guide-tips-beginning-mobile-moba-players?lang=en-US) describes screen dimming at low HP. `tools/health_warning.py` reads the four layers of `Flashing_RedHud` on the 1136 × 640 battle form in 12.1.1.10. The detached 128 × 64 texture stream is a visual match. Four 60 Hz opacity clips and the entrance blend come from `Battle_Flashing_Rid`. The browser uses the minimap’s existing 20% threshold, estimates the second threshold at 10%, and blends between loops over six frames. The triggers are unverified for this APK.

Choose **Easy**, **Standard** or **Hard** above Start Battle. These browser AI levels change how quickly opponents react to visible ground attacks and incoming projectiles. Easy opponents also aim directly at moving targets. Allies always use Standard. The lobby remembers your choice locally. Play again and Reuse teams keep the previous match’s level without changing your lobby preference.

From the lobby, use Start Battle for the 5v5 draft or Heroes to inspect stats and abilities. Equipment highlights one preferred purchase in the shop. Settings stores sound effects, graphics quality, target priority, damage numbers and automatic skill upgrades locally when browser storage is available.

Open **Settings** in the lobby or pause a match and choose **Settings**. Jump between sections with a tap, click or the arrow keys when a section button has focus. **Attack** lets you select the basic or advanced diagram to hide or show the last-hit and tower buttons. **Audio** has separate menu, effect and voice levels. All three default to 100% of the original browser mix. Save commits lobby edits and Cancel discards them. Fullscreen and paused-match settings take effect immediately.

Under **Settings → Battle**, [Camera elevation and Hero names](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) work on desktop and touch. **Standard** keeps the full view. **Close-up** enlarges the battlefield by 20%, using the ratio between the scene’s default and minimum zoom settings (18 and 15). Wheel zoom lasts until you switch to touch, change the preset or start another match. Aim, minimap bounds and screen targeting use the same scale.

Set names to **Enemies** or **Everyone** to see visible heroes’ names above their health bars. Names default to **Off**. Target HP, control effects, level-up notices and brush status take priority.

Look at the outer edge of a visible hero’s level badge before committing to a finishing blow. Blue means Destiny can prevent lethal damage, gold means Sage’s Sanctuary can revive the hero and pink means Ardent Dominion can grant a shield after a surviving hit below 30% HP. The inner gold arc still measures your XP. The browser shows one ready protection at a time, prioritizing them in that order. The artwork comes from the APK’s three `Battle_SoulFore` equipment frames. The priority and placement are browser estimates. [Regional S41 notes](https://www.gaoshouyou.com/zhuanqu/903578.html) mention the Sanctuary health bar indicator.

White on a hero’s health bar shows general shields. A hit at the exact moment a timed hero shield expires gets through that shield. Other layers keep their own deadlines. Violet shows Succubus Cloak’s magic-only shield, which physical and true damage bypass. The translucent green segment after the shields previews allied healing from Recovery, Healing Dew, Traceless, Sun Bin’s Time Flux, [Starburst](equipment.md#roaming-and-support) and [Cai Yan’s passive and active songs](heroes.md#cai-yan). If the shields fill the bar, see **Pause → Stats** for the full estimate by source. On desktop, press **F2**. The desktop meter and battlefield use the same scale and APK atlas strips. Check the [teammate portraits](teamplay.md#signals-and-chat) when several health bars overlap.

A thin bar below a visible hero’s resources shows Cloudchaser charging, Luban No.7’s barrage channel or the time left on Healing Hymn, Xiao Qiao’s storm, Garuda’s volley, Devara’s rise and Legacy, Protective Shroud and Leap of Fury’s damage bonus. Cloudchaser lights up at full strength. The other bars drain. A skill that ends early clears its bar. Garuda’s starts when the arrows launch, 850 ms into the cast. Luban’s 1,600 ms channel scales with attack speed. Devara’s 8,100 ms timer is clipped to the eight seconds his transformation lasts.

**Healing Hymn** starts with a heal. Five marks on Cai Yan’s bar show the remaining half-second pulses. The next one is gold and spent marks turn gray. After the sixth heal, the bar drains for another half second while her movement bonus remains active.

Run `.work/env/bin/python tools/charge_timers.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to compare the bar atlas pixels, sprite rectangles, eight `Blood_Bar_Hero/ChargeTimer` layers, nine AGE events and both Cloudchaser trail curves with this build. The mapping from event modes to fills, the position below the resource bar and the moving charge marker are browser interpretations. The extra row participates in collision avoidance and keeps the original tap targets.

Hero bars follow the animated head and torso in WebGL and Canvas, including during a vault or transformation. Minions, Vanguards, towers and crystals use their own [APK frames and proportions](assets.md#health-bars). Tower timers and camp reset warnings move with the bar they describe. With a mouse, right-click the displayed bar to attack the enemy.

The browser gives the watched hero and controls priority. On touchscreens, extra frames between match updates keep a stationary hero’s bar in place unless it needs to clear an obstacle. During a crowded fight, a bar that needs to move tries to leave nearby heroes in their previous rows. Other hero bars can narrow by up to 25% and names may disappear. Some models can still be partly covered. If space runs out, a unit bar may disappear until it fits again. See [browser tests](testing.md) for crowded fights, targeting and spectator view.

In landscape on a phone, battle messages leave space for all five enemy portraits, even when only one enemy is visible. A teammate’s report appears below the message. On narrow screens the reward banner drops its portraits first, keeping the reward name and gold amount visible. You can still tap the tower warning to call for help.

[Quick Buy and auto-buy](equipment.md#automatic-purchases) follow your active equipment plan. Pick a [loadout](setup.md#loadouts) before the match to set the initial build, Arcana, common skill and skill order.

## Effect details

Inspect active effects at the top of the battlefield without pausing. Hold an icon and slide across the row, or hover with the mouse. Press **F3** to browse with **←** and **→**, then **Esc** to close. The panel shows the source, effect and time or stacks when applicable. If an effect ends while you’re reading, its icon stays in place until you close the panel. Lift to see the updated row.

On mobile, a press between neighboring icons opens the closer effect. You can still pan the camera from unused space along the row. The icons and page button stay in place as the browser toolbar moves. On wider screens with room for two captions, new icons can take the space used by the first caption. Its timer stays visible. Icons keep their positions while their slots still fit on the current page. If the row shrinks, the last icon can fill an empty slot.

Tap the page number to see more effects on a crowded screen. A new pursuit opens the first page in priority order. The pursuit message normally takes two slots on the first page. If only two slots fit, the skill icon appears beside the page button. Hold the icon to read the pursuit instruction.

To keep reading across pages, slide from an icon onto the page number and hold for 350 ms. Leaving early resets the hold. The first effect on the next page opens. Slide back to an icon before turning another page. For equipment like Sky Dome, the panel describes the effect in use. Open the shop for item stats and other abilities.

Inspect **Storm** to see the lightning radius, the remaining shield and the time until the next bolt. The small ring at your feet fills over three seconds after a strike. A full ring means the bolt is ready. It fires when a visible enemy enters the radius. In new replays the ring follows the selected hero.

Inspect **Firstlight**, **Ice Armor** or **Mana Shield** to check how much damage the shield can still absorb and how long it lasts. If Mana Shield breaks early, its icon shows the remaining movement boost.

**Imperil** shows which item last applied it and how much healing you receive. Blazing Cape, Venomous Staff and Mortal Punisher refresh the same timer. Hitting the Tempest Dragon applies **Wounded** for one second. Healing falls to 10% of its normal value before healing bonuses. Wounded takes priority over Imperil while both are active. When Wounded ends, any remaining Imperil still applies. New replays also preserve the missing-health bonus from Eye of the Phoenix so Sun Bin’s Time Flux preview accounts for it when you rewind. Older recordings lack that bonus data.

The [Chinese UI notes](https://bbs.hupu.com/641983381.html) and [S45 update](https://bbs.hupu.com/642547059.html) informed the touch interaction and expiry behavior. These can differ from the international client. The 12.1.1.10 battle prefab supplies eleven slots, both frames, the icon background and the tooltip border. The build reuses skill, item and objective art, including existing APK substitutes. Both Golems use the same minimap image with different browser tints. Paging, compact layouts and desktop controls are browser adaptations.

## Healing Dew

Tap the flower icon to walk over and collect it. Hold the icon for a moment to inspect it without walking. On desktop, hover to inspect and right-click to collect. The preview estimates your HP and MP gain and names the nearby ally who could share the pickup. It uses current stats and estimates where you would first touch the flower on a straight approach. If Tune of Tranquility is playing, the preview considers both grants when estimating who receives each pulse. A detour, a moving teammate or new damage can change the result.

After collection, check the effect icon for the number of remaining pulses, time to the next pulse and expected gain. Damage previews count Recovery, Healing Dew and Shared Dew even when no team healing skill is active. A pulse due on the same tick as an incoming projectile lands first. The estimate accounts for expiring healing reductions, Bloodline tiers and resource limits. The bar combines overlapping pulses and counts only missing HP. Time Flux applies healing reductions and Bloodline at the return tick, after any earlier scheduled heals. Natural recovery, hero passives and the fountain can fill part of the gap before a pulse. The green bar gives those gains no credit and leaves out future damage and uncollected flowers. Estimates assume current equipment, aura coverage and fountain position.

[Healing Dew](https://crypto-monsters.jp/otom-lingbao/en/field/life-flower/) first appears at 1:00 behind each surviving outer tower and regrows 75 seconds after collection. Five pulses start on pickup, one second apart. Each restores 210 HP plus 15 per level and 2.5% of bonus HP. Mana scales linearly from 16 to 72 per pulse in this build. [Enemy heroes and towers can interrupt recovery](https://crypto-monsters.jp/otom-lingbao/en/guide/what-is-hok/). The simulation counts actual health loss after shields, including crystal attacks. Injured bots save Recovery if they can safely reach nearby Dew. Open the score and select **Objectives** (**Tab**, then **3** on desktop) to see the timer for each allied outer tower. The HUD distinguishes personal and shared recovery.

[Season 16 roaming equipment](https://wiki.bittopup.com/hok/news/724d0e35a5e53a4c7eab8a4ace13fde43bde) shares 60% of the collector’s recovery with one teammate. The browser uses the eight-unit roaming aura range, compares health percentages among eligible allies, snapshots the collector’s stats, and applies each recipient’s own healing modifiers. The shared effect continues through hits as in the [earlier test rules](https://news.17173.com/content/02262026/111100717.shtml). These details are estimates. The APK supplies the pickup icon and Play_Heal_Tower sound.

The flower uses the PVP_16 scene’s offsets and rotations relative to each outer tower, the 44-bone PGD_M_MYHD_Fish_01 mesh, a visually matched texture, and the Open and Idle clips. The green countdown uses the BuXueHua mesh and tint with the existing APK healing gradient. The original mask stream is unidentified. Growth scale and timing are estimates.

## Spawn and recall

**Fountains** sit behind the crystals. The browser uses all ten spawn transforms from the supplied APK’s PVP_16 revive areas, including the eight beyond the square minimap. The walkable mesh extends across both platforms. Flash, dashes and projectiles can cross the minimap edge. Map portraits move slightly inward near the corners to keep the health rings visible. Replays store the actual signed positions. The APK’s 6,000 mm radius projects to 5.405 browser units. Its health trigger updates every 250 ms. The browser grants the first pulse on entry. Each [fountain pulse](assets.md#combat-action-timings) restores 5% of maximum HP and mana. Allied soldiers also recover HP here. While you heal, select the fountain icon to see your next gain and how many pulses would fill both bars without other recovery. A shot that arrives on the same tick as a pulse hits first. Moving in and out cannot restart the pulse early. Full-health allies hide their overhead bars while sharing your fountain to keep the player visible.

The [practice-mode measurements](https://crypto-monsters.jp/otom-lingbao/en/field/base/) show 558 movement speed on the platform and 390 after leaving it. The browser applies the APK’s 50% movement bonus inside the allied speed trigger, including opening spawns. Blue’s trigger shares its center with healing. Red’s speed trigger is about 0.026 map units farther toward Mid. The movement curve and loadout affect the displayed result. This model gives 565 for an unmodified 390-speed hero. A walking step that crosses the circle uses the time spent on each side. The platform bonus and Home Guard never stack.

With no purchases, Arcana or combat, the player starts 68.70 map units from the center. In a 30 Hz browser simulation Hou Yi leaves the speed trigger at 0.73 seconds and reaches within 0.1 units of center at 18.23 seconds. Rebuild the spawn points with `.work/env/bin/python tools/fountain.py` and the route index with `node tools/route-index.mjs`.

After an ordinary defeat, **Home Guard** gives 50% extra movement speed that gradually wears off. Your respawn time determines how long the boost lasts. Crossing a time boundary during a run keeps the original duration. The map’s return estimate uses the same rule while you wait to respawn. Recall, practice resets and Sage’s Sanctuary do not grant this boost.

| Respawn time | Home Guard duration |
| --- | ---: |
| Before 10:00 | 5.5 seconds |
| 10:00 to 14:59 | 6.5 seconds |
| 15:00 to 19:59 | 8.5 seconds |
| From 20:00 | 11 seconds |

Approaching the enemy fountain shows its firing radius. Its shots use the [APK’s spring gun attack of 9,999](assets.md#combat-action-timings) and an [estimated 80% armor penetration](https://www.sohu.com/a/278803877_421894). The red ring marks eight units from the gun. Its center differs from the healing platform’s. The browser uses the same range for revealing invaders. Vision and the 0.65-second firing interval are estimates.

At **match entry**, the APK’s Born action pairs `Play_Born` with `chusheng_01`. A ground flash starts at 100 ms and the stretched ray at 120 ms. Standard and High also show five broad spirals at entry and three rising spirals after 200 ms. The browser samples the 53-frame, 30 fps clip from the start of the action. Each group follows its own delay, size, spin, movement and opacity curves. Low uses the two billboard layers from LOD4.

**Fountain revival** pairs `Play_Revive` with `huijidi_dead`. Three blue lights fall 100 ms apart. A ground wave expands after 300 ms and fades at 1.3 seconds. Standard and High also show the initial mist. Reduced motion keeps the fading ray on entry and a gentle ground light on revival. Sanctuary and Recall have separate effects.

The six detached texture streams are visual matches. Billboard orientation, random samples inside the APK ranges and the browser’s light blending are approximations. Positions are repeatable when seeking through a replay. Verify the actions, emitter curves, gravity and textures with `.work/env/bin/python tools/spawn.py --check --apk HonorOfKings-12.1.1.10-EN.apk`.

[Recall and Recovery](https://moegirl.icu/王者荣耀/局内技能) occupy their own slots. Stay still for seven seconds to recall. Wukong can press F again or tap Recall a second time to [ride the Nimbus Cloud](https://playaware.gg/games/honor-of-kings/wiki/article/server-update-announcement-12-03). A third press, damage, movement or combat interrupts flight. Wukong starts moving as he boards and accelerates toward his own spawn point. The cloud switches to its travel animation after 567 ms on ordinary flights. The browser interprets the APK motion fields as a starting speed of five map units per second and an acceleration of three units per second squared. A late second tap compresses the trip to fit the time left on Recall. The cloud uses the Yun mesh from APK prefab `e69917acf423b334`, an APK texture selected by visual comparison and three animation tracks bound to Wukong’s Pt_Cloud bone. Recovery restores HP and mana for five seconds with a separate 60-second cooldown. The 3% per pulse value is provisional. Incoming hits interrupt either action. The APK associates Play_Portal and Stop_Portal with the default return effect in 849ada5db6776e40. Recovery uses Play_Heal_Single.

[Inspect Recovery](controls.md#desktop-combat) to estimate the HP and MP it can restore at your current maximums. The estimate accounts for healing penalties, overlapping healing and resource caps. With **Incoming shot warnings** enabled, a predicted interruption shows how much HP and MP you can gain before impact. If the next pulse would arrive too late, the panel says **No pulse before impact**. Otherwise the full estimate assumes no further hits or stat changes. After use, the panel shows the cooldown and when the next pulse is due.

With **Incoming shot warnings** enabled, an orange **!** on a ready Recall or Recovery button warns of a predicted interruption in the next 0.9 seconds. This includes launched minion shots, visible jungle attacks and river boss strikes already in progress. **Gust in** warns that Fire Falcon can push you out of Recall. The gust deals no damage, so Recovery continues. A shield can absorb the damage and still leave you interrupted. The warning leaves the choice to you. Bots and the beginner guide also wait for the danger to pass before using or recommending the action, even if you hide the marker.

The blue Recall bar fills as the timer counts down in tenths of a second. With **Incoming shot warnings** on, the bar turns orange and **Hit in** shows when an attack is expected to interrupt Recall within 0.9 seconds. On **Nimbus Cloud**, the forecast follows your flight through the landing tick. Watch for homing shots, lightning and Crimson burns already on your hero. A bolt can still follow you home after landing. A projectile reaching you on the last tick can interrupt Recall. In a regular match you return to base before a monster checks its swipe on that same tick. Immunity or a spell block can prevent contact.

If a hit, stun or silence stops Recall, a brief message identifies the reason. Moving or canceling manually ends Recall quietly. If you press Cancel and the channel ends before you lift, releasing the button leaves you free to move.

Hold Heal to see which living allies are within its eight-unit radius. The HUD shows the two-second movement bonus. Heal, Recovery and Healing Dew follow their recipients with the APK’s shared healing spiral and potion cross and ring meshes. Their timing, scale, tint and two APK light masks are browser adaptations. Reduced motion skips the spiral. Heal, Recovery and both Dew effects track interruptions separately.

## Arcana and attributes

Open **Arcana** from Heroes or Hero Selection, or press **A** on desktop. The star marks the recommended preset. Choose a preset or mix [level-five Arcana](https://hub-game.com/hok/en/arcana) using **−** and **+**. **×10** replaces all ten slots of the selected color. Save with ten red, ten blue and ten green slots filled. Each hero keeps one page in this browser. Changes take effect next match. **Pause → Stats** shows the locked page and its bonuses.

[Hou Yi](https://hub-game.com/hok/en/heroes/hou-yi) and [Luban No.7](https://hub-game.com/hok/en/heroes/luban-no-7) start with **Crit Hunt**. Ten Hunt stones give them 407 movement points before boots. [Consort Yu](https://hub-game.com/hok/en/heroes/consort-yu) starts with **Hunt Mix**. Seven Hunt and three Reaver give her 395.9 movement points and 4.8% lifesteal. These defaults follow the first published builds. Select **Speed** for the previous 16% lifesteal setup. Saved pages take precedence.

Quick Buy and bots start these three builds with Boots of Speed for 250 gold. Another 450 completes Boots of Dexterity. Hou Yi builds Doomsday next, Luban builds Sparkforged Dagger and Consort Yu builds Eternity Blade. A custom equipment plan, Smite or a Roaming assignment can change that order.

Mid Lane starts from the first published builds for [Angela](https://hub-game.com/hok/en/heroes/angela), [Xiao Qiao](https://hub-game.com/hok/en/heroes/xiao-qiao), [Daji](https://hub-game.com/hok/en/heroes/daji), [Garuda](https://hub-game.com/hok/en/heroes/karura) and [Wang Zhaojun](https://hub-game.com/hok/en/heroes/wang-zhaojun). Angela, Xiao Qiao and Daji build Arcane Boots and Scepter of Reverberation. Garuda builds Arcane Boots and Venomous Staff. Wang Zhaojun starts with Boots of Deftness, follows with Venomous Staff and finishes with Splendor. Her bot can upgrade it to Enigma · Moon Goddess after 20 minutes. Daji’s **Tribute** gives 75 magic attack and 7% cooldown reduction. Garuda’s **Moon Mage** mixes one Red Moon with nine Nightmare.

Clash Lane uses the first published equipment and Arcana pages for [Arthur](https://hub-game.com/hok/en/heroes/arthur), [Lu Bu](https://hub-game.com/hok/en/heroes/lu-bu), [Wuyan](https://hub-game.com/hok/en/heroes/zhong-wuyan) and [Devara](https://hub-game.com/hok/en/heroes/devara). Arthur starts with **Tank** for 1,187 HP, 23 physical defense, 50 HP per five seconds, 10% attack speed, 5% cooldown reduction and 5% movement. His 385 base movement points become 404.25, then 435.75 with Boots of Speed and 456.75 with Resistance Boots. Lu Bu and Wuyan also build Resistance Boots. Devara starts with Boots of Dexterity, Sparkforged Dagger and Tempest. The browser keeps Flash as the default lane spell. Selecting Popular → Use in slot also equips Execute on Arthur or Purify on Devara. Saved pages take priority. Both [Popular Kaizer setups](https://hub-game.com/hok/en/heroes/kaizer) require Smite. His default lane build follows the [Clash Lane opening](https://www.hokfire.com/guide/kaizer) through Resistance Boots, Meteor, Axe of Torment, Spikemail and Master Sword. The browser finishes with Pure Sky and Demonsbane. This retains his late Sky Dome upgrade and gives him magic defense. The six-item combination is a browser recommendation. The player and bot both start with Boots of Speed at 250 gold and finish Resistance Boots for another 450.

Each hero starts with the first Popular Arcana page. [Wukong](https://hub-game.com/hok/en/heroes/wukong) trades seven Hunt for seven Reaver, giving 396.55 movement points and 11.2% lifesteal. [Ying](https://hub-game.com/hok/en/heroes/yunying) and [Gao Changgong](https://hub-game.com/hok/en/heroes/prince-of-lanling) get 45 attack from Stealth, Mutation and Eagle Eye. [Dian Wei](https://hub-game.com/hok/en/heroes/dian-wei) and [Kaizer](https://hub-game.com/hok/en/heroes/kaizer) start with 16% critical rate. Choose **Critical** or **Physical** for the previous pages.

[Liu Shan](https://hub-game.com/hok/en/heroes/liu-shan) uses Hunt for 412.5 movement points before gear. [Cai Yan](https://hub-game.com/hok/en/heroes/cai-wenji) starts with 75 magic attack from Saint and Tribute. [Sun Bin](https://hub-game.com/hok/en/heroes/sun-bin) shares the Tank page with [Lian Po](https://hub-game.com/hok/en/heroes/lian-po). Bots default to recommended presets. A player without a saved page starts with a recommendation. All 30 types are available at level five immediately. Account leveling, fragments and upgrading are outside the local match. The editor uses a shared hexagonal slot texture from the APK. The individual stone icons are not included.

Open **Matchup → Skills** to compare the same skill slot for both heroes. Set a hero level to see planned ranks, unlock levels, mana costs, cooldowns and primary effects. Use the left and right arrows on a skill button to switch slots. Passive and Common show each hero’s passive and chosen common skill. Slot IV appears when Gao Changgong is in the comparison. In the draft, bots use their default upgrade plan, recommended Arcana and assigned common skill. In **Heroes → Attributes → Skills**, both heroes use their saved setups. These previews exclude temporary effects and enemy defenses.

In **Matchup** or **Heroes → Attributes**, choose **Gear · 0** through **Gear · 6** to preview the first items in each plan. The icons and total list price show what each hero would have at that purchase count. The two plans can cost different amounts of gold. Stats and Skills share the same selection, including level-dependent item effects and the cooldown reduction cap. Draft opponents and allies use their recommended plans for the assigned lane and common skill. The preview assumes zero jungle stacks. Changing the count leaves saved builds and match inventories untouched.

In Hero Selection, press **S** or tap the chart beside the favorite button to open **Matchup**. It starts with the opponent in your assigned lane. Use **Compare with** to pick any of the other nine heroes in the draft or inspect your own base values and Arcana. The comparison uses your saved Arcana and the bots’ selected pages. It shows the common skills chosen for this match and their base cooldowns. Adjust the level to compare growth with the selected gear. This menu is a browser adaptation. Run `node tests/matchup.cjs` to check a lane change, a custom opponent and the resulting starting HP and spell in battle.

Open **Heroes → Attributes** or press **S** in the hero library to compare levels 1 through 15. The slider and step buttons update base values, saved Arcana bonuses and totals with the chosen equipment. Choose a second hero under **Compare with** to see both totals at the same level with each hero’s active Arcana. Gold highlights the higher value. A dash indicates a hero who uses no mana. Select **Single hero** to return to the breakdown. Movement bonuses are shown in movement points. Level previews do not change a match.

**HP per 5s** appears in Attributes, Pause → Stats and match reports. When injured, check **Next HP regen** in Pause → Stats for the next five-second tick and the HP it can restore. Healing already due on that tick takes priority. Base recovery and Arcana restore HP together, even during combat. Anti-healing reduces the result. This recovery gives no assist credit. Hero abilities such as Holy Vanguard run on separate timers.

The APK supplies base stats and level growth for all 21 playable heroes. HP recovery increases with level. At level 15 Angela restores 77 HP per five seconds before bonuses, up from 47 at level 1. The browser rounds accumulated HP growth to whole points and applies a pulse at each five-second match boundary. Exact rounding and tick timing in the Android client are unverified.

**MP per 5s** shows the hero’s level-based recovery plus Arcane Boots and Holy Grail. Extra mana capacity alone leaves natural recovery unchanged. Holy Grail scales with maximum mana. The browser applies MP recovery continuously and keeps temporary bonuses such as Azure separate. Heroes without mana have no MP recovery row. Lian Po and Devara use their own resources.

All 21 heroes start with 150 physical defense and 75 magic defense. Flat penetration reduces defense before percentage penetration. See [APK stat data](assets.md) for the source records.

Nine more movement and rest clips come from APK 12.1.1.10. Sun Bin cycles through three flight animations. Garuda and Lian Po vary their movement on long trips. Dian Wei and Gao Changgong switch runs during their first skill rush and Shadow speed boost respectively. Lu Bu and Gao Changgong also rest in hero selection and during quiet moments in battle. Garuda’s controller switches to Run_Rest after five cycles. Devara’s normal form enters Rest after 4.879 idle cycles and blends for a quarter second in each direction. Both timing records are extracted from APK controllers. The other variations use a browser estimate of roughly four seconds followed by the end of the normal loop. Reduced motion skips the optional flourishes.

## Lane rewards

The [advanced attack controls](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) are enabled by default. Hold Z or the helmet to attack the lowest-HP minion or monster in reach. If allied fire will kill that minion first or Teleport protects it, the browser looks for another minion in reach that the same attack can finish. This targeting rule is a browser estimate. It uses the APK attack timings even when hints are hidden. Hold C or the tower to hit an unlocked tower or crystal. Hovering a valid target overrides the automatic choice. Both controls stay idle if nothing of that type is in range. In Settings, turn off **Minion and tower buttons** for the simpler layout or choose between lowest remaining HP and lowest HP percentage for hero targeting.

With **Last-hit, tower, camp and sharing hints** on, enemy lane minions show a [white health bar](https://www.bilibili.com/video/BV1bi42197vP/) when a complete basic attack can finish them. During attack recovery the helmet counts down to the first tap you can queue against a weak target. When the helmet glows, press **Z** or tap it. The **Last hit** marker identifies the selected minion. Its gold estimate uses current equipment and nearby teammates. The payout can change before the hit lands.

If visible return fire will kill an allied soldier before it strikes, the helmet and white bar leave its target available for your last hit. A bolt released on the same tick as the wizard’s death still counts. The browser keeps at least two pixels of fill on a living minion’s bar so you can see the last sliver of HP on a phone.

While aiming a skill, the helmet waits for an immediate swing and the field stays clear for skill indicators. A stun, a protected minion or an already queued attack hides the cue.

Hints use current damage and assume a full hit on a stationary target. For a tap in range, both indicators start the prediction on the next 30 Hz input step. A tap that can queue during the final 150 ms of recovery uses the first step when the attack is ready. The forecast counts allied tower and crystal shots, minion attacks and released basic attacks from allied heroes, including your own. It checks homing shots, Garuda’s Keen Feathers, fired Strafe rounds and Devara’s expanding wave before and between your hits. For Legacy bounces it uses visible targets at their current positions and updates the chain after each link. Hou Yi’s three arrows resolve in order, so crossing half HP can trigger Siege Breaker on a later arrow.

The forecast also counts released Oak Bolts, Soul Impact waves and Daji’s homing hearts. Oak Bolt loses power as it passes through units. The estimate uses visible units in its path. Each heart counts only after it picks a target. Repeated hearts from the same cast deal half damage and Captivate lowers magic resistance after each hit. If the effect ends between icicles, only the earlier hits benefit. A minion due to die before your swing connects keeps its normal bar. This browser prediction uses APK attack timing and excludes hero attacks still winding up, random extra bolts and burns. Outside the input buffer or while approaching, the white bar uses current HP. For attacks with an unresolved dash, the forecast also uses current HP. Toggle hints independently of the attack buttons in Settings. With an input buffered on tick one and the staff ready on tick six, Wukong hits on tick fifteen, 300 ms after the attack starts. A lethal tower shot on that same tick wins. In both heroes’ targeting tests the tower takes the weaker caster for 49 shared gold and the hero finishes the other minion for 63 gold.

The first seven waves use one warrior followed by two wizards in every lane. The [APK tables](assets.md#combat-action-timings) give Mid units 360 armor and the side lanes 180. Warriors and wizards start with 78 and 117 attack in Mid, or 60 and 90 on either side. Mid starts at 1,488 and 1,360 HP, compared with 1,860 and 1,700 on the sides. The opening templates have zero magic resistance. The browser still estimates [120% damage between soldiers and 150% from siege units](https://www.18183.com/yxzjol/201901/1601405.html), plus a 10% bonus against other minions for opening infantry.

At deployment, each unit takes its HP, attack, defenses, attack speed and rewards from the active growth step. At 4:01 the first ballista has 3,756 HP and 211 attack. At 10:04 the first cannon has 6,315 HP and 380 attack. The browser estimates 1.2 attacks per second for the ballista.

Last-hit hints account for armor penetration, magic resistance, true damage and the damage types of item effects. The preview tracks remaining HP through an attack. For example, an arrow can bring a minion below half health and trigger Siege Breaker on the following chain lightning. Previewing a hit leaves Tempest stacks, Frozen Breath and other cooldowns unchanged.

With hints enabled, a small EXP or gold badge appears to the left of an enemy ranged minion’s health bar when that lane offers a bonus. The badges reuse the center symbols of the APK’s Battle_Icon_EXP and Battle_Icon_Eco sprites.

With last-hit hints on, a [coin with a minus sign](https://www.wangyoushe.com/info/Ej6yj) to the right of an enemy minion means you’re outside shared gold range. Step closer before an ally finishes it, or land the last hit yourself. The icon replaces the lane bonus badge between ten and sixteen map units. The same warning appears on a visible camp, Fire Falcon or Teleportation Sprite that a teammate is attacking if you are outside the ten-unit share radius. The Falcon still pays its team bonus. Threat and control icons take priority on monsters. The warning stays hidden during replays, while dead and during early jungle isolation. The display radius and placement are estimates. The browser combines the supplied APK’s `Battle_coins_bird` with `bl_base_timer_bar_Tag` from the battle atlas. The exact original warning sprite is unconfirmed.

On the opening wave, every warrior pays 41 base gold and 45 XP. Each wizard pays 35 gold and 73 XP in Clash, 42 gold and 56 XP in Mid, or 49 gold and 40 XP in Farm. If an allied tower clears the wave while you are the only ordinary earner nearby, you get 191 XP in Clash, 157 in Mid or 125 in Farm. Land all three last hits yourself and those totals rise to 230, 188 and 150. Level 2 costs 160 XP. In Farm Lane, a solo last-hit clear leaves 10 XP to earn. The fifth passive payment at 0:34 covers that gap if you have no other income. The first ballista wave ends the lane bonuses. Breached lanes have their own templates, including the warrior and wizard behind a super minion. A [last hit](https://www.gosugamers.net/honor-of-kings/news/74166-tips-for-reaching-grandmaster-rank-easily-in-honor-of-kings) adds half the unshared base gold. A solo hero earns 73 gold for finishing a first-wave Farm Lane caster.

When an enemy tower falls, the browser awards everyone on your team the base gold and XP, including heroes waiting to respawn. Living allies within 10 units share another 50% of the base gold and 20% of the base XP. A minion can finish the tower without changing that split. Open **Score → Objectives → Defenses** to see your current share under the enemy tower’s HP. The preview includes catch-up XP.

| Tower | Each ally | Only ally in range |
| --- | --- | --- |
| Outer | 50g · 120 XP | 75g · 144 XP |
| Inner | 65g · 160 XP | 97g · 192 XP |
| High ground | 80g · 200 XP | 120g · 240 XP |

The table shows amounts before catch-up. The base values, radius and bonus rates come from the [APK records](assets.md). Who qualifies for each share and how the game rounds fractional rewards are inferred. The browser rounds gold down and XP to the nearest point before catch-up.

The [APK reward rows](assets.md#match-progression) treat shared gold and XP separately. Each of one through five ordinary earners gets 100%, 80%, 55%, 43% or 37% of base gold. They split base XP evenly. The last hitter gets an extra 50% of the original gold and 20% of the original XP. For example, when two heroes share a minion worth 100 gold and 100 XP, the finisher gets 130 gold and 70 XP. Their ally gets 80 gold and 50 XP. Roaming gear grants separate income. Before 4:00, tier-one and tier-two jungle items also keep the jungler out of lane sharing. When a roamer or early jungler finishes a minion, regular earners split the bonus. Following the [global jungle guide](https://crypto-monsters.jp/otom-lingbao/en/guide/jungle-core-build/), the jungler earns half the usual gold and XP only on a solo last hit. The browser treats a finish as solo when no regular earner is in range. Roam gear pays separately. This interpretation is an estimate for 12.1.1.10. When an Overlord Vanguard clears a minion with no ally in range, the [five teammates split the gold](https://crypto-monsters.jp/otom-lingbao/en/guide/goal-field-zukan/). The [regional S41 notes](https://k.sina.com.cn/article_5999379731_165974513001037aus.html) specify the nearby-ally condition. The browser splits the base amount, including respawning teammates, with no remote XP or second roaming drop. The exact multiplier and whether Tempest waves qualify are unverified, so the browser keeps Tempest on normal lane rewards. A Shadow Vanguard sweep divides the full last-hit payout across the team. Its label shows how much the integer gold counter just increased, keeping fractional credit for the next payment.

The [Season 16 gold display update](https://wiki.bittopup.com/ru/hok/news/724d0e35a5e53a4c7eab8a4ace13fde43bde) calls for off-screen payouts and moving coins from Vanguard kills. The browser places a visible but off-camera payout on the corresponding edge. If team vision is lost, the label follows the recipient to avoid revealing a hidden location. Allied Vanguard payouts use the APK coin’s Born clip on a short arc toward your hero. The path and 850 ms duration are estimates. Reduced motion retains the amount and skips the flight.

Lane rewards use deployment time. Camp rewards use the time of the kill. The browser uses the tables’ 10,000-unit range as ten map units for nearby earners. A longer-range last hit still pays its owner. The exact rounding, equipment interactions and assignment of monster categories remain inferred.

## Skill order and income

Open Loadouts (B in hero selection) and choose Skill order to set your opener and plan all 15 levels. Tap a level and a skill, or use the left and right arrows and Q, E and R. Later picks adjust to fit rank limits. Choose Use order, then Save and use. Each hero has three independent loadouts. The default starts with the first ability and prioritizes the ultimate at levels 4, 8 and 12.

The gold ring around your level shows XP progress. The gold plus follows your upgrade plan and adjusts to manual choices. See [Skill upgrades](controls.md#skill-upgrades) for the countdown and per-hero settings. F starts or cancels Recall, H uses Recovery, B opens equipment, Tab displays the score and Escape pauses.

In 5v5 you start with 300 gold. The [APK income table](assets.md#match-progression) gives 3 gold per second. The browser counts the first payout at 0:30, giving 393 total at 1:00 and 933 at 4:00 with no other income. Roaming support payouts compare teammates' gold plus equipped item value. Practice retains its continuous income.

**Pause → Stats** shows when the next payment arrives and how much gold and XP you’ll receive, including your current catch-up bonus. The browser pays XP once per second on the same tick as gold. It treats the APK timestamps as the ends of the rate bands. The exact boundary tick is inferred.

| Match time | XP per payment before catch-up |
| --- | --- |
| 0:30 | 2 |
| 1:00 | 3 |
| 4:00 | 4 |
| 7:00 | 5 |
| 10:00 | 6 |
| 13:00 and later | 7 |

With no other rewards or catch-up, you have 63 / 160 XP at 1:00 and reach level 2 at 1:33 with 2 XP left over. The [APK level table](assets.md#match-progression) sets the first three costs at 160, 298 and 446 XP. The first ultimate becomes available at 904 total XP. Practice starts at level 4 and keeps its constant 4 XP per second.

Run `node --test tests/opening-income.test.js` to isolate three waves of income. The test places each wave at the river after 20 seconds and clears it without hero kills. In Farm Lane, a Knowledge Gem ally finishing Fire Falcon at 50 seconds pays a nearby marksman 74 gold and 86 XP. Outside the personal share radius, only the 20 team gold applies. With no further kills after three waves of solo last hits, the nearby marksman reaches level 4 at 2:38 and the distant marksman at 3:07. These are controlled measurements of the browser simulation.

**Catch-up XP** appears under Pause → Stats while the player trails the highest-level hero on either team. The browser uses [10% extra XP at one level behind and 40% at two or more levels behind](https://www.18183.com/yxzjol/202205/3969864.html). A [regional description](https://www.9game.cn/news/6765180.html) confirms that the leader can be on either team. The percentages come from regional guides. I could not verify them in the global 12.1.1.10 package.

The bonus applies to passive income, minions, camps, roaming XP, hero defeats, towers and river bosses. This scope follows the [regional test announcement](https://www.taptap.cn/moment/15225688965516690) and remains an estimate. Sharing and gear bonuses apply first. The browser carries fractional XP forward and checks the leader before each passive tick. A defeated hero still counts. Gold and Practice rates stay unchanged. A jungler can unlock the ultimate while still fighting Crimson if someone else gained an early lead.

Run `node tools/progression.mjs --details` to compare six fixed drafts with the same lineups as `tools/laning.mjs`. The summary separates reaching level 4 from learning an ultimate. Both times are medians in seconds. The player slot can spend its skill point later than the other bots. The remaining columns show median level and total wealth at 2, 4 and 10 minutes. The deaths table totals hero deaths in each interval by role. Each checkpoint counts only matches that reached it. Omit `--details` to hide the individual rows. Add `--all` to measure all starting picks. Each draft contributes ten hero slots. These fixed lineups help compare builds, and their medians reflect bot play.

Add `--heroes` to either progression or farm income to check where individual heroes diverge. Run `node tools/progression.mjs --all --heroes` for level and wealth checkpoints. Use `node tools/farm-income.mjs --all --heroes` to split the marksmen’s income by source, or add `--roles` to include the full roster. Compare the sample counts first. Fixed drafts can give a hero more time on one team or different opponents. The [ten-minute gold targets](https://crypto-monsters.jp/otom-lingbao/en/guide/what-is-hok/) describe strong farming. They do not measure median bot earnings or establish the value of an individual minion.

Use `node tools/progression.mjs --opening --all` for a faster four-minute run. The Mid Lane table counts heroes who spent at least one sample more than 15.56 map units perpendicular to the mid diagonal while alive. The tool samples once per second. This includes trips for river fights and team calls. It also shows mean time away, kills, deaths and assists per mid laner. Check these alongside wealth to see how helping teammates affects farming.

## Clock and movement

The match runs at 30 steps per second. The clock corrects rounding drift at tick boundaries. At 1:00 the Teleportation Sprite spawns, a common spell due then becomes usable and the first river boss countdown reads 3:00. With passive income alone the player has 393 gold.

### When movement resumes

Keep holding the stick or a movement key through a cast. Once the hero can move, the first step uses only the time left in that tick. A queued route can spend the same time turning corners. At higher display rates the camera, hero position and running animation stay together through that first step.

| Action | First step at 30 Hz when cast on a tick |
| --- | --- |
| Hou Yi’s Burning Sun Arrow | The arrow leaves at 300 ms. Walking starts on the next step. |
| Hou Yi’s Afterglow | Release at 250 ms leaves 16.7 ms for walking before the next tick ends. |
| Daji’s Strike a Pose | Release at 266 ms leaves about 0.7 ms for walking. |
| Devara’s Divine Judgment | The orb appears at 4 ms. Movement stays locked for 500 ms. |

The event timings come from the supplied 12.1.1.10 APK. The browser estimates when steering resumes from those events. Basic attacks can still be recovering when the hero starts moving. Stuns and Moonguard hold movement until both have expired.

### Input during slow frames

WASD, right-button steering and the stick use [browser event timestamps](https://developer.mozilla.org/en-US/docs/Web/API/Event/timeStamp). A 133 ms hold during a 267 ms frame moves for four steps. A tap between steps still moves once. Ground orders, route edits and Stop use the same clock. Clicking and stopping within one frame preserves the intervening travel.

Skills, active items, Recall, Recovery, shopping and upgrades resolve whole ticks up to the command before checking resources, targets and cooldowns. Buying boots leaves earlier travel at the old speed. If Auto Buy replaces a selected item before a sale, the shop refreshes and cancels the click.

The [fixed-step accumulator](https://gafferongames.com/post/fix_your_timestep/) normally processes up to eight steps per frame. After a full batch, a draw spanning at least four steps can process up to 30 within a 33 ms CPU budget based on measured simulation and replay costs. A command can process up to 22 pending steps plus 30 new ones. Late input cannot rewind a committed tick. Pausing clears pending whole steps. A gap over one second replaces the backlog with one second. Expensive simulation can still fall behind.

### Movement speed

Heroes and minions use 100 movement points per map unit per second. The APK paths from the mid spawn to the river span 52.15 and 52.53 map units. At 350 points, each trip takes roughly 15 seconds.

Walking uses [flat points before percentage bonuses](https://news.17173.com/z/pvp/content/11152021/173936512.shtml). Equipment, Arcana and skill bonuses add together. Independent slows multiply. The [regional movement curve](https://www.sohu.com/a/205459236_421894) applies once to the result. Below 250, each further point of slowing removes half a point. Above 500, each further point of haste grants 0.8 up to 575 raw speed and 0.5 thereafter. Effective walking speed ranges from 125 to 800. These breakpoints are estimates for 12.1.1.10. The live Stats panel rounds the result for display. Hero Attributes and match reports apply the same curve to the build, including Garuda’s learned movement bonus. They omit conditional effects such as the out-of-combat bonus from Boots of Deftness. Xiao Qiao’s passive preview adds Breeze to gear bonuses before applying the curve. Separate rules control dashes, displacement, hard crowd control and minion travel.

See [timing checks](testing.md#clock-and-movement-checks) for repeatable tests of travel, cooldowns and performance.

## Level effects

On a visible hero’s level-up, the overlay samples the size, opacity and color curves from both particle systems in the APK’s `shengji_tongongi_01_LOD3` prefab. The beam lasts 1.3 seconds and the glow lasts 1.5 seconds. The two detached ETC2 masks were matched visually and placement is approximate. Low graphics keeps the beam. Reduced motion skips both particles. A hero who levels up while dead still earns the skill point.

The allied health bar plays the three-second banner from `SoulLevelEffect`. The exporter checks the prefab’s animation reference, reads its English text and color, and samples the label visibility, translation and scale at 60 Hz. The browser fits the banner above the bar and moves the skill prompt below the fight on crowded screens. Placement and font size are adapted for readability. Reduced motion holds the banner still. Control effects and selected-target HP keep priority.
