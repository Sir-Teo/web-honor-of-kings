# Honor of Kings · browser build

This project starts from the supplied international 12.1.1.10 APK. The runtime is a new implementation. Game asset inputs come from the APK, whose SHA-256 is `a72ebfe064f77393bdabe2ed1bece0b9dc65e97ca8ea0ac542d3783d3ca6b1e4`.

[Healing Dew](https://store.epicgames.com/news/honor-of-kings-guide-tips-beginning-mobile-moba-players?lang=en-US) restores health and mana behind outer towers. The browser version uses an APK droplet icon, the Play_Heal_Tower event, a provisional one-minute spawn and regrowth timer, and three pulses of 5% health and mana for a friendly hero. Destroying the tower removes the pickup.

Ying gains a Spear Will stack per cast. Attack at one stack for a shield and spinning strikes, two for three healing thrusts, or three for a long-range finisher. Hold E or the second skill to charge Cloudchaser. Recast R during Starburn to spin and stop, or after returning to sweep forward. The [ability descriptions](https://liquipedia.net/honorofkings/Ying) and [damage tables](https://hub-game.com/hok/en/heroes/yunying) inform these mechanics. Stack duration, charge and recast windows, movement, passive shielding and healing, animation assignments and hit areas are approximate. Run `node tests/ying.cjs` to exercise both input layouts in Chrome.

Hou Yi’s [Chastising Shot and skills](https://hub-game.com/hok/en/heroes/hou-yi) build attack speed on impact. At three stacks, each attack fires three arrows and Arrow Volley can hit two additional targets. Afterglow scouts before its delayed strike. Hold R or drag Burning Sun Arrow to preview its path on the minimap. Release to fire across the field. Flight speed, the distance needed for maximum stun, impact radius and Afterglow timing are provisional. Bow shots reuse an APK fire sprite sheet. Run `node tests/hou-yi.cjs` for keyboard and touch checks.

[Recall and Recovery](https://moegirl.icu/王者荣耀/局内技能) occupy their own slots. Stay still for seven seconds to recall. Recovery restores HP and mana for five seconds with a separate 60-second cooldown. The 3% per pulse value is provisional. Incoming hits interrupt either action. The APK associates Play_Portal and Stop_Portal with the default return effect in 849ada5db6776e40. Recovery uses Play_Heal_Single. Run `node tests/recovery.cjs` for controls, interruptions and playback.

## Resource preparation

The client serves pre-extracted files. To reproduce them locally with Python 3.12 or newer, run

```sh
python3 -m venv .work/env
.work/env/bin/python -m pip install -r tools/requirements.txt
.work/env/bin/python tools/unpack.py HonorOfKings-12.1.1.10-EN.apk
.work/env/bin/python tools/catalog.py
.work/env/bin/python tools/terrain.py
.work/env/bin/python tools/navigation.py
```

For audio, build [ww2ogg](https://github.com/hcs64/ww2ogg) and run `.work/env/bin/python tools/audio.py /path/to/ww2ogg-directory`. The directory must contain the executable and packed_codebooks_aoTuV_603.bin. The exporter checks each named Wwise event against the sound bank and records media IDs, original clip hashes and sample counts in web/assets/audio/sources.json.

The unpacker walks the APK's paired package databases and decompresses segmented LZ4 payloads. The catalog records Unity object types, names, source files, path IDs and byte ranges in `.work/index`. Exported assets retain their source keys and SHA-256 hashes in `web/assets/sources.json`. Streamed textures are associated visually, so texture bindings are provisional. The APK and raw extraction cache stay outside the web server.

## Play

Run `node server.js` and open http://127.0.0.1:4180/ or the host computer's LAN address. The server only needs the web directory. No game service, account, or network download is required. This mode has one human and nine local bots.

From the lobby, use Start Battle for the 5v5 draft or Heroes to inspect stats and abilities. Equipment highlights one preferred purchase in the shop. Settings stores sound effects, graphics quality, target priority, damage numbers and automatic skill upgrades locally when browser storage is available.

There are 21 playable heroes. Each draft shuffles the pool, fills all five roles per team and keeps heroes unique across both sides. Playing again repeats the lineup. Return to hero selection for a fresh draft. Tap the Heroes or Hero Selection heading to browse by lane, or scroll the portrait row. Six kits use skill references for [Wang Zhaojun](https://hub-game.com/hok/en/heroes/wang-zhaojun), [Lu Bu](https://hub-game.com/hok/en/heroes/lu-bu), [Luban No.7](https://hub-game.com/hok/en/heroes/luban-no-7), [Liu Shan](https://hub-game.com/hok/en/heroes/liu-shan), [Wuyan](https://hub-game.com/hok/en/heroes/zhong-wuyan) and [Gao Changgong](https://hub-game.com/hok/en/heroes/prince-of-lanling). Tap Shadow or press T as Gao to enter stealth. Damage, ranges, movement modifiers and timings are approximate. Barrages and area effects use simplified rendering. The next four kits follow references for [Dian Wei](https://hub-game.com/hok/en/heroes/dian-wei), [Cai Yan](https://hub-game.com/hok/en/heroes/cai-wenji), [Sun Bin](https://hub-game.com/hok/en/heroes/sun-bin) and [Kaizer](https://hub-game.com/hok/en/heroes/kaizer). Preview Invincible Warrior to see Kaizer’s separate armored model and animations. The simulator approximates projectile travel, chain targeting, control durations and individual movement buffs. Abilities without verified icons display their keyboard labels.

[Garuda](https://hub-game.com/hok/en/heroes/karura) can move and cast during his five-second barrage. Press R again or tap Burst to fire the remaining arrows in all directions. The browser simulation approximates Dread with a short stun and suppresses bonus physical attack on basic hits. [Devara](https://hub-game.com/hok/en/heroes/devara) earns Thunder Resolve with close attacks. Once the six segments fill, use a basic skill on cooldown for a free cast. His transformation swaps both the skeleton and motion clips. The APK's projectile texture is used for Garuda's arrows. Hit widths, knockback, damage timing and visual effects are approximate.

Select a hero and click a skill to preview its animation. Drag the model to turn it. Choose Flash, Smite, Heal, Execute, Sprint, Stun, Frenzy, Intimidate, Disrupt or Purify before confirming. The draft recommends Smite for jungle, Heal for roaming and Flash otherwise. Manual choices are saved per hero on this device. In the draft, G opens the common skill list, arrow keys move between options and Enter selects one. Press G or tap the common skill in combat. Drag Flash to aim. Timing and effects use the [global skill descriptions](https://zilliongamer.com/honor-of-kings/c/wiki/honor-of-kings-common-skills-list), [common skills reference](https://liquipedia.net/honorofkings/Common_Skills) and [Tencent skill data](https://pvp.qq.com/web201605/js/summoner.json). Ranges, control resistance coverage and target priority are approximate. Disrupt selects the closest structure. Nine common skills have matched sound clips. Disrupt is silent.

On desktop, scroll the portrait row with the wheel or use the left and right arrow keys to choose a hero. Q, E and R preview skills. Enter confirms a keyboard selection.

Desktop matches show a centered action bar. Move with WASD or right-click a destination. Right-click an enemy to pursue and attack until it dies or leaves vision. X stops pursuit. Hold Space or the left mouse button to attack in range. Hold Q, E, R or G to preview a skill under the pointer, then release to cast. Right-click or Escape cancels the preview.

Touch matches keep the left joystick and right attack and skill cluster. Hold Attack and drag a skill to aim. Release over Cancel to stop casting. On hybrid devices, using the other input layout clears pending movement and aim.

**Enemy portraits** are enabled by default in Settings. [Tap a portrait or drag a skill onto it](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) to pick a visible enemy. Tap again to release the lock. On desktop, L cycles visible opponents, X clears pursuit and the lock, and moving the cursor onto a portrait while holding a skill aims that cast. A dragged skill leaves the basic attack lock intact. A locked basic attack waits for the hero to enter attack range. The lock ends on death, lost vision, or leaving the 16-unit detection radius. Minion and tower attacks stay independent.

The [advanced attack controls](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) are enabled by default. Hold Z or the helmet to attack the lowest-HP minion or monster in reach. Hold C or the tower to hit an unlocked tower or crystal. Hovering a valid target overrides the automatic choice. Both controls stay idle if nothing of that type is in range. In Settings, turn off **Minion and tower buttons** for the simpler layout or choose between lowest remaining HP and lowest HP percentage for hero targeting.

A nearby ally earns 48 gold per lane minion. The hero landing the final hit earns 72 gold, following the [50% last-hit bonus](https://www.gosugamers.net/honor-of-kings/news/74166-tips-for-reaching-grandmaster-rank-easily-in-honor-of-kings). The base payout is tuned for this browser match.

Lian Po can steer Tremor Smash with WASD or the joystick and redirect it with Burst Ram. The three hits follow wrist contact frames 24, 36 and 78 of the APK’s 30 fps Spell3_Suit animation. Cast Magma Slam near an enemy to reset Burst Ram immediately, then dash while the ground impact charges. Damage, slow and shield values follow the [Lian Po skill tables](https://hub-game.com/hok/en/heroes/lian-po). The pull speed, area sizes and steering speed are browser tuning choices.

Arthur uses the [published skill values and directional charge behavior](https://hub-game.com/hok/en/heroes/arthur). Aim Valiant Charge into open space to dash. When enemies are in reach, press Attack to close the gap and silence the target. Whirling Strike follows Arthur, while Might of Excalibur leaves its seal where the target was hit. The orbit uses the shield from the APK character mesh. Attack and aura radii are estimates in browser map units.

The first ability starts at rank 1. Spend skill points with the gold + buttons or 1, 2 and 3. The ultimate can be upgraded at levels 4, 8 and 12. When enabled, after six seconds automatic allocation prioritizes the ultimate and then the first skill. F starts or cancels Recall, H uses Recovery, B opens equipment, Tab displays the score and Escape pauses.

Run `node --test tests/*.test.js` for the simulation and asset tests. With Chrome and Playwright, `node tests/desktop.cjs` checks keyboard and mouse controls and `node tests/storm.cjs` advances the match clock to exercise both Tempest Dragon pits and rewards. Run `node tests/audio.cjs` with Playwright and Chrome to verify playback, pause and saved mute. With Playwright and Chrome available, run `node tests/browser.cjs` against the running server to exercise the lobby, preference persistence, hero details, all twenty-one draft choices, touch input, purchases, score, rotation, replay and exit.

## Equipment

Open Equipment → Edit build, choose a hero, select a slot and pick its replacement. Changes save locally per hero. Reset restores that hero's role defaults. You can also edit the active hero's build from the match shop. Moving boots to a different slot swaps the two items.

During a match, press **V** or tap the item beside the shop to buy it immediately. Quick buy follows the six slots in order, offering affordable components while you save for upgrades. You can keep moving during purchases. Use **B** or tap Shop to pause and browse the full catalog.

Browse 35 items by category in the lobby or open the shop during battle. The price shown in battle already credits owned components. Upgrades consume those components, including duplicate ingredients. Select a bag slot and press Sell to recover 60% of the price. Each role has a separate bot purchase plan.

All item icons come from APK textures. The [item ID and stat reference](https://github.com/chenzhanyi/hok-quickref/blob/main/items.md) and [global physical item guide](https://zilliongamer.com/honor-of-kings/c/physical-items/novice-physical-items-hok/) inform the shop. Prices, recipes, critical hits, defense formulas and ability scaling are provisional. Only listed stat effects are implemented. Advanced item passives are incomplete.

## Sound effects

Web Audio starts on user interaction and loads individual clips on demand. The 82 clips include tower shots, impacts, shields, destruction and healing, river bosses, nine common skills, UI feedback, gold, respawn, golems and combat sounds for Angela, Hou Yi, Lian Po, Ying, Garuda and Devara. Angela uses events labeled MeiLin in the package. This association and the use of the mission-clear effect for victory are provisional. No replacement sounds are synthesized for missing events. The current mix uses one sample per event and limits the number of concurrent sounds to eight.

## Current fidelity

Every playable hero has APK stun and defeat clips, including separate animations for armored Kaizer and transformed Devara. Defeated heroes immediately leave targeting and the minimap. A visible body finishes its animation and holds the last frame briefly. The timing of that hold is approximate. The minimap uses the APK's recall ring and five river objective sprites. Tap Recall or press F to channel for four seconds. Moving, attacking, taking damage or pressing Recall again cancels it.

The APK supplies hero meshes, textures, skeletons, motion tracks, 24 active skill icons for ten heroes, two alternate Devara icons, Hou Yi’s and Ying’s passive icons and two Starburn recast icons, ten common skill icons (Flash, Recall and Recovery were compared to [official battle screenshots](https://www.honorofkings.com/de/img/m_3.jpg)), portraits, fonts, logo, lobby artwork, navigation buttons, draft backdrop, battlefield overview, structure and minion meshes and selected battle buttons. The HUD uses the APK’s UI3D Battle and Battle Buff atlases for health, mana, level frames and control effects. Sprite positions are decoded from prefab UV coordinates. The renderer decodes the exported motions against the original local bone hierarchy. Draft and play share the same models. Wukong uses the medium-detail mesh from his attack prefab. Each team uses animated warrior, wizard and siege models. The [wave composition reference](https://crypto-monsters.jp/otom-lingbao/en/strategy-guides/beginner/) informs four-minute siege waves, ten-minute cannon upgrades and lane-specific super minions after high-ground towers fall. These three heavy variants currently share a model per team. Wave timing, health and damage are provisional. Texture assignments for structures and minions are provisional. The arena uses the 2048-pixel ground texture and static 3D objects from scene 180d2e4ecac9edbb. Streamed vertex buffers are matched by padded length and bounding box. Twenty-five unresolved mesh references are skipped. Movement uses a provisional collision grid inferred from the ground texture. It can differ from the original navigation mesh. The game logic, balance values, targeting, skill timing and UI layouts are browser implementations. Four golem camps use APK skeletons and animations. Spawn times, rewards and transferable buffs follow the [jungle guide](https://esports.gg/news/honor-of-kings/hok-jungle-monster/). Mana scales with level using [class base values](https://playaware.gg/games/honor-of-kings/wiki/article/server-update-announcement-6-24). Ability costs, cooldowns and Battle Spirit follow public references for [Angela](https://hub-game.com/hok/en/heroes/angela), [Hou Yi](https://hub-game.com/hok/en/heroes/hou-yi), [Ying](https://hub-game.com/hok/en/heroes/yunying), [Consort Yu](https://hub-game.com/hok/en/heroes/consort-yu), [Wukong](https://hub-game.com/hok/en/heroes/wukong), [Arthur](https://hub-game.com/hok/en/heroes/arthur) [Xiao Qiao](https://hub-game.com/hok/en/heroes/xiao-qiao), [Daji](https://hub-game.com/hok/en/heroes/daji) and [Lian Po](https://hub-game.com/hok/en/heroes/lian-po). These references may differ from the APK balance revision. Daji’s magic defense debuff uses a damage multiplier and Xiao Qiao’s fan resolves in two passes. Spirit gain and decay rates, damage scaling by rank and the six-second auto-upgrade delay are approximate. Native visual effects, music and remaining match audio, full equipment, all hero kits and live multiplayer are incomplete.

## Jungle camps

Each side has seven camps. Azure and Crimson Golems grant transferable buffs. Cheetahs, Lizards, Spiketail Beasts, Tusked Boars and Fire Beaks grant gold and experience. The first monsters appear at 0:30. Ordinary camps respawn 70 seconds after the last member falls. Golems return after 90 seconds. Attacking one pack member draws the others into combat. Select Smite in the draft and press **G** or tap its button to secure a monster.

The eight additional models and their idle, run, attack, stun and defeat animations come from APK 12.1.1.10. Positions use the jungle transforms in asset `04309855167474e1`, mirrored across the map and adjusted around rocks and collision boundaries. The [jungle reference](https://esports.gg/news/honor-of-kings/hok-jungle-monster/) informs camp names, gold and timers. Monster health, attacks, XP, leash distance, pack behavior and texture assignments are approximate.

## Tower behavior

Tower shields, target changes on aggression, damage escalation and minion slows follow the [outer](https://crypto-monsters.jp/otom-lingbao/en/field/tower-1/), [middle](https://crypto-monsters.jp/otom-lingbao/en/field/tower-2/) and [high ground](https://crypto-monsters.jp/otom-lingbao/en/field/tower-3/) tower descriptions. A green ring means the tower is firing at another unit. A red ring and targeting line indicate danger to your hero. Structure health, base attack, shield decay and crystal defenses are provisional.

## River objectives

At 0:30 the Fire Falcon appears near Farm Lane. It flees attacks. Defeating it gives the killer 55 gold and shares another 100 gold among the team. At 1:00 the Teleportation Sprite appears on the Clash Lane circle. Defeat it to open the portal. The first hero inside can tap **Teleport** or press **P**, then select a living allied tower or minion on the map. Gold rings mark towers and cyan rings mark minions. Damage, movement, stuns, target loss or pressing Cancel interrupt the three-second channel. The portal cools down for 30 seconds after use. The sprite returns after 60 seconds. The circle closes at 10:00.

The [June battlefield update](https://playaware.gg/games/honor-of-kings/wiki/article/server-update-announcement-6-24) removed the old river sprites. The [objective timeline](https://crypto-monsters.jp/otom-lingbao/en/guide/goal-field-zukan/) describes a single Fire Falcon, which this build follows. The older update describes one respawn. The falcon and sprite reuse the APK bird and Visioncup rigs. The exact asset variants, health, portal placement, interruption rules and rewards are provisional.

The [boss timeline](https://crypto-monsters.jp/otom-lingbao/en/guide/goal-field-zukan/) and [Tyrant guide](https://crypto-monsters.jp/otom-lingbao/en/field/tyrant/) inform the two river pits. Both bosses appear at 4:00 and upgrade at 10:00. On the upper side, Overlord grants two waves of Vanguards across all lanes. Tyrant on the lower side grants Reign, which chains magic damage across up to three enemies every three seconds. Both teams' jungle bots can contest these objectives. The purple warning circle precedes a knock-up.

The boss models, Vanguard, animations and nearby attack, slam, death and lightning sounds come from the APK. Texture matches, boss health, attack patterns, rewards, buff duration and dark phase balance are provisional. Dark variants reuse the earlier models.

After 10:00, landing the final hit on the Shadow Overlord also unlocks a single Shadow Vanguard summon. Tap **Clash**, **Mid** or **Farm**, or press **4**, **5** or **6**. Death or a 60-second timeout sends it down the nearest lane. Bots choose the nearest lane after three seconds. The [jungle monster guide](https://esports.gg/news/honor-of-kings/hok-jungle-monster/) describes the 10,000 damage sweep, 150% shared minion gold and Shadow Path bonuses. The path lasts 60 seconds from launch. Allied heroes and regular Vanguards on it take 10% less non-true damage and deal 10% more damage to structures. The browser version reuses the APK Vanguard model at a larger scale. Flight speed, path width, health, attack speed and the transition to combat at the first surviving defense are approximations.

At 20:00, the Tempest Dragon replaces both river bosses in a randomly chosen pit. It returns three minutes after defeat. The [jungle monster guide](https://esports.gg/news/honor-of-kings/hok-jungle-monster/) and [boss timeline](https://crypto-monsters.jp/otom-lingbao/en/guide/goal-field-zukan/) inform its team gold, Primal Bond penalty, lightning, shield growth and five-second tower disruption. The browser build uses a provisional 90-second Storm Awakening, three Tempest Vanguard waves, a three-second lightning interval and five-second recovery and healing penalty timers. Tempest Vanguards use a separate APK texture with the standard Vanguard rig. The dragon uses APK DaLong sounds as an approximation. The dragon’s two extra effect meshes are omitted.

## Match screens

The loading screen shows the selected heroes and common skills. Its progress bar counts completed battlefield preparation jobs, including models, animations and terrain. Portraits use the supplied card art where available and square APK icons for the remaining heroes.

Open the score or press Tab during play to inspect both teams. Objectives shows current river bosses, rewards, spawn countdowns and the next phase alongside the event log. Overview lists equipment, level, kills, deaths and assists. Statistics compares each hero's share of team damage dealt to heroes, damage taken from heroes, structure damage and gold. Gold includes carried gold and equipped item prices. The timeline records tower, crystal and river boss defeats. Results add victory or defeat lettering and a local MVP per side, weighted by kills, assists, deaths, hero damage, structure damage and damage taken. The MVP formula is approximate. Play again keeps the same teams, Hero selection starts another draft and Lobby exits the match.

Run `node tests/results.cjs` with Chrome and Playwright to verify both outcomes, loading progress, statistics, objective history and navigation on four screen sizes.

## Shared vision

Hold and drag the minimap to move the camera. Release to follow your hero again. Allied waves, heroes and towers share sight. Attackers remain exposed for a second and teammates can reveal enemies by entering the same patch of brush. Wang Zhaojun and Luban No.7 can scout with their first skills. Gao Changgong's Shadow remains separate from brush concealment. See the [vision guide](https://crypto-monsters.jp/otom-lingbao/en/guide/strategy-vision/). Sight distances and the 34 brush regions inferred from the APK's interactive grass geometry are approximate. Run `node tests/vision.cjs` for portrait and landscape checks of hidden portraits, scouting and two-finger camera control.

## Skill aim

Drag out from a skill button to preview its direction or area using the APK indicator textures. Drag distance sets placement for area skills. Keyboard casts use the cursor's world position. Release over Cancel or press Escape while dragging to discard the cast. Line and dash indicators approximate the path, especially when blocked by terrain or for very long range attacks. Run `node tests/aim.cjs` with Chrome and Playwright to check touch placement and cancellation.
