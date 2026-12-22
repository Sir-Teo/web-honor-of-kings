# Choosing a team

[Play](../README.md) · [Guides](README.md) · [Tests](checks.md#lobby-and-draft)

[Practice](#practice-and-the-lobby) · [Gallery](#hero-gallery) · [Loadouts](#loadouts) · [Hero selection](#hero-selection-and-team-chat) · [Lane preferences](#lane-preferences-and-bot-loadouts) · [Draft](#draft) · [Common skills](#common-skills) · [Match entry](#match-entry-and-hero-cards)

## Practice and the lobby

In the lobby tap **Practice** or press **X**. Choose your hero, then **Opponent**. On desktop use the arrow keys and Enter for both picks. In the opponent grid, **G** focuses the common skill list. You can also open **Heroes**, select a hero and tap **Practice** or press **X**. Pick any of the 21 heroes as your opponent, including your own hero for a mirror match. You start at level 4 across the river from each other in Mid Lane. The opponent waits for you. Towers, camps and the shop work as they do in a regular battle.

Tap **Practice** beside the map or press **7** to pause and open the training controls. You can turn enemy AI and new minion waves on separately. Existing waves keep fighting when you disable new ones. Each hero has independent controls for levels, 10,000 gold, invincibility, cooldowns and recovery. No cooldown refills mana and refreshes hero skills, the common skill and Recovery. Cast animations, crowd control, active items and recast timing still apply. After defeat, both manual and timed revives return heroes to Mid Lane. Recall still leads to the fountain. Restart keeps your matchup and common skill and resets the session. Practice awards no proficiency and creates no match history.

The Practice button shows live DPS after a hit. Open **Practice → Damage** to compare your two most recent combos by total HP removed, DPS, duration, hit count and damage type. These measurements adapt the [training damage panel](https://www.qieyou.com/content/44214) to your chosen opponent. They exclude shield absorption, overkill and other units’ damage. The browser starts a new combo after five seconds between hits or a new life for either fighter. Duration runs from first to last hit. DPS divides by at least one second. Reset clears both combos while preserving match statistics.

### Combo drills

Open **Heroes → Skill details → Combos** by tapping the skill name, then choose a chain and tap **Practice** to pick an opponent. In a training match, open **Practice → Combos** or press **7** then **K**. Select Basic, Advanced or Final with **1–3** and press **Enter**. All 21 heroes have three drills. Desktop prompts use your saved key bindings. On touch, the numbers refer to skill slots and **ATK** means a basic attack.

Follow the gold outline on the next button. A dashed outline means the ability is unavailable. Move into attack range for melee strikes. The drill counts accepted casts and targeted attacks, even if the target dodges. An unrelated hero skill or five seconds between actions breaks the chain. Check **Practice → Damage** to see what actually hit. Tap the next move beside the map to restart, stop or change drills.

**Repeat** restores your hero's skills and MP at the start and after five seconds without another step. HP, active effects, common skills and the opponent are unchanged. Completed chains stay checked for this practice match, including after changing heroes.

The [Skill Combos guide](https://store.epicgames.com/news/honor-of-kings-guide-tips-beginning-mobile-moba-players?lang=en-US) and the two `Battle_GM_1` panels in the supplied 12.1.1.10 APK informed the menu. Run `.work/env/bin/python tools/verify_combo_panel.py` after extraction to check the list order, reset checkbox and completion indicators in both prefabs. The icons come from the APK. The sequences, tips and timing rules are browser adaptations based on the playable kits and examples for [Lian Po](https://hokbuild.com/hero/lian-po/) and [Clash Lane heroes](https://esports.gg/news/honor-of-kings/hok-beginner-clash-lane/).

### Change heroes

Tap **Practice → Change hero** or press **7** then **H**. Pick with the arrow keys, press **G** to choose a common skill and confirm with **Enter** from the hero grid. The [official single-player training update](https://www.taptap.cn/moment/189020132868099647) describes keeping the level, relearning skills and refunding gear. This browser version refunds the full value of equipped items and loads the new hero’s saved Arcana and upgrade plan. The new hero’s [automatic upgrade setting](controls.md#skill-upgrades) applies. With it off, you start with the first planned skill and spend the remaining points yourself.

The match pauses while the replacement models load. The opponent, clock, waves, training switches and damage totals stay in place. Your new hero starts at full health at your position, or in Mid Lane if you were defeated. After dealing damage with both picks, open **Practice → Damage** to compare their last two combos by name. Restart starts a fresh session with the current pair.

### Teleport and river fights

Choose **Practice → Teleport** and tap a location on the expanded map. On a keyboard, use the arrow keys to aim, hold Shift for larger steps and press Enter to go. The [practice teleport command](https://m.4399.cn/news-id-916183.html) is independent of your common skill and the lane portal. In the browser the match stays paused during selection, taps near walls snap to walkable ground within three units, and teleport waits for casts and control effects to end.

To repeat a distant shot, select **Practice → Teleport → Enemy**. Tap the landing spot or press **E**, use the arrow keys and press **Enter**. **Y** switches back to your hero. Enemy placement and **Scout landing for 30s** are browser practice options. Scouting gives your side sight within eight units of that spot. An enemy can leave the area or use stealth. Placing the opponent again replaces the previous practice scout. Turn off Enemy AI to keep them stationary.

To practice a river fight, open the score, choose **Objectives → Attacks**, then **Try sweep**, **Try roar** or **Try slam**. On desktop, press **Tab**, **3**, then **↓**. Use **←** and **→** to pick a boss and **Enter** to open its guide. Press **↓** to reach the drills. Choose a move with the arrows and press **Enter**. Walk left from Overlord or right from Tyrant to practice clearing the red rim.

This browser practice tool resets the chosen boss and moves you to the open side of the pit. After one second the boss winds up once. Attacking it starts a regular fight. The clock and other pit stay unchanged. Tempest Dragon drills require a live dragon. In a normal match, **Attacks** shows dodge tips and the time left until a visible attack hits.

This browser adaptation follows the [solo practice entry](https://www.reddit.com/r/honorofkings/comments/1ykp1ji/where_to_practice_to_learn_new_heroes/) and [training command descriptions](https://www.9game.cn/news/7226169.html). The starting positions, starting level, default switches and respawn rules are browser choices. The light and dark practice icons use visually matched 46 × 46 streams from the supplied APK.

### Lobby artwork and motion

The lobby uses the English START artwork, line ornament, feature banner and caption from the supplied APK’s `BtnCon` prefab and `003_Lobby_GroupCommon_Atlas_LOD2`. The detached atlas stream is a visual match. The browser assigns the feature banner to Practice and keeps the adjacent gold button for 5v5. Press **Enter** from the lobby to start the 5v5 draft.

The profile and navigation bar follow the 60 fps `FadeIn` clip on `Form_Lobby`. The launch buttons fade in using `BtnCon_Ani` and `UX_Form_Lobby_BtnCon_5v5Btn_Fadein_01`. The four-second light sweep follows the `sg` mesh and texture coordinates from `UX_Form_Lobby_BtnCon_StartBtn_01`. Its detached texture is a visual match. The browser scales the motion to the current layout, blends the light over START and applies the `di_glow` opacity to the line ornament. Tap targets stay fixed. Low graphics quality and reduced motion disable these effects.

## Hero gallery

Tap the **Heroes** or **Hero Selection** heading to browse, or press **/** to search by name. Combine lane, role and Favorites filters. Enter selects the first search result. With a lane focused, use the arrow keys to cycle lanes or Home to show all. With a card focused, use the arrow keys to move through the filtered grid. Tap a heart or press **F** outside the dialog to change your favorites.

Sort by name, cumulative proficiency, last played, most played or win rate. Recent stats count your own picks in the last 20 matches stored locally. Win rate includes wins and games played. Ties favor more games, then the more recent pick. Heroes with no recent games sort below those with losses. Proficiency badges keep cumulative points when a match leaves history.

Select Angela, Hou Yi, Lian Po or Xiao Qiao and tap **Cards** or press **U** to preview five alternate loading paintings from the supplied APK. Pick a card with the arrow keys or a number, then press Enter to equip it. Escape discards the preview. Selecting another hero inside Cards leaves the draft pick unchanged. The browser remembers each choice when local storage is available. These are menu portraits only. Hero models, combat icons and abilities stay the same. The detached pixel streams and English skin names are visual matches.

See [gallery rendering](rendering.md#hero-gallery-rendering) for the portrait sources, loading behavior and Canvas checks.

## Loadouts

Open **Loadout** in Heroes or Hero Selection with **B** or the equipment strip. Each hero has three setups in this browser. Select one with **1–3**, the arrow keys on its tabs, or a tap. Edit equipment, Arcana, the common skill and skill order, then choose **Save and use** to keep changes across all three slots and activate the selected one. Closing the panel discards pending changes. **Recommended** restores defaults for the selected slot only. Previous saves appear in Loadout 1. The lobby equipment editor, battle build editor and draft shortcuts continue to edit the active setup. The three-slot layout is a browser design based on [pre-match preparation](https://revolutionarena.com/english/honor-of-kings-basic-game-guide-with-the-main-information-about-the-mobile-moba/).

In Loadouts, tap **Popular** or press **P** to compare two setups for the current hero. Choose one with **1** or **2**, or tap **Use in slot**. You can still edit the equipment, Arcana and common skill. Your skill order stays in place. **Save and use** applies the changes, and closing without saving discards them.

These 42 options adapt the Popular tab as recorded in the [HoK Hub hero guides](https://hub-game.com/hok/en/heroes/arthur). Each hero's page slug is in `web/popular-loadouts.js`. Equipment names and costs follow the local catalog. [Xiao Qiao’s second setup](https://hub-game.com/hok/en/heroes/xiao-qiao) includes Teleport. Select it again to update an older saved copy that uses Flash.

## Hero selection and team chat

In a draft, the game fills five roles per team and uses each hero at most once. **Play again** repeats the lineup. Return to hero selection for a fresh draft. Tap the heading to browse by lane or scroll the portraits. [Preview skills and attacks](heroes.md#hero-viewer-and-skill-previews) before confirming.

While Hero Selection loads, press **B** for [Loadouts](#loadouts) or **/** to open the [hero gallery](#hero-gallery) with the search field focused. In Draft, **P** opens your preferred heroes. Only the most recent panel shortcut carries over. Wait for the controls before making edits. **Esc** cancels the transition and clears the shortcut.

In **Start Battle** or **Draft**, tap the chat icon beside **Lobby** or press **J**. Use **←** and **→** to switch between **Quick chat** and **History**. Use **↑** and **↓** to choose a quick message and **Enter** to send. You can also type in the message box. **Esc** returns to selection.

Share your lane or common skill to see replies from the allied bots. Bots report their current assignments and only announce a spell once they have a hero. If you have a saved match with your hero, you can share your wins and games from the local record. The last 60 messages stay in this selection session. Free text is displayed locally and bots only respond to the preset actions.

In Draft, an indicator marks unread messages. **Help ban** or **Help pick** in the conversation opens the same preview as tapping the ally’s slot. Confirm on the board to spend your turn. The countdown keeps running in chat. Expired requests remain readable. Their buttons disappear.

The tabs and send icon come from the supplied 12.1.1.10 APK’s `Form_SelectChat_BanPick` and `Form_SelectChat_Normal`. The labels, bot replies and responsive panel are browser adaptations.

## Lane preferences and bot loadouts

In the lobby, tap **Lane Pre-pick** or press **L**. Choose two lanes in order using the map, banners or number keys **1–5**. Tap a portrait to set that lane’s starting hero. Choosing a portrait also adds the lane if you have a free slot. **Swap** or **S** exchanges first choice and backup. **Fill** or **F** takes the remaining lane. Select **Hero lane** to return to picking a hero without a fixed lane. Confirm saves the choices on this browser.

The browser adapts the [official lane pre-pick guide](https://www.youtube.com/watch?v=LxofRFhIB5s), [hero recommendations](https://www.youtube.com/watch?v=yS0vrY2TJxA) and the [ordered pair of lanes reported by players](https://www.reddit.com/r/honorofkings/comments/1nkchlz/) to local bots. Start Battle lets the first bot choose a lane. If it takes your first choice, you get your backup. Fill lets four bots choose distinct lanes first. Hero Selection opens with **Keep lane** on and recommended heroes first. The Heroes library, Practice and saved lineups keep their own picks.

The five lane banners use fifteen 264 × 72 textures from the 12.1.1.10 package, matched visually to the map emblems.

In normal 5v5 Hero Selection, tap **Team view** or press **Y** to see all five allies. Your hero is in the center with a gold frame. Tap your hero or press **1** to change lanes. Tap a teammate or use **2–5** to edit that slot. Change your hero with the roster or arrow keys. **Confirm** starts the match from either view. **Hero view**, **Y** or **Escape** returns to the single hero preview.

In Hero Selection, press **H** or tap a teammate to open **Team setup**. Select an ally or opponent and use the common skill menu next to the lane name. A star marks the default. The choice follows that hero when swapping sides, survives **Play again** and **Reuse teams**, and leaves your personal loadouts unchanged. Confirm teams to apply edits. Cancel discards them.

In **Team setup**, select a bot on either team and open **Popular**. Use either setup to fill that hero's equipment, Arcana and common skill for the draft. The Gear panel opens so you can make edits. The bot keeps its skill order. **Confirm teams** applies the changes to matches and rematches. Your own saved setups stay separate.

To put any of the other 20 heroes in a bot slot, select the slot and browse the five lane icons above the portraits. Use the arrow keys while a lane icon has focus or tap an icon. Heroes are grouped by their current draft lane. Choosing an unused hero replaces only the selected bot. **Swap sides** trades with an opponent and **Swap lanes** trades with a teammate. The selected slot stays in place. These draft controls use the APK’s lane symbols and hero portraits.

To follow a bot to a new lane, select it and open **Swap lanes**. Choose a teammate from the list to exchange their positions. The selection follows the first bot to its new lane. Default spells adapt to the new lane, while manually chosen spells stay with the hero. Use **Confirm teams** to keep changes or close the panel to discard them.

To trade your own lane while keeping all ten heroes, select an ally in **Team setup** and choose **Swap with me**. Check both resulting lanes and common skills, then select **Swap lanes**. The trade remains provisional until you choose **Confirm teams**. If **Keep lane** is on, it follows your new position for this draft.

You can also press **L** in Hero Selection, then choose a different lane on the map or press **1–5** for Clash, Jungle, Mid, Roaming or Farm. **Confirm lane** uses the lineup shown below the map description, which can change the roster. **Swap with** opens a preview that keeps your teammates. Press **S** to open that preview, **Enter** to accept or **Esc** to cancel. A swap from the map takes effect immediately in this draft. Neither route edits saved Lane Pre-pick choices.

The 12.1.1.10 `Form_HeroSelectNormal` references the same `PanelSwapBranch` as Draft. The popup uses its frame, lane emblems, swap symbol, buttons and 47-frame entrance. The browser adds common skill previews and lets local bots accept directly.

To plan a bot’s skill upgrades, select an ally or opponent and open **Team setup → Gear → Skills**. The icon shows the opening skill. Tap a level and a skill or use Left, Right and Q/E/R. Choose **Use order**, then **Confirm teams**. The plan follows that hero through swaps, Play again and Reuse teams. **Matchup → Skills** previews the resulting unlocks and ranks for levels 1–15. Bot orders leave your personal loadouts unchanged.

Players and bots start with Skill 2 on [Arthur](https://hub-game.com/hok/en/heroes/arthur), [Dian Wei](https://hub-game.com/hok/en/heroes/dian-wei), [Hou Yi](https://hub-game.com/hok/en/heroes/hou-yi), [Kaizer](https://hub-game.com/hok/en/heroes/kaizer), [Lian Po](https://hub-game.com/hok/en/heroes/lian-po), [Luban No.7](https://hub-game.com/hok/en/heroes/luban-no-7), [Wukong](https://hub-game.com/hok/en/heroes/wukong) and [Wuyan](https://hub-game.com/hok/en/heroes/zhong-wuyan). These opening choices follow the published first-skill recommendations. Other heroes start with Skill 1, except Cai Yan assigned to Jungle, who needs Earworm for camp damage.

Level 2 unlocks the other basic skill. The browser uses second-skill priority for [Arthur](https://hokbuild.com/hero/arthur/), [Dian Wei](https://hokbuild.com/hero/dian-wei/), [Garuda](https://hokbuild.com/hero/garuda/), [Hou Yi](https://hokbuild.com/hero/hou-yi/), [Lian Po](https://hokbuild.com/hero/lian-po/), [Wukong](https://hokbuild.com/hero/wukong/) and [Wuyan](https://hokbuild.com/hero/wuyan/). Other heroes prioritize Skill 1 after level 2, except jungle Cai Yan. These upgrade priorities are estimates based on community guides. All recommended plans learn the ultimate at levels 4, 8 and 12. Saved orders take precedence. Choose **Restore recommended** in the skill editor and **Use order** to reset just the skills. The editor, rank previews and matches use the same plan.

To change a bot’s Arcana, select the ally or opponent in **Team setup**, then open **Gear → Arcana**. Choose a preset or mix ten slots of each color. Select **Save** to return to Gear, then **Confirm teams** to apply the draft. Closing Team setup discards unconfirmed edits. The page follows that hero across lane and team swaps. **Matchup** includes its bonuses, and **Play again** and **Reuse teams** keep it. A fresh draft starts bots on recommended pages. Bot edits stay separate from your own saved pages.

Choose **Gear** in Team setup to see the selected bot’s six planned items and total cost before late upgrades. Select an item to inspect its effects, recipe and combination cost. If a bot plans to upgrade it from 20:00 onward, the panel shows the upgraded item and the remaining gold needed. Switch bots, change their spell or swap lanes to update the preview. Choose **Heroes** to return to the roster. The item icons come from the supplied APK. The default builds are browser recommendations. Bots on these builds buy starter components and basic boots first, then finish equipment in the displayed order. They check for affordable recipe components every half second, including during retreat and recall. The Build tab in the scoreboard records what each bot actually spent.

Choose **Gear → Edit gear** under a bot’s name to change its six items. Pick a slot, then select a replacement. **Done** keeps the changes in Team setup, while Escape discards the open editor’s changes. Choose **Confirm teams** to apply them. **Reset → Done** restores the recommended purchase order. A custom plan follows the hero, appears in **Matchup**, and carries over to **Play again** and **Reuse teams** even if the bot never finished buying it.

Custom builds buy components for the chosen items directly. Select the final upgraded item to include a late upgrade. The bot buys its base item first while Pearl of Origin is locked. Jungle equipment requires Smite. Switching away from Smite substitutes a role item in the preview and match.

On the recommended Jungle and Roaming plans, Quick Buy, Auto Buy and the Presets preview follow the same opening purchases as bots. Buy the starter, finish its tier-two upgrade, then get Boots of Speed. Roamers complete their [aura item](https://crypto-monsters.jp/otom-lingbao/en/guide/roam-core-build/) next. Junglers finish their boots and two core items before upgrading to tier three, following the [jungle item guide](https://crypto-monsters.jp/otom-lingbao/en/guide/jungle-core-build/). The six icons keep the Popular slot order. The purchase hint shows the next step. Preorders take priority and changing the six-item plan restores ordinary recipe order.

With Smite, [Ying](https://hub-game.com/hok/en/heroes/yunying) gets Resistance Boots at 1,400 total gold, Dragon’s Rage at 3,440, Axe of Torment at 5,530 and Rapacious Bite at 6,990. [Wukong](https://hub-game.com/hok/en/heroes/wukong) gets Shadow Boots at 1,400, Eternity Blade at 3,510, Shadow Ripper at 5,550 and Rapacious Bite at 7,010. These totals include components and assume no other spending. The timing of each purchase depends on camp income, assists and kills. [Gao Changgong](https://hub-game.com/hok/en/heroes/prince-of-lanling) builds Calm Boots while [Dian Wei](https://hub-game.com/hok/en/heroes/dian-wei) gets Shadow Boots. Both follow with Axe of Torment. [Kaizer](https://hub-game.com/hok/en/heroes/kaizer) keeps his Flash lane plan when playing without Smite.

At 950 total gold without Arcana, Ying has Relentless Blade and Boots of Speed, moves at 4.1 map units per second and earns 122 gold, 156 XP and one stack from a solo opening golem.

Bots on recommended plans and the default player loadout use the same equipment rules. With Smite, magic heroes including Devara and supports build Runeblade, tanks build Giant’s Grip and physical attackers build Rapacious Bite. Without Smite, roaming marksmen and fighters use Crimson Shadow with Howl and physical items. Tanks leaving Roaming switch to defensive gear. Saved custom builds still take priority for players. Run `node tests/bot-jungle.mjs` to check every hero’s opening camp and first jungle upgrade on both teams.

Bots use the same eleven common skills as the player. Their timing is a browser adaptation. For example, a bot checks shields before using Execute, waits briefly before using Purify during a stun, and uses Disrupt during an active siege.

In Hero Selection, tap the lane beneath the hero name or press **L**. Select a position on the map, preview the four allied picks and confirm the assignment. By default, changing heroes restores their recommended position. Enable **Keep lane** to hold the assignment across hero changes in this draft. Gold lane badges mark recommended heroes at the front of the roster. Tap the Hero Selection heading to browse those heroes or press **/** to search the entire roster. During slow model loads, the stage shows the selected hero’s APK portrait. Explicitly saved common skills and equipment have priority over lane defaults. Jungle defaults to Smite, and Roaming defaults to Heal.

The opening minimap guide follows the terrain to your outer tower or Azure Golem. It fades at 20 seconds for lanes or 30 seconds for Jungle, and clears on arrival or combat. On desktop, press **End** or right-click the gold lane badge on either map to follow the guide. Ctrl-right-click the badge for an attack-move along the same route. Shift-right-click keeps adding individual stops. Press **X** to stop, use movement keys to steer, or press **Backspace** to remove the last queued stop. The shortcut is available while the guide is visible. Touching the minimap still controls the camera. Both bot junglers head to their own Azure Golem before camps spawn unless responding to combat or a signal. These opening choices and timings are browser adaptations. The lane map and markers come from the APK.

Look for the emblem and traveling arrows outside your fountain. They follow the same opening route even while **End** is steering. Reduced motion holds the arrows still. The APK’s `fenluzhiying` prefabs supply the Clash, Mid and Farm emblems, arrow meshes, particle speeds and color curves. Clash emits one arrow per second. Mid and Farm emit two. Jungle and Roaming use their own branch badges with the Farm effect. The browser positions the emblems clear of the crystal and places the rotating rings on the ground. Detached textures were matched visually. The Clash arrow uses the mesh silhouette because its noise texture is unresolved.

## Draft

To see the match confirmation screen, enable **Settings → Battle → 5v5 match confirmation** in the lobby. It applies to **Start Battle** and **Draft**. The nine bots are ready immediately. Tap **Confirm** or press **Enter** within 30 seconds. Cancel, press **Escape** or wait for the timer to return to the lobby. Lane assignment runs only after confirmation. The setting defaults to off so quick selection remains available.

The browser uses the supplied 12.1.1.10 APK’s `Form_MatchingConfirmBox` timer and entrance tracks, `NormalRoot` slot coordinates, matching atlas, map, team strips and button. The entrance omits the transparent lead-in. Portrait screens stack the teams around the map. Pixel streams were matched visually.

Choose **Draft** beside Hero’s Gorge or press **D** for a match with nine bots. **Start Battle** still opens quick selection. In Draft, choose a portrait and an allied slot, switch first pick if desired, then select **Show pick**. Lane Pre-pick keeps your assigned position. Otherwise the hero you show sets your lane. Both teams ban three heroes. Choose one allied ban and let the bots handle the other five. If the enemy takes your hero, pick a replacement.

Before bans, tap **Want to play** or press **P** to save up to three heroes in order. Filter by lane and tap a hero. To change a slot, select its portrait above the grid and choose a replacement. Choosing a hero already on your list swaps the two. Tap the small cross to remove a hero. **Confirm** saves the list in this browser. **Most played** returns to automatic choices from the last 20 local match reports, with ties settled by most recent play.

The first saved hero opens the next Draft unless Lane Pre-pick sets your starting hero. Tap any available shortcut portrait to change your selection. Allies avoid banning your list where possible. If your chosen hero becomes unavailable, your turn starts with the first available backup for your lane or an ordinary lane recommendation. You can change it before locking in.

The three slots, portrait frames, remove buttons, selected tab and selection borders come from `Form_ChooseHeroMostUsed` and its common atlas in 12.1.1.10. The detached atlas pixels are visually matched. The [official description of preferred heroes](https://www.taptap.cn/moment/15226698131833215) informed the automatic and manual choices. The report window, keyboard controls, local bot decisions and priority rules are browser adaptations.

Before **Show pick**, open **Ban presets** or press **B**. Save up to three heroes in order. During bans, tap a shortcut to select a hero and confirm with **Ban**. Your shown hero is locked. **Use first available on timeout** is off by default. If enabled, the first preset outside your shown hero and preferred list becomes the fallback. The footer names that hero. A manual selection takes priority. Without an eligible preset or a manual choice, a bot chooses as usual. Remove all three and confirm to clear the list.

The controls come from `Form_Presetting_BanHero` and the compact `BanHeroList` in 12.1.1.10. The editor fits three 100-unit cells in a 312-unit strip. The browser uses that capacity and a horizontal shortcut row on small screens. The opt-in priority rule is a local adaptation of [smart bans](https://m-ali.gamer.dog/news/240103/207797.html).

During bans, select a hero and choose **Ask to ban** to send a request to an ally. You can still use your own ban. Tap your slot to cancel, or select another hero and choose **Replace request**. An allied bot honors your request if the hero is still available and at least two heroes would remain for that lane.

Tap an ally’s red request or press their slot number to preview **Help ban**. Confirm to use your ban on that hero. Tap the same slot again or press **Esc** to go back. The clock keeps running and the footer shows what will happen at expiry. A preview alone never changes your timeout choice.

The buttons and chat bubbles come from `Form_SelectChat_BanPick` in 12.1.1.10. The [official draft notes](https://www.taptap.cn/moment/15226698131833215) describe Help Ban. The browser adds a confirmation step and two local bot requests based on allied lanes.

Use the lane tabs or tap the heart to filter by favorites saved in **Heroes**. Tap **Find** to search by name within those filters. A single match shows the hero’s role, lane, skills and availability. Tap the portrait or use **Select** for the first available result. Confirm your ban or pick separately. The draft clock keeps running during search. Typing alone never selects a hero at expiry.

**Ask for pick** lets an earlier ally secure your selected hero. Tap the hand icon or press **H** before bans or while waiting for a pick. Tap again to cancel. The first eligible allied bot accepts on its turn. Choosing a different hero, a ban or an enemy pick can clear the request. **Skip to pick** advances through the same turns, including any pending request.

On your turn, tap an ally marked **Help pick** or press their slot number to preview their request. Confirm with **Help pick** to lock their hero and take their later slot. Both players keep their lanes. Tap the same ally again or press **Esc** to cancel. The clock continues during the preview. If it expires, you lock your own selection.

The hand icon and portrait strip come from `Form_HeroSelectBanPick` and `leftTeamListElement` in 12.1.1.10. Player accounts describe [requests across pick rotations](https://www.reddit.com/r/honorofkings/comments/1em4yiq/) and [trading pick order](https://www.reddit.com/r/honorofkings/comments/1kb4s9s/). The browser adds pre-ban queuing and confirmation. Bots request available heroes for their assigned lanes and leave your intended and currently selected heroes alone when requesting.

Select **Lock in**, then **Finish picks** to advance to the completed lineup. Drag the 3D model to rotate it. Inspect skills, choose equipment, Arcana and a common skill, or compare both teams in **Matchup**. **Start battle** loads those ten picks at the selected AI difficulty.

In **Final preparations**, select an ally to preview a trade. **Heroes** exchanges the two heroes and keeps each player's lane. **Lanes** keeps both heroes and exchanges their assignments for this match. The preview shows both resulting positions, your hero's skills and the common skill you’ll enter battle with. A saved common skill takes precedence over the new lane’s default. Choose **Swap heroes** or **Swap lanes** to confirm, or **Cancel** to keep the current lineup. Your saved Lane Pre-pick stays unchanged.

The trade preview combines the 12.1.1.10 `PanelSwapHero` and `PanelSwapBranch` controls. The seven sprites use the hero selection atlas. Both panels reference the same 47-frame `PanelSwapHero_Display` fade at 60 fps. Low graphics and reduced motion skip the fade.

| Desktop input | Draft action |
| --- | --- |
| J | Team chat and request history |
| Arrow keys | Select a hero, or rotate a focused model with left and right |
| Space | Preview the next attack in Final preparations when the model or confirmation button has focus |
| / | Search the draft. Enter selects the first available match. Esc closes search |
| P | Edit preferred heroes before bans. Choose a slot with 1–3, move with the arrows, press Enter to assign or Delete to remove. Ctrl + Enter saves. |
| B before bans | Edit ban presets with the same slot controls |
| Q, W, E | Select a ban preset during bans or a preferred hero during planning and picks |
| 1–5 | Select your slot before bans, preview Help Ban or Help Pick, or select an ally to trade after picks |
| H during bans | Ask an ally to ban the selected hero or replace your request. Press your slot number to cancel. |
| H | Request or cancel an early pick before bans or while waiting |
| H, L | Preview a hero or lane swap with the selected ally |
| F | Change which team picks first before bans |
| Enter | Confirm a selection or advance bot turns |
| B, G, A, S | Equipment, common skill, Arcana, Matchup |
| Esc | Cancel a Help Ban or Help Pick preview or trade, or return to the lobby |

The [draft guide](https://crypto-monsters.jp/otom-lingbao/en/guide/draft-mode/) describes sharing intent, banning before picks, the blue team's opening pick, the red team's pair and the three bans per team in Peak Tournament. This local mode allows one human ban from any slot, with no rank or proficiency requirement. The browser uses 20 seconds for a ban and 30 for a pick. At expiry it uses the selection or a bot suggestion. A hidden tab pauses the clock. Bots take 950 ms per pick and accept trades immediately. Bot bans leave two natural choices per lane in the 21-hero roster.

After the bans, the draft shows the enemy’s three choices above the three allied bans. Tap the portraits or press Enter to continue. **Skip to pick** also advances the bot turns. Your pick clock starts after the reveal. Reduced motion goes straight to the grid, with the six bans still visible above the team slots.

During final preparations, the hero portrait stays visible until the first animated pose has rendered. If the model fails to load, the portrait stays in place and you can still trade.

Tap the model or sword in **Final preparations** to cycle through the selected hero’s basic attacks. This works while previewing an ally for a trade. A drag rotates the hero without attacking. The first tap loads the preview effects on demand. Switching heroes resets the sequence and discards delayed requests. The platform in the APK’s draft background follows the projected ground. Reduced motion keeps the camera steady.

The browser uses 15 draft sprites and seven animation clips from the supplied APK. The extractor checks the animation components on Form_HeroSelectBanPick, PanelCenter, Timer and Tips. The team panels and headings follow 60 fps curves. The 30 fps ban display uses the three-portrait layout of pnl_BanHeroDisplay, including its lock icons and title lines. The browser adds hero names and a one-second hold between the two clips. The side animations move inside stationary tap targets on wide screens. The atlas texture match is provisional.

## Common skills

Choose Flash, Smite, Heal, Execute, Sprint, Stun, Frenzy, Intimidate, Disrupt, Purify or Teleport. The draft recommends Smite for Jungle, Heal for Roaming and Flash otherwise. Your selections are saved per hero on this device.

In Hero Selection, tap the common skill or press **G**. Hover or use the arrow keys to inspect a skill. On touchscreens, hold its icon for a moment. The nameplate marks the equipped skill. The ring follows the skill you’re inspecting. Tap the preview or press **Space** with a skill focused to play or stop the demonstration. Tap a skill or press **Enter** to equip it. Use the back arrow or **Esc** to leave your choice unchanged.

In **Team setup**, **Choose opponent** and **Change hero**, tap the skill icon beside the dropdown or press **Shift+G** to open the same grid. The dropdown still works for quick changes. In Team setup the choice applies to the selected bot. In Practice it applies to your hero.

In battle, press **G** or tap the spell button. Drag Flash to aim. See [common skills and movement](controls.md#common-skills-and-movement).

Timing and effects use the [global skill descriptions](https://zilliongamer.com/honor-of-kings/c/wiki/honor-of-kings-common-skills-list), [common skills reference](https://liquipedia.net/honorofkings/Common_Skills) and [Tencent skill data](https://pvp.qq.com/web201605/js/summoner.json). Ranges, control resistance coverage and target priority are approximate. Disrupt selects the closest structure. Nine common skills have matched sound clips. Disrupt and Teleport have no dedicated sound clips.

The grid uses the supplied APK’s `Form_AddedSkill`, including its selection ring, nameplate, play button, description panel and 60 Hz entrance and exit tracks. The desktop layout keeps the original 896 to 384 panel split. Narrow screens use four columns and place the details below. Reduced motion skips the transitions. Playback always requires a tap, click or keypress. Only the requested animation downloads.

`tools/field.py` calls `tools/added_skill.py` to export the menu. Heal uses the APK’s 420 × 240 still. The other stills and all 11 animations come from the browser practice match. With Playwright, Chrome and Pillow installed, run `node tools/record-spells.cjs` to record them again or `node tools/record-spells.cjs smite heal` to update specific skills. The recorder runs the game at 30 ticks per second and saves every second frame. It uses `.work/env/bin/python` unless you set `PYTHON`.

## Match entry and hero cards

If you change heroes, opponents or spells while the Confirm button says **Loading…**, confirm the new selection to start. Once the battlefield loads, use **Back to heroes** to leave or **Retry** to [recover from a failed download](rendering.md#graphics-recovery-and-retry).

Team view shares the solo preview canvas. It loads up to two poses at a time and keeps each portrait visible until the model is ready. The browser fits the idle poses to five columns in landscape and two rows in portrait. These positions and the keyboard controls are browser adaptations. The 60 Hz movement and fade tracks come from `FiveHeroState_Anim`, `SingleHeroState_Anim`, the lane emblem and `PanelCenter_FadeIn` on the 12.1.1.10 selection form. Eco and reduced motion skip the transitions.

On wide screens, Hero Selection and the hero library place the roster on the left and teammates or attributes on the right. Tap the arrow beside the list to open the full gallery. Picking a hero there returns keyboard focus to that portrait. Portrait orientation, windows narrower than 540 pixels or 4∶3, and Team view use the bottom strip. The selected hero stays in view across rotation and layout changes.

The APK’s normal draft form gives the list a visible width of 256 units. Its portrait prefab fits two 123 × 138 cells per row with a five-unit gap. The browser scales the 100 × 100 portraits, uses the APK selection frame, and allows extra height for two-line names on phones. The side tab opens the existing searchable gallery. Skill descriptions stay beside the 3D preview so the same controls work with touch, mouse and keyboard.

Hero Selection uses the Confirm button, skill frame, selection ring, arrow and help icon referenced by `Form_HeroSelectNormal` in 12.1.1.10. The preparation row shares the form’s customization button artwork. Team setup uses its exchange icon and the 16 × 16 portrait border. The background of each team slot uses the form’s CampColor mask and its blue and red tints. The browser mirrors this strip for left-aligned portraits. The exporter checks each reference against the owning control and atlas name. Detached pixel streams were matched visually. The browser stretches the center of the button to fit its label and keeps key hints above the selection ring.

All 21 heroes use the APK’s round 100 × 100 portraits in team slots, on the minimap and in the combat HUD. The exporter compares each candidate’s visible pixels against the named 60 × 60 icon inside the package and records the mean RGB error in `sources.json`. Identical duplicate streams count as one match.

Hero Selection shows each ally’s common skill beside their portrait. The loading screen shows both teams with their lane and spell icons. By default, eight heroes use tall portraits from the supplied APK, including Garuda and Devara. For the other 13, the browser frames the APK idle pose around the head bone against a starfield from the same package. WebGL draws one frame per ready model using the battle renderer. The loading camera uses the thinner preview outline, then the same actor returns to its usual outline in battle. On Canvas, the portraits share a 240 × 320 software renderer. Circular icons stay visible while the models load or if the backdrop fails. Portrait screens use horizontal rows to keep names and spells readable. Each card tracks its model, required animation clips and final scene setup, then brightens when ready. The bars measure completed tasks on this device. Your bar is gold and the others match their teams. The player’s proficiency badge uses the APK’s loading pennants. Blue for tiers one through four and red for tier five are visual matches to the detached streams. The bottom bar counts battlefield preparation jobs, including terrain.

On Canvas, the bottom bar tracks the map, HUD and required effects. The match can start while hero cards are still loading. Models that are ready stay in the scene, and a failed early request gets another attempt when the character comes into view. Run `node tests/lineup.cjs` to check individual readiness and spell choices on desktop and touch layouts. Use `CANVAS=1` with either lineup test to exercise the software renderer. The match test holds a hero animation until after play starts and interrupts its first download on the 390 × 844 viewport.

The two Canvas download slots give priority to the allied crystal, towers and the starting team’s models with their Idle and Run clips. While combat clips are loading, these models can already walk, turn and cast shadows. They keep the same skeleton when combat animations become available. Portraits can still appear before the model and movement clips arrive.

Each card shows its own loading percentage in the team color until the spell name replaces it. The percentage colors, portrait shade and gold strip behind your lane come from the APK’s blue and red loading cards.

During 5v5 loading, tap the fist or press **J** once to cheer for your team. Allies join at 15%, 35%, 55% and 75% of battlefield loading. Those thresholds simulate four bot replies. The five-player celebration follows the [team cheer update](https://www.taptap.cn/moment/128967790387266875). It never holds up match entry. Practice skips cheering.

The button states and banner come from the loading atlas. The five portrait positions, 60 Hz fades, light strips, fist burst and banner entrance come from `Form_Loading` and its controller. The detached fist and glow streams are visual matches. Portrait mode moves the row into the header. Eco and reduced motion show the completed row without effects.

When all five cheer, the opening message uses `Form_Battle_Part_SignalTips`, the PunchMass icon, the sliced BlueBg1 background and the 162 samples of `UI_VFX_YS_FivePlayerCheerUp_001`. The fist, glow and message advance with the match clock. The browser adapts the text to English and retains the default hero audio. It keeps the cheer in team messages when a newer call takes its place.

Select any hero card to inspect their spell, base cooldown, Arcana and skills. This browser feature uses the selected pages and spells for each side, even in practice against the same hero. Use **←** and **→** while a skill has focus to cycle through the icons. The **Your skills** and **Enemy skills** buttons beside VS jump straight to your skills and those of your lane or practice opponent. Select the same card or button again or press **Esc** to close. The match starts as soon as the battlefield is ready, even with a panel open.

The APK supplies two 60 Hz card entrances, the shared 30 Hz VS reveal from the normal and Ban/Pick forms, and the skill hint and detail animations. In portrait mode each team moves as a group. Eco quality and reduced motion skip these entrances. The APK points to a downloadable hint image. The browser uses the local icons and descriptions from Hero Selection. Skill details show the opening rank, cooldown with Arcana, mana cost where applicable and effects before enemy defenses. Unlearned skills show the unlock level from that hero’s upgrade plan.
