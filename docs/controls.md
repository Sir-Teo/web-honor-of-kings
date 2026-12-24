# Battle controls

[Play](../README.md) · [Guides](README.md) · [Tests](checks.md#controls)

[Defaults](#default-controls) · [Keyboard](#keyboard-and-mouse) · [Casting](#desktop-casting-modes) · [Routes](#walking-and-queued-routes) · [Skill upgrades](#skill-upgrades) · [Targeting](#aiming-and-targeting) · [Touch layout](#touch-layout-and-joystick) · [Joystick](#movement-joystick) · [Multitouch](#multitouch-and-rotation) · [Camera](#camera) · [Skill aim](#skill-aim) · [Cooldowns](#skill-buttons-and-cooldowns)

## Default controls

Select **How to play** or **?** in the lobby to see your saved bindings.

| Action | Touch | Default keyboard and mouse |
| --- | --- | --- |
| Move | Drag the left wheel | WASD or right-click the ground |
| Basic attack | Hold Attack | Hold Space or left mouse |
| Last hit a minion or attack a monster | Tap the helmet | Z |
| Attack an exposed tower or crystal | Tap the tower | C |
| Lock and attack a hero in range | [Tap a portrait](#target-lock-display) | Click a portrait. L cycles locks, X clears |
| Chase an enemy | Lock and hold Attack | Right-click an enemy |
| Aim a skill | Drag the skill, then release | Hold Q, E or R, aim and release |
| Cancel aim | Release over Cancel | Right-click |
| Upgrade a skill | Tap its + | 1, 2 or 3 |
| Common skill, Recall, Recovery | Tap the matching button | G, F, H |
| Look around | Drag the map or swipe the field | Middle drag or Alt + drag |
| Shop, score, pause | Tap gold, [the score or the gear](#scoreboard-and-settings) | B, Tab, Esc |

## Keyboard and mouse

Select **Match keyboard** in lobby or pause settings to switch between QWERTY and AZERTY. By default, AZERTY uses ZQSD to move, A for the first skill and W to target minions and monsters. Number-row shortcuts work without Shift. The choice is saved locally and applies to matches. Draft previews retain Q/E/R and A opens Arcana. On a Cyrillic, Greek or other non-Latin layout, letter shortcuts use the key at the same position on the selected layout.

Open **Customize match keys** under Match keyboard to swap the twelve letters assigned to movement, three skills, the common skill, Recall, Recovery and the two targeted attacks. The desktop action bar and Controls guide follow the saved assignments. Each keyboard layout has its own reset. Use Save to keep changes in the lobby. Changes in the pause menu apply immediately. The touch joystick and skill wheel keep their positions.

## Skill upgrades

Tap a plus or press **1**, **2** or **3** to spend a point. Gold marks the recommended skill and blue marks other choices. You can tap a plus while steering or aiming. Slide off the plus to cancel. If the rank changes before you lift, the tap won’t spend another point. You can also tap an unlearned skill to learn it. If a skill unlocks during a press, release and press again to cast. A lock means the skill cannot be learned yet.

Under **Settings → Skills**, change **Auto-Add Skill Points** for all heroes. For a single hero, choose their name under **Skill settings for**, then select **On**, **Off** or **Use global**. Save lobby edits before leaving. Changes in the pause menu take effect immediately.

The countdown starts with your first unspent point. After six seconds of match time, the game spends the remaining points according to your plan. Spending one manually restarts the countdown for the rest. Enabling automatic upgrades with points waiting also gives you six seconds. Pausing stops the clock.

Gold segments show learned ranks, up to six for a basic skill and three for an ultimate. A separate blue arc tracks cooldown. Reduced motion keeps the countdown and hides the rotating ring and upgrade arrows.

## Desktop combat

The desktop action bar sits at the bottom center. To steer continuously, hold the right mouse button on open ground and drag at least eight pixels. Release to stop, or press a movement key to take over. Right-click an enemy to pursue until it dies or leaves vision. **X** stops pursuit. Right-click or **Esc** cancels a skill preview.

After a sustained stun, a right-click pursuit expires so your hero won’t automatically run back into danger. This adapts the [post-control attack adjustment](https://blog.tradigame.com/2026/06/12/honor-of-kings-season-15-battlefield-adjustment-update/) to desktop. The browser uses an estimated half-second of continuous stun since the command. A new right-click restarts that timer. Ground movement, held buttons, portrait locks and queued skills remain independent.

When enemies overlap, point at a health bar or its level badge. Right-click to pursue, Shift-click to lock, or press **Space** to attack. The bar and the hero’s body stay clickable where you saw them until the next draw. A respawn invalidates both hit areas.

Hold **Shift + Space** for hero-only basic attacks. The button reads **Heroes** until you release Space. A hero lock takes priority over the cursor, then your target preference applies. Other locks stay saved for ordinary attacks. Chase settings still apply, and splash damage or extra projectiles can hit nearby units.

On the battlefield, you can switch mouse buttons without releasing the first one. Press right while attacking to move, or press left while steering to stop and attack. Releasing the older button keeps the new command active. While dragging a skill from the action bar, press right to cancel without casting or moving. Hold Space instead of left-click to attack while moving with WASD.

Click your portrait or press **F2** to pause on Stats. Press **F2** again from Stats to resume. On a narrow desktop window the portrait hides and the shortcut still works. On touch, use **Pause → Stats**. While Resume or a tab has focus, use **← / →** to switch tabs and **↑ / ↓**, **Page Up / Page Down** or **Home / End** to scroll.

During battle on desktop, hover over **Attack** to see your passive and its current effect. Press **F4** to keep a hovered skill open or start at the passive. Use **←** and **→** to inspect skills while moving. **Esc** or **F4** closes the panel. Attacking, casting or switching to touch also closes it.

Hover over any of the three main skills or its upgrade button for a quarter second to see its rank, cooldown, mana cost where applicable, primary effect and current cast shortcut. If you can spend a skill point, a gold line previews the new rank using your current equipment and buffs. Damage is shown before defenses. Press **1**, **2** or **3** to upgrade. Moving off the button or starting to aim closes the preview. Touch keeps the joystick and skill wheel.

**Settings → Skills → Unaimed touch skills** controls when a touch casts a skill. **On release** is the default. **On press** sends the cast as soon as your finger touches the button and lets another finger aim the next skill immediately. The same cooldowns, mana costs and control restrictions apply. You can still drag Flash or Smite, choose a Teleport destination and aim targeted skills. Keyboard and mouse casting keep their own settings.

The APK’s `SkillSendCmdMode` group orders the two choices as press and release. The browser keeps release as its default and decides which actions need aiming from their targeting rules.

For skills cast on release, hold a skill or common spell still for one second to read its description and current values. Lift to close without casting or upgrading. The hold counts even if you lift before the next frame appears. You can keep steering with your other thumb.

Drag before the second is up to keep aiming. Ying’s charged dash and active recasts keep their release behavior. Turn off **Settings → Skills → Hold to show skill details** to aim indefinitely without dragging. The gesture follows the [regional control setting](https://www.taptap.cn/moment/227582337129382773) and [hold-to-cancel behavior](https://www.233leyuan.com/post-detail/1952550345220317247).

Hover or hold to inspect Gao Changgong’s Shadow or any of the eleven common spells. A short tap still opens the Teleport map. During a Teleport channel the cancel button stays available immediately. Spell details account for the Tranquility passive on Calm Boots, including Execute’s shortened cooldown on a kill and Teleport’s reduced cooldown after using a portal. The cooldown is calculated from the current build. The time remaining follows the original cast even if you swap boots.

Open **Pause → Skills → Ranks** to compare every rank of a skill. On desktop, press the skill’s key on the Skills tab to jump to its table. Press **Backspace** to return. The table follows the [in-match skill progression view](https://www.taptap.cn/moment/521690893435012970). It shows the earliest legal hero level for each rank and holds your current level, gear, Arcana and buffs steady when comparing cooldowns and primary effects. Gao Changgong’s Shadow advances with his ultimate.

On devices with touch and a mouse, move the pointer over the battlefield or press a skill key to bring up desktop controls. Mouse movement leaves an active touch gesture alone. Touching the field restores the mobile controls. Drag from the joystick position to steer on that first touch.

On desktop, choose a skill in **Heroes** or **Hero Selection** and press **D** or click its name. Under **In match**, choose **Key press**, **Release**, **Left click** or **Use global**. Changes save immediately for that hero and skill. The instructions show the actual match key, including custom bindings. The skill viewer continues to use Q, E and R to switch previews. Ying’s charged dash shows the release instructions. Touch devices keep the existing rank table and drag controls.

### Desktop casting modes

Choose the default in lobby or pause settings. Quick cast and click to cast are mutually exclusive.

| Mode | Aim and cast |
| --- | --- |
| On release (default) | Hold **Q**, **E**, **R** or **G** to preview. Release to cast. |
| Keyboard quick cast | Press the key to cast immediately. Hover a visible enemy portrait before pressing a hero skill to aim at that enemy without changing your lock. |
| Desktop click to cast | Press a skill key or click its button, then left-click the field. For a hero skill you can click a visible enemy portrait. Select a different skill to switch or the same skill to cancel. |

Hold **Shift** before a skill key to use release-to-cast once. Mouse drags and touch gestures still cast on release.

Ying’s Cloudchaser charges until release or the three-second limit. At the limit, the dash uses the last direction you aimed before time ran out. To cancel, finish the Cancel hold before the timer expires. If a single browser event includes several moves, the last direction before the deadline wins. Leaving Cancel and returning restarts the hold timer.

For a custom setup, open **Settings → Skills → Skill settings for** and pick a hero. Choose **On keypress**, **On release**, **On click** or **Use global** separately for each ability and common skill. Save changes in the lobby. Pause menu changes apply immediately.

Hold **Ctrl** with the mouse over the battlefield to preview basic attack range and the first target an attack-move would engage now. The preview follows temporary range bonuses and visibility changes, keeps your lock and does not issue an order. Release Ctrl to dismiss it.

Basic attacks and walking use the same distance scale. The [global March 5 adjustments](https://playaware.gg/games/honor-of-kings/wiki/article/server-update-announcement-march-5th) give Hou Yi, Consort Yu and Luban No.7 a reach of 825 points (8.25 map units). Angela, Xiao Qiao, Wang Zhaojun, Cai Yan and Sun Bin use 650 (6.5). Daji and Garuda use 650 based on the corresponding [regional adjustments](https://www.wangyoushe.com/info/Ej6yj) for 妲己 and 嬴政. Garuda can still pierce targets beyond the selected enemy. Daybreak adds 125 points for five seconds.

The same regional update gives towers 890 points (8.9 units) of firing range. A standard marksman needs to enter that ring to attack the tower. Daybreak reaches beyond it. Center distances, tower range and the two regional hero values are estimates for the global 12.1.1.10 build. The crystal retains its own 11-unit range.

Hold **Space** or **Attack** to see basic attack reach. The [brighter arc follows the hero’s facing](https://www.taptap.cn/moment/98570111845140465). With precise attack enabled, drag Attack to select a target. The wider selection circle can reach enemies outside your attack range. A long-range empowered strike can also reach past that selection circle. Aiming a skill hides the attack indicator.

## Aiming and targeting

Hold a skill key or drag a skill button to preview it. A [personal activation pulse](https://www.taptap.cn/moment/98570111845140465) appears for Arthur, Hou Yi, Dian Wei, Wukong and Liu Shan’s first skill, Consort Yu’s second skill, Sprint, Frenzy and Purify. The pulse repeats every two seconds. Reduced motion keeps the base circle still. The browser uses a fixed 3.2-unit visual radius for these buffs. Arthur’s manual dash shows its path instead. A filled area around the hero shows a radial effect’s reach. A hollow ring shows casting range for ground targets and turns red if a required target becomes unavailable.

Both renderers use the full and forward meshes from `Auto_attack_01A_LOD3` and `Auto_attack_01A_LOD4` in 12.1.1.10. Skill previews use `Auto_self_01A`, `Auto_other01A`, `Auto_01A` and `Auto_01Ared`. The exporter checks the particle systems, meshes, materials, texture settings and shader math. The detached 128 px blue and red strips and 32 px highlight are visual matches. The browser assigns previews to skills and scales a 20.2-unit attack diameter to a ten-unit reach.

WebGL samples across each pixel four times to smooth thin edges on small screens. Canvas projects the meshes onto reusable surfaces and approximates the shader’s blend using source-over and additive passes.

**Ctrl + right-click** on the field or either map orders an attack-move. The hero pauses to attack visible enemies and exposed structures in basic attack range, then resumes the route when the way is clear. A locked target in range takes priority. The hero leaves neutral monsters alone unless they are already attacking you. Hold **Ctrl + Shift** while right-clicking to queue an attack-move after your current stop. Amber marks attack-move segments and cyan marks ordinary walks.

Right-click the floating Healing Dew icon to walk directly to the flower. Shift + right-click queues the pickup location. Enemy targeting takes priority where icons overlap. Ctrl + right-click still aims at the terrain.

The APK’s two PVP_16 navigation files share the same ground mesh with 980 vertices and 1,131 triangles. The browser maps 111 metres onto 100 units. It clips the mesh at the map bounds and the upper-left Clash Lane bank to keep heroes on visible ground. This is a static projection. Dynamic obstacle cuts and alternate navigation layers are omitted.

### Walking and queued routes

Right-click either map to walk. **M** opens the large map. **Shift + right-click** on a map or the field adds a stop. The large map shows the remaining count and marks the next stop with the largest circle. **Backspace** removes the last queued stop without interrupting the current walk or attack-move. **Esc** closes the map and keeps you moving. **X** stops the route. WASD takes over immediately.

On touch, the minimap controls the camera and the large map sends team signals. Joystick, keyboard and mouse steering all slide along the same walls.

The dashed route follows walkable terrain. A point within half a map unit of a walkable edge snaps to it. Deeper inside a wall, the game looks back toward the hero or previous stop. Heroes reach the marked point even for small corrections. Time left at a bend or ordinary queued stop carries into the next leg. A queued attack-move checks for enemies before stepping.

Players and bots use A* to find a corridor of connected triangles, then straighten the route through shared edges. For hero movement and the opening lane guide, a second search compares routes around the other ends of walls. Rebuild its index with `node tools/route-index.mjs` after changing the APK ground mesh.

Held attacks and right-click pursuit share this search. When you can attack across a bank, pursuit first looks for a clear path to the edge of attack range. It recalculates that edge as the target moves or bonuses expire. The hero keeps the next bends while the target stays close to its previous position.

`node tests/arena-routes.mjs` checks routes between camps, structures and river objectives at 20, 30 and 60 Hz. Use `node tests/map-walk.cjs` for map sizes and switching to touch. `node tests/movement-input.cjs` compares one second of straight and diagonal travel with equipped movement speed. Chrome exercises the keyboard and both touch orientations. WebKit exercises the keyboard.

Shields follow the protected hero in WebGL and Canvas. Both renderers use the same meshes and animation times. The Canvas fallback composites each visible effect on a shared surface, so shield light can appear in front of a unit that would cover it in WebGL. A blue or red dome shows ordinary protection, gold marks Rescue and violet marks Mist Veil when it is the only remaining barrier. Rescue can break independently of the dome. Outer tower protection fades as it absorbs hits or decays. The browser uses the APK’s Hudun, Jiuyuan and Fangyutahudun meshes and two material animations. The generic shield track is adapted to the available dome, with sizes, colors and light textures selected for the browser.

Hero bars use the 12.1.1.10 APK’s damage sprites to show recent HP loss after shield absorption. Each hit holds for 120 ms and drains over 400 ms. Enemy losses of at least 15% of maximum HP use the heavier damage sprite. Those timings and the threshold are browser estimates. A locked or pursued hero shows current and maximum HP until a status badge takes priority or the target leaves vision. Wukong’s Shroud uses the single-block badge.

The blue ring on Attack tracks the shared interval for basic, minion and tower attacks. It clears when the timer resets. The ring and the empowered attack indicator update on each combat tick. Luban No.7 and Wang Zhaojun gain a basic attack count when the shot leaves their weapon. A stun or loss of vision before release can cancel that shot. A miss after release still counts.

### Attack timing

- **Tap** for one attempt. The browser remembers which target was under the cursor when you pressed. A later cursor move or lock change cannot redirect an earlier swing that was already due.
- **Hold** to repeat. Moving the cursor guides later swings. Starting a skill with a second finger leaves a repeating attack active until you lift the attack finger.
- **Press during recovery** to reserve a swing up to 150 ms early. The browser rounds this window to the next simulation tick. Losing sight or range, starting to aim a skill, getting stunned or pressing **X** cancels the reservation.
- While holding **Attack**, tap **Last Hit** or **Tower** to direct one ready or reserved swing. If both buttons go down together, **Last Hit** or **Tower** takes priority. Release that button and keep holding **Attack** to resume your usual target on the next swing. Pressing **Attack** again after release replaces a reservation.
- Lifting your finger keeps a reserved swing. If the phone interrupts the touch, the game drops that finger’s pending attack. A swing already underway continues.
- Defeat clears held movement, attacks and skill aiming, including when Sage’s Sanctuary revives you. Press again after revival to give a new command. Auto Attack still follows your settings.

The browser processes inputs at 30 simulation ticks per second. When a draw runs late, each action still uses its own tick. An event delivered after its tick runs on the next available one. A quick joystick flick between ticks moves you one step, even just after you lift from a longer drag.

### Slide between attack buttons

To steer and switch targets with two thumbs, enable **Settings → Attack → Slide between attack buttons**. Keep **Minion and tower buttons** on and **Precise Basic Attack** off. The slide option starts off and stays saved if you switch to precision aiming.

Hold **Attack** with one thumb while steering with the other. Slide onto the helmet for a minion or monster, or onto the tower for an exposed structure. A gold rim follows the selected button. Moving through empty space keeps that selection. Slide back to **Attack** to use your hero lock or usual target priority. You can start on any of the three buttons.

Each switch works like a new press. It can redirect a reserved swing during the final 150 ms of recovery. A swing already underway finishes on its original target. A final flick can still switch buttons as you lift your thumb. The game ignores subpixel rounding on release so a stationary lift at the edge keeps the highlighted button.

### Basic Attack Target Priority

Open **Settings → Attack** in the lobby or pause menu. Select the question mark for an example. The same priority applies to basic attacks, attack-move and automatic skill aiming when the same targets qualify.

| Priority | Target in range | Example |
| --- | --- | --- |
| Lowest Health Percentage | Enemy hero with the smallest fraction of HP left | A hero with 500 of 5,000 HP (10%) takes priority over one with 300 of 1,000 (30%). |
| Lowest Absolute Health | Enemy hero with the fewest HP left | The hero with 300 HP takes priority over the one with 500. |
| Nearest Unit | Closest eligible enemy | A minion between you and both heroes can take the hit. |

The two health choices break ties by distance and pick the nearest eligible unit when no enemy hero qualifies. Basic attacks can hit exposed structures. Only Liu Shan’s siege skills include them in automatic skill targeting. Skills skip invulnerable enemies. Direct skills favor heroes and keep their own target restrictions. A ground spell can aim at an enemy just inside the outer edge of its damage circle.

A lock overrides the priority. A precise hero lock still guides skill taps with enemy portraits hidden. Drag a ground spell to choose a different spot. The dedicated minion and tower buttons keep their own filters. **Shift + Space** limits basic attacks to heroes.

The regular and beginner settings panels in APK 12.1.1.10 both select **Lowest Health Percentage**. The browser uses it for new profiles and the former **Prefer heroes** default. It keeps existing percentage, absolute and nearest choices. The tie-breaker and fallback rules are browser decisions.

### Tap enemy health bars

Turn on **Settings → Attack → Tap enemy health bars** to target a nearby hero directly on a touchscreen. This option starts off and works even when enemy portraits are hidden.

Tap an enemy hero’s health bar or level badge to lock on. Your hero attacks once if the target is in reach and the attack is ready or almost ready. You can keep steering with your other thumb. Tap the same bar again to unlock.

If two bars cross, the game follows the hero you first touched. When the browser delays the press, the game checks the last frame it finished drawing before contact. Dragging, holding longer than 350 ms, losing sight of the target or moving out of lock range cancels the tap.

A bar just outside a skill or attack button takes priority over the button’s extra touch area. If the target dies before the tap arrives, the tap won’t fire that skill. Tapping the button itself still uses it.

With **Not Fixed** or **Fix Visual Only**, a bar over open ground in the joystick area accepts a tap. Drag eight pixels from that same spot to steer. The visible joystick keeps priority. Outside the movement area, a swipe still moves the camera when swipe controls are enabled.

### Target Lock Display

**Settings → Battle → Target Lock Display** shows portraits of visible enemy heroes within 16 map units. This browser setting starts on. The blue ring shows remaining health.

| Action | Touch | Desktop |
| --- | --- | --- |
| Lock and attack a hero in range | Tap a portrait | Click a portrait |
| Aim one skill at another hero | Drag the skill to their portrait | Hold the skill key and point at their portrait |
| Clear the lock | Tap the gold portrait again | Click it again or press **X** to stop pursuit too |

A tap orders one basic attack if the enemy is in reach and your swing is ready or within its 150 ms buffer. **Auto basic attack** allows follow-up hits. If the enemy is too far away, the tap only locks them. Hold **Attack** to approach within your chase setting. On desktop, **L** cycles locks without ordering a swing.

On touch, the attack uses the moment you lift your finger. Dragging away from a portrait cancels the tap, even if you slide back. If the enemy disappears during a tap, tap again when they return. Browser toolbar changes keep the portrait under your finger while you tap or aim a skill. When you drag onto **Cancel**, the circle stays put and nearby portraits move clear if the toolbar changes. You can still drag back to a portrait before lifting.

Enemy portraits and **Cancel** stay in place when the portal opens or you earn a Shadow Vanguard summon. In portrait, the Cancel circle sits below kill announcements and assists so you can see where to release a skill. In landscape, the Teleport button or the three lane choices temporarily replace the signal buttons along the right edge.

In landscape views under 310 CSS pixels high, **Cancel** sits above the second skill slot. The upgrade buttons sit to either side so a short swipe from the ultimate can aim into the fight. Swapping skills keeps the upgrade buttons with their new slots.

The gold ring marks the saved lock. A yellow line connects the portrait to its hero on screen. During a skill drag the line follows the cyan portrait instead. Release or cancel to return to the original lock.

If a target disappears, release in the empty slot to cancel or slide to another portrait. New arrivals use free slots during a hold. An enemy appearing under a stationary finger cannot take over the cast. A lock ends when the enemy dies, leaves vision or moves beyond the display radius. A pending swing cannot transfer to a replacement hero or a new life.

On wide touch screens, portraits follow the arc around Attack. Swapping two hero skills or two utility buttons preserves the arc. Smaller screens, desktop, free placements, resized buttons, swaps across rows and Gao Changgong’s Shadow use a row or column.

### Scoreboard and settings

The score opens the [match report](reports.md#scoreboard-and-statistics). The gear pauses play on **Settings**. Choose one gesture for both under **Settings → Battle → Scoreboard/Settings**. It applies to all heroes.

| Gesture | How to open either panel |
| --- | --- |
| Single Tap (default) | Tap once. Holding the score for 200 ms shows a live preview until you lift your finger. |
| Double-tap | Tap the same button twice within 500 ms. A gold line marks the second tap window. |
| Tap and Hold | Keep your finger on the button for 200 ms. The panel stays open after you lift. |

You can use a second finger while steering. Slide off the button before it opens to cancel. Even a fast swipe off and back cancels the tap. The score and gear stay in place when you switch from keyboard or mouse to touch. With the live preview open, slide down to compare stats or back up for equipment. The preview keeps your movement active. Opening either full panel releases held controls.

The live preview stays open when the browser toolbar slides in or out. The score and gear stay in place until you lift your finger. Rotating the phone or switching apps closes the preview. If you use **Tap and Hold**, a browser resize cancels a pending hold so it can’t pause the match unexpectedly.

On a keyboard, tap **Tab** for the report or hold it for the live preview. **Esc** opens the pause menu on **Skills** during ordinary play. These shortcuts work with every gesture setting.

The two attack illustrations are referenced by the supplied 12.1.1.10 APK’s `Form_NewbieSettings`. The section highlight and volume controls also use APK textures. The detached pixel streams are visual matches. Section grouping, scrolling and keyboard navigation are browser adaptations.

### Battle information

Open **Settings → Battle → Battle information** before a match or from Pause. Changes made while paused apply when play resumes.

| Option | What you see |
| --- | --- |
| Show Target Info | The current enemy’s portrait, HP, shields and resource bar. The four icons show physical attack, physical defense, magic attack and magic defense, in that order. Aiming Burning Sun Arrow, Shark Cannon or Divine Judgment shows the first visible interceptor. Losing sight of the target clears the panel or reveals the next eligible target. |
| Display FPS | Frames per second beside the match clock. Pausing resets the one-second sample. |
| Show Gold next to avatar | Total gold value including gear for allies and visible enemies. Timers take priority on small portraits. |
| Show Skill Labels | A short effect name on each available hero skill. Ying’s follow-up changes from Spin to Sweep. |
| Skill Cooldown Decimals | Tenths of a second during the last five seconds of a skill or common spell cooldown. |
| Monster Health | Toggle HP numbers over camps. Bars, reset warnings and Smite thresholds remain visible. |
| Highlight vision range | Sharpen the edge of allied sight. Adjust **Fog intensity** on both the field and minimap. |

The browser keeps monster numbers on for existing and new profiles. The APK’s settings prefab opens that slider at Hide. The five-second cutoff, compact skill names and gold placement are browser choices. The APK provides the example images and panel geometry.

### Precise basic attacks

Open **Settings → Attack → Precise Basic Attack** in the lobby or while paused. The default is **Off**, which attacks on press. **Precise** places a crosshair on the ground. It snaps to the highlighted enemy and turns red over empty ground. **Fan-shaped** selects the enemy closest to the center line of a 90° fan. Drag Attack to aim, then release on gold to lock. Release on red to clear the lock. You can keep steering with another finger.

| Casting Method | First attack |
| --- | --- |
| Lift to Cast | Release to attack. A drag can select your target before the first strike. |
| Tap to Cast | Press to attack the default target. A drag changes the lock for the next strike. |
| Adaptive Cast | A quick drag aims first. Hold still to start repeating attacks. The delay adapts to completed swipes during this match. |

While aiming **Attack**, you can tap **Last Hit** or **Tower** with another finger. The swing uses the usual 150 ms recovery buffer. Your crosshair stays on its target and a second ring marks the unit receiving the swing. Keep steering normally. While the precision wheel is active, the hero won’t chase an out-of-range target.

If you aim a skill first, you can still press Attack with another finger. The skill keeps the wheel. Attack follows your casting method and uses your current lock or normal targeting. To change targets with a drag, release both fingers and start a fresh Attack gesture.

If you press Attack first and then aim a skill with another finger, the skill takes the wheel. **Tap to Cast** keeps the first attack, even if you lift before the next frame. A completed flick still sets the target for your next strike. **Adaptive Cast** keeps the original hold delay and treats a quick release as a tap. An unfinished precision drag or a **Lift to Cast** press ends when the skill takes over.

**Basic Attack Buffer Zone** adjusts how far you must drag to aim. Release inside the buffer for smart targeting, even after dragging out and back. A larger value makes unintentional swipes less likely. If a highlighted enemy disappears or respawns, releasing at the same point won’t redirect the hit to a different enemy.

The supplied APK contains the three targeting stops, casting descriptions and a continuous 3–8 buffer slider with a preset of 5. The browser scales that value to the Attack button. The preview is illustrative. Older profiles with precise attacks enabled use Precise and Adaptive Cast. The adaptive delay starts at 140 ms. Each completed swipe in the first 300 ms moves the delay a quarter of the way toward the swipe time plus two simulation ticks, bounded to 70–220 ms. The timing, conversion to pixels and default casting method are browser choices.

Both renderers use the APK’s `Sector_90A` prefab, `JD_B2_90B` mesh and `YH_B2_02` atlas for the fan. The browser applies the center-line rule described for directional skills to basic attacks. Ties favor the nearer target. This interpretation and the 16-unit selection reach have not been verified against a running Android client.

On desktop, **Shift-click** to toggle a lock or press **X** to stop attacking and clear it. Both layouts can lock a visible hero, monster, minion or exposed structure within 16 map units. Losing vision, death or leaving that radius clears the lock. Only a hero lock can guide a hero-targeted skill.

WebGL and Canvas mark the current target under its feet. Precision drags and locks take priority over ordinary attacks. A separate ring can show the minion or structure you attack while retaining a hero lock. While you hold Attack, the ring stays on the current victim through melee contact or the final hand release. Moving the cursor changes the next candidate. Choosing a filter that excludes the target, aiming a precision drag or losing vision can replace the marker immediately. A quick tap keeps its marker for 350 ms or through a longer windup. The 350 ms minimum and the conversion to battlefield scale are browser choices. The 14 APK presets cover heroes, minions, ordinary monsters, buff monsters, bosses, towers and crystals in both modes. The two texture masks were matched visually from the APK. The player, shield and spectator rings reuse the normal mask with browser-specific tints.

## Common skills and movement

Press **G** or tap the equipped spell to activate **Sprint**, **Frenzy** or **Purify**. The icon above the battlefield counts down the active effect while the button shows its cooldown. Sprint leaves a trail while walking. Hold its status icon or open Stats to see the current bonus. After five seconds without a hit, Sprint rises from 30% to 50%, Dark Tyrant rises from 10% to 15% and Divine Wind activates on the same tick. These bonuses apply before the movement speed curve. Reduced motion keeps the glow steady and stops Purify’s arcs from spinning.

The browser uses the APK’s Chongci trail and Jinghua arc meshes, Sprint tint animation and Kuangbao material motion. It adapts the latter to move a flare on an APK particle plane. Scale, placement, fades and the choice of existing APK light textures are approximations.

Hold **Execute**, **Stun** or **Intimidate** to see eligible visible targets. Execute marks lethal hits in red. Hold **Disrupt** to see which nearby tower or crystal will be fortified or disabled and for how long. Repeating Disrupt on the same structure within 90 seconds adds one second.

WebGL and Canvas use five meshes and two animation clips from the APK’s ZhanSha, Xuanyun and Ruohua resources. The browser adapts the size, rotation, opacity and material offsets, using APK light textures from other effects.

Disrupt shows a gold shell around a fortified tower or crystal. The structure takes no damage and recharges its next shot twice as fast while the spell lasts. A cooldown that crosses expiry finishes at normal speed. A second cast can extend the protection without replaying the opening flash. A disabled structure stops firing. Both countdowns appear above the health bar if the two effects overlap.

WebGL and Canvas use the two shield meshes, seven emitters and material motion from `fangyutahudun_01` in 12.1.1.10. The browser adapts the emitter timing to the spell duration, samples the spark paths deterministically and uses light textures from other APK effects. The disabled structure shows the APK common skill icon because the detached `ganrao_cpmj_hjj_002` image has no confirmed match. Reduced motion keeps the shell steady and omits the burst and sparks.

Flash travels up to four map units on open ground, the distance walked in one second at 400 movement speed. This estimate uses a [regional Flash measurement](https://www.dvg.cn/news/107134.html) and a [timed walking comparison](https://www.sohu.com/a/500581633_99925413). The exact distance in the global 12.1.1.10 client is unverified. If the destination is blocked, the preview and cast both search back along the aim direction in quarter-unit steps.

**Settings → Skills → Flash direction** has three choices in the order stored in the 12.1.1.10 APK’s `FlashDir` control group. **Movement** follows the joystick or movement keys. **Hero facing** keeps the browser’s default. **Smart targeting** follows a visible locked hero or your targeting preference during a supported windup. It uses Hero facing otherwise. Explicit mouse aim or dragging overrides all three. On desktop, move the cursor off the field for a direction based on the setting and press **G**. On touch, tap Flash while steering.

Try [Consort Yu’s Oak Bolt into Flash](https://news.17173.com/content/11252025/214605438.shtml). Aim across a lane, then drag Flash in a different direction while the bow is charging. The second preview shows the [redirected shot](https://m.hupu.com/bbs/34872536.html) from the reachable landing point. Releasing Flash preserves the charge time. Liu Shan’s Robo Smash previews its rectangle and targets from the landing point. Lu Bu’s Impaling Thrust shifts with Flash and keeps its original heading.

The [S38 notes](https://bbs.4399.cn/thread-view-tid-47445439) list seven smart Flash heroes available here. The browser pairs them with Oak Bolt, Robo Smash, Xiao Qiao’s Blossoming Fan, Daji’s Soul Impact, Luban No.7’s Shark Cannon, Hou Yi’s Burning Sun Arrow and Angela’s Scorching Barrage and Chaos Cinders. Only unreleased shots turn. The individual skill assignments, redirection behavior, timing up to release or contact, and 16-unit search limit are reconstructions. The APK settings prefab verifies the menu choices, but does not give these combat rules.

**Flash** previews the reachable landing point. It can cross a wall if the far side is open. A dim marker under your hero means there is no landing spot in that direction. Releasing there leaves Flash ready. The light at each end uses the APK Shanxian prefab offsets and the arrival clip’s rotation and fade, with visually matched APK light textures. The browser adapts their size and timing.

Hold a skill during crowd control to see the remaining lock time. If a stun ends before a silence, basic attacks become available first. The held skill countdown includes both effects. Cooldown and mana requirements still apply. Purify and other control breaks keep their usual exceptions.

Release a ready skill during a short dash, stun or silence and its button reads **Queued**. For example, try **Q → E** with Wuyan. Shock and Awe starts at the landing point, using your aim at release. Another skill replaces the pending one. Tap Attack, right-click, press **Esc** or **X**, or pause to clear it. Moving the joystick or using WASD keeps it. Losing a selected portrait or its lock drops the cast. The game checks the target, mana and cooldown again before firing. If the action changes while queued, the game drops the input. For example, a queued Spin expires when Ying starts her return. Release Sweep during the return to launch it on landing. Garuda can queue Burst at zero MP while arrows remain.

The [S20 control change](https://www.taptap.cn/moment/30012035009875114) describes discarding a pending skill during hard control longer than half a second. This browser uses a single 0.5-second window for remaining control and the end of movement skills. It leaves immediate combos and control breaks available. This timing is an adaptation.

When a hit costs health, heroes flash white at the edges and then red. The browser samples the APK’s four `RGBCurve_Hurt_Hero` channels over 100 ms. Minions and jungle units use `RGBCurve_Hurt`, and towers and crystals use `RGBCurve_Hurt_Organ`. The hero shaders use the fourth channel to sharpen the edge and square the tinted vertex color before interpolation. The browser applies that response across units, estimates the unit assignments, and approximates linear color addition on Canvas. Hits absorbed by shields and fatal blows skip the flash. The browser spaces flashes on each unit by at least 380 ms, matching its recoil limit. Reduced motion disables them.

Run `node tests/hurt.cjs` to compare pixels with and without a hit across all 21 heroes in WebGL and Canvas on Standard and Eco. The check also verifies that the original pose colors return after the flash.

The health bars use three seven-frame Blood_kongzhi clips from the APK for incoming status badges. Reduced motion shows the settled badge immediately. Stunned minions and jungle monsters show a smaller icon with a duration bar. The browser adapts the icon crop and label timing.

## Touch layout and joystick

Open **Settings → Layout → Customize touch layout** in the lobby or pause menu. Pick a hero or **All heroes**. Portrait and landscape save separately.

| Action | How it works |
| --- | --- |
| Swap skills | Tap a skill, then tap a button with blue arrows. Recall, Recovery and your common skill are eligible too. Tap the first skill again to cancel. Leaving the game cancels a pending swap. |
| Move a control | Drag it to a free spot. Drop it on another control to swap. This works for Attack and the joystick too. |
| Resize or fade | Select the control and adjust **Size** or **Opacity**. Dimming keeps the touch area unchanged. Both settings follow the control when you swap. |
| Use a keyboard | Tab to a control. Use Enter or Space to select a pair. Arrow keys move the focused button. Hold Shift for larger steps. |
| Save | Choose **Apply**, then **Save** in the lobby. In a paused match, **Apply** saves immediately. |

The layout preview and the match use the same spacing on narrow screens. Swapping two skills keeps their positions relative to the other controls when the screen changes size. Free drags use a fraction of the usable screen after cutouts. A dashed outline warns about overlapping controls. Temporary buttons and enemy portraits are outside this check. If a saved swap is incomplete and two skills would share a slot, the game moves the conflicting control back to its own slot. Other swaps and freely dragged positions are preserved.

**Copy to all** replaces individual three-skill layouts with the selected hero’s layout for the current orientation. Confirm the copy, then apply the edit. Gao Changgong has a fourth control for Shadow and keeps a separate layout. **Reset** on an individual hero restores the shared layout. Resetting **All heroes** restores default positions and keeps individual overrides.

The [official layout demo](https://www.youtube.com/watch?v=KBU5EdMkBXM) and [control guide](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) inform the editor. The [APK layout controls](assets.md#touch-layout-editor) supply the tap gesture and exchange artwork. Free dragging, size and opacity limits, the overlap threshold and orientation profiles are browser adaptations.

### Attack buttons and touch areas

The default attack, skill and upgrade positions come from `Form_Battle_Part_SkillBtn`. The editor and live touch HUD share its 95-unit skill sockets, the 132-unit Attack face scaled to 95%, its 4.3-unit artwork offset and the 66-unit minion and tower buttons. Saved layouts retain their own centers and scale. The desktop keyboard dock keeps its own spacing.

The APK defines inner and active radii of 60 and 90 for Attack, 32 and 57 for each auxiliary button, and 50 and 75 for each of the three skills. A direct touch belongs to the visible control. If a finger lands on bare ground inside multiple active circles, the browser chooses the nearest inner edge at press time. This tie-breaking rule is an estimate. Dragging stays with the chosen button unless you enable [sliding between attacks](#slide-between-attack-buttons). Attack darkens on press while the two smaller buttons brighten. The tint changes over 100 ms and the blue ring expands over 300 ms. Reduced motion skips the transition and burst. The two detached ring textures are visual matches and the browser approximates the additive material with screen blending.

The helmet and tower buttons share a cyan highlight. The helmet indicates a predicted last hit. The tower button lights up when an unlocked enemy tower or crystal in range can take damage. You can still be waiting for the next swing. Check the blue ring on Attack for timing. Reduced motion keeps the steady light and skips the four animated layers. Toggle these indicators in **Last-hit, tower and sharing hints**.

Run `.work/env/bin/python tools/attack_buttons.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the regions, colors, particle curves and textures.

### Movement joystick

**Settings → Layout → Movement joystick** has the three stops from the APK’s `JoystickMode` slider. Tap a label, drag the handle or use the arrow keys. The lobby applies changes on Save. Pause applies them immediately.

| Mode | Where to start | What moves |
| --- | --- | --- |
| Not Fixed | On the wheel or nearby open ground | The base appears at your touch and follows when you drag beyond full travel. |
| Fix Visual Only | On the wheel or nearby open ground | The visible base stays put. Steering starts at your touch and the hidden center follows the same way. |
| Fully Fixed | On the wheel | Steering uses the center of the visible wheel. |

The browser keeps Fully Fixed as its default. Older Follow settings map to Not Fixed. Moving the wheel in the layout editor also moves the starting area for both floating modes. The game uses the touch region from `Form_Battle_Part_Joystick`, roughly 44% of the screen width and 65% of the height from the lower left. Visible controls take priority. The browser fits this region inside the safe area and uses compact spacing in portrait.

At 1136 × 640 the movement wheel is 240 units across, with a 90-unit thumb and 80 units of travel. The base mirrors a quarter sprite. The heading light mirrors a half sprite and turns with your drag. The browser uses the prefab’s 60% fade value at rest and carries the floating center when the thumb reaches its visual travel limit. The thumb and light follow screen coordinates while the movement direction accounts for the tilt of the map.

Run `.work/env/bin/python tools/joystick.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the control settings, English mode labels, movement, camera and attack panels, and their atlas sprites. The detached texture streams were matched visually.

Touch matches start with the joystick on the left and attacks and skills on the right. Hold a skill still to preview automatic targeting. The indicator tracks moving targets until release. Drag to aim manually, or release over Cancel to stop casting. Hold Attack for repeated basic attacks. On hybrid devices, using the other input layout clears pending movement and aim.

When the browser sends several finger movements together, the game uses their timestamps to follow quick turns and slides between attack buttons. A swipe off a health bar, skill upgrade or Quick Buy button and back still cancels the tap.

Diagonal joystick and skill drags follow the direction on screen. The controls account for the camera tilt while keeping movement speed and cast distance in map units. WASD follows the map axes, so W + D follows mid lane.

All three joystick modes use the [Season 15 movement adjustment](https://www.memuplay.com/blog/honor-of-kings-s15-the-grand-venture-everything-you-need-to-know.html). A centered touch starts neutral. Once dragging, even a one-pixel turn selects a direction, and releasing the stick stops movement.

### Multitouch and rotation

You can steer, aim a skill and attack with three fingers. The skill keeps its aim until release, including when [Precise Basic Attack](#precise-basic-attacks) is enabled. The separate minion and tower buttons stay available during skill aim.

Keep a thumb on the stick and tap Recovery or Gao Changgong’s Shadow with another finger. For Recall or Teleport, return the stick to center first because movement interrupts the channel. The Teleport map waits for you to stop steering and release Attack before starting a channel. Tap the destination again when ready. These taps work with skill descriptions on or off. Sliding away and back cancels a tap on these controls, a quick purchase or a skill upgrade.

When the browser toolbar moves or the phone’s safe area changes, finish your gesture normally. The next gesture uses the new layout.

| While you’re holding… | What stays in place |
| --- | --- |
| Movement, aim or Attack | The joystick, Cancel circle and camera controls stay under your fingers. You can keep steering, aiming and attacking. |
| Recovery, Recall, equipment skills, Shadow, Teleport or a skill upgrade | The button stays in place until you release it. |
| Quick Buy | Both offers stay in place until the last finger lifts. |
| The minimap or a team signal | The map stays in place until the last finger using it lifts. |

If the game buys an item or upgrades a skill automatically during a tap, releasing the button won’t spend gold or a skill point twice.

**Rotating your phone cancels held touches.** The game loads the saved layout for the new orientation. Lift your fingers and touch again to resume. Releasing an old touch won’t buy an item or activate a button.

## Camera

Choose **Settings → Layout → Camera movement** in the lobby or pause menu. The default is **Swipe**. You can keep moving or attacking while you look around.

| Option | How to use it |
| --- | --- |
| Swipe | Drag the field with a free finger. The view follows your hero until the drag begins. Release to resume tracking. |
| Dynamic sensitivity | Swipe slowly to inspect a small area or quickly to move farther. |
| Camera shift button | Drag the camera icon to keep looking ahead while your hero moves. Tap it to center the view. |
| Wheel | Touch open ground in the upper right. Push the thumb toward the rim to pan continuously. Pull it inward to stop or release to return. |
| Off | Disable field drags and edge scrolling. The minimap, teammate views and arrow keys remain available. |

**Camera sensitivity** runs from 0% (Slow) to 100% (Fast). Tap the track, drag the thumb or use the arrow keys for one percentage point at a time. With dynamic sensitivity off, 50% keeps the terrain under your finger. The browser maps existing Slow, Normal and Fast preferences to 0%, 50% and 100%, preserving their 0.65×, 1× and 1.65× speeds. Turning movement off keeps the saved speed.

In **Settings → Skills**, enable **Follow skill aim** to look farther along a long shot. The camera responds to touch aim on the same frame as the indicator. Short placements already in view keep your chosen camera shift. Casting or cancelling returns to that shift. A manual view takes priority.

On desktop, use the middle mouse button or **Alt + left drag**. Click **Follow** beside the minimap or press backquote to toggle **Free** mode. Free mode keeps the view where you drag or click the minimap. Pan with arrow keys or move the mouse to a screen edge. Hold a teammate shortcut to peek, then release to return. **Home**, death or switching to touch restores Follow mode.

The APK’s `Form_Battle_Part_CameraMove` supplies the 349 × 260 input region, 145-unit wheel, 49-unit thumb and 47/50 response and travel radii. The camera button uses a 48-unit icon and a 180-unit backdrop. Its touch area expands on small screens. The lobby and pause menu ask for confirmation before switching between Wheel and incompatible options, as described by the APK’s English messages.

The main camera stores a movement rate of 20 and an edge hover offset of 10. The browser interprets these as scene units per second and CSS pixels. At 50%, full wheel and keyboard input cover about 18 map units per second (20 ÷ 1.11), including diagonal movement. Each wheel direction contributes only for the time it was held. The sensitivity curve, shift limits and portrait framing are browser estimates. The [camera shift notes](https://www.taptap.cn/moment/98570111845140465) and [swipe update](https://www.taptap.cn/moment/128967790387266875) describe the Chinese edition.

## Skill aim

**Settings → Skills → Skill Buffer Zone** controls how far you must swipe to aim manually. Drag back to the center before lifting to use smart targeting again. If you press near the rim of a fixed wheel, lifting near that first contact also counts as a tap. Try it under **Try touch aiming** without spending mana.

The APK’s English help describes the release rule. Its buffer demonstration uses the same point and circle on the Attack button and three skills. The browser uses separate preferences for skills and attacks. Both use the panel’s 3–8 scale and start at 5. A skill value of 5 corresponds to 10 CSS pixels here. The APK does not establish a separate numeric scale for skills.

**Precise Skill Indicator** changes Daji’s second skill and Consort Yu’s ultimate. A tap still follows your targeting preference. A portrait selection takes priority over a drag.

| Indicator | What a drag does |
| --- | --- |
| Fan-shaped | Selects the enemy closest to the center line inside the 90° fan and within casting range. |
| Precise | Selects the enemy nearest the crosshair inside the highlighted strip. Release on a distant enemy to approach and cast. |

The crosshair marks where you aimed. The gold ring shows which enemy will receive the skill. If you hold still and that enemy disappears before release, the cast cancels. A last swipe can still change targets. During a short stun the queued skill keeps the same enemy. It cancels if the enemy dies, disappears or leaves the aimed region before the skill can fire.

Consort Yu requires a hero. Daji can also select a minion or monster. When **Move to cast** appears, releasing queues a pursuit. The skill costs mana and goes on cooldown when it fires. Steer, attack, select another skill, right-click or press Escape to cancel. The order also ends if you lose sight of the target, it dies or it leaves lock range.

The 12.1.1.10 settings list ten heroes for this option. Two are in the browser roster. The browser uses `aimCenter_new` mesh dimensions for the 6.435-unit strip and 0.645-unit cursor radius, and the 16-unit lock range as a pursuit limit. The exact runtime scaling and pursuit rules remain unverified. Enable **Follow skill aim** to move the view along the indicator.

Hold **Q** or **E** with Lu Bu, or drag the corresponding skill on touch. The browser widens the supplied JD_B2_180 mesh to match the 200° sweep and uses the APK line guide for Souleater. Both turn with the aim direction. During an Impaling Thrust windup, aim Flash to see the same swing at the predicted landing, including any adjustment for walls. Liu Shan’s Robo Smash uses the APK line guide to show its rectangular damage area. The artwork assignment is an estimate. The action record supplies the dimensions and offset for the preview, target highlights and strike.

When you drag Arthur’s or Dian Wei’s ultimate, the gold ring marks the enemy selected for the jump. Release without moving to keep the last marked enemy, even if another unit crosses the landing point before the next frame. A final swipe can pick a different enemy. Return to the center of the wheel for normal tap targeting. If the marked enemy dies, disappears or leaves reach before launch, the cast cancels without spending mana or starting the cooldown.

Circular spells and cones appear beneath the characters. Arthur’s ultimate follows the targeted enemy, while Dian Wei’s marks the point where his leap stops. Wang Zhaojun’s shield burst stays centered on her when she moves the storm. For Wuyan and Hou Yi the inner circle follows the outer one.

The [APK checks](assets.md#check-against-the-apk) cover the `Circle_01A` LOD3 and LOD4 prefabs, `Sector_90A`, `Sector_120A` and `Sector_180` in 12.1.1.10. The exporter projects their UVs, vertex alpha and original emitter sizes once. The detached ASTC sheet is a visual match to `YH_B2_02`. Both renderers scale the outer rim to the hit radius. WebGL uses depth-tested planes and Canvas draws the same projections before the characters. The browser sets the ground height and relative opacity.

### Long-range shots

For Hou Yi’s **Burning Sun Arrow** or Luban No.7’s **Shark Cannon**, hold the minimap with one finger to look ahead and drag the skill wheel with another to aim. Either finger can touch down first. Move the minimap finger to scout without steering the shot. Lift the skill finger to fire. Lifting the map finger first returns the camera and keeps your aim.

**Settings → Skills → Minimap Aiming** offers two responses for these shots. The APK’s English help and [regional aiming notes](https://www.hiwifi.com/news/shouyou/198541.html) describe the two-finger gesture.

- **New Version** is the browser default. Small adjustments turn the shot by about a third of your thumb’s change in direction. A 15° turn restores direct steering. Return to the center buffer to reset.
- **Old Version** follows the skill thumb directly. Single-finger aim and mouse controls also use direct steering.

The browser estimates this curve. The APK supplies the labels and recommended skills. Neither mode locks onto a target.

With a mouse, hold **R** for Hou Yi or **E** for Luban. Point at the field or minimap. Your shot stays aimed at that spot as you move. Press-to-cast and click-to-cast also work on the minimap. Right-click to cancel.

The field and minimap show the same path to the map boundary or first visible interception. The minimap line turns red on a predicted hit. A yellow ring highlights the target portrait. A white circle on the minimap and a blue circle on the field show the blast radius. The preview accounts for Shark Cannon’s close knockback. Moving targets can dodge and hidden heroes can intercept the shot.

**Long-range aim view** opens a second live view when a visible enemy is near the shot line outside your main view. On touch screens, the view leaves space for effect timers even as they expire. It can move to make room for a team vote while **Cancel** stays in place. Pan to bring the enemy on screen and the inset closes. It also closes when you lose sight, aim more than five units off target or stop aiming. The browser estimates the five-unit margin and 16-unit viewing window. The inset uses the same fog, actors and camera lens as the field. Toggle it in **Settings → Skills**. See the [regional inset update](https://www.taptap.cn/moment/719665013786150083) and [browser checks](testing.md).

For Luban’s [Air Support](https://hub-game.com/hok/en/heroes/luban-no-7), aim **R** on the field or minimap, or drag the third skill on touch. The field and map show the first and final scouting areas. The five-unit vision circle moves from 1.5 to 22.5 units ahead over 14 seconds. The allied minimap shows the remaining route and Luban’s status strip counts down the time.

### Skill direction and touch controls

Press **F4** and use the arrow keys, or open **Pause → Skills**, to see what the next press does. Spin, Sweep, Burst and Stop cost no extra mana. Burst shows the arrows left and their damage when the volley began. Devara’s free cast spends 6 Resolve and leaves the original cooldown running. The **Ranks** button still compares the underlying skill.

**Settings → Skills → Dash direction** controls the default heading of directional moves. **Enemy target** assists toward a visible enemy. **Movement** follows the stick or movement keys when you tap. With no movement input, normal targeting applies. Manual aim and portrait selection take priority.

When you lift both thumbs together, a held dash or Flash set to **Movement** keeps the last stick direction. This also works with movement keys. If you let go of the stick and wait for the preview to change, the new preview applies. A fresh tap after releasing the stick uses normal targeting. A queued dash keeps your heading at release even if you turn while stunned.

**No target on tap** controls Lu Bu’s and Lian Po’s placement ultimates when no enemy is available. **Cancel cast** preserves mana and cooldown. **Farthest point** jumps along the movement direction or, at rest, the hero’s facing. A manual placement overrides this setting. The APK describes this rule under `SkillNoTargetUse`. Applying it to these two ground-targeted jumps and defaulting to **Farthest point** are browser choices. A queued jump checks for targets again when it fires. If the field is still empty, it uses the direction you held at release.

The APK’s blue aim circle marks the expected endpoint for Arthur’s directed rush, Lian Po’s ram, Wuyan’s dash, Devara’s lightning dash, Gao’s strike, Wukong’s vault and both of Ying’s directional rushes. For Ying’s ultimate it marks the outward tip before her return. For Wukong a gold ring marks the first visible unit in his path. Hidden units can still intercept him after release. The marker assumes an uninterrupted cast and current enemy positions.

Enable [Movement collision warning](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) in **Settings → Skills** to see the APK’s red danger marker at a blocked destination. The blue indicator stays at the predicted landing. The option starts off. The browser compares the two endpoints within 0.1 map units, so a successful wall crossing leaves the warning clear. The check covers the eight directional moves above, Flash and Lu Bu’s ultimate. Visible enemies that trigger Wukong’s vault take priority. The marker and tolerance are browser choices. Run `node --test tests/dash.test.js` and `node tests/collision.cjs` to compare previews and casts.

**Settings → Skills → Touch skill aim** adjusts the wheel for skills and common spells. Quick reaches full distance with a shorter swipe. Normal retains the initial drag distance. Precise uses a larger wheel for fine placement, as described in the [aim sensitivity guide](https://min.news/en/game/26a9e10c3cbc56cb9a28912343415fad.html). The browser uses 0.78, 1.1 and 1.55 button widths respectively. The wheel and cancel target mirror the quarter sprites from the APK guide atlas.
**Skill wheel position** uses the [two positions](https://jingyan.baidu.com/article/922554469f2359c41648f4f1.html) in both APK settings forms. New profiles start [fixed on the button](https://game.xiaomi.com/viewpoint/1214894602_1687859452384_134). Earlier browser profiles keep **Finger position**, which centers the wheel where you first touch. A hero can inherit the global position while using a custom radius, or vice versa. A large wheel can extend beyond the screen.

In the lobby or pause menu, open **Settings → Skills → Try touch aiming**. Choose Skill 1, Skill 2 or Cancel drag to replay a demonstration. Drag the pictured skill with a finger or mouse to try the current radius and cancellation setting. This panel measures the gesture without casting, spending mana or advancing the match. It uses three 60 fps bootcamp clips and the `TranslationalControl` hand from 12.1.1.10. The browser adapts the hand path and control spacing to the panel, and shows a still frame with reduced motion. The detached atlas streams are visual matches.

In lobby or pause Settings, use **Skill settings for** to choose the global default or an individual hero. Select **Custom** and move the slider to preview the wheel. Its radius ranges from 65% to 175% of the skill button width, a browser tuning choice. A larger wheel gives finer control over placement. Choose **Use global** to remove a hero’s override. Lobby edits wait for Save. Pause edits apply to the next gesture.

Enable **Drag past wheel to cancel** to replace the Cancel target with a dashed outer ring. The space between the two rings casts at full range. Dragging to a visible enemy portrait still takes priority. The outer ring at 135% of the aiming radius is a browser choice. Mouse and keyboard aim are independent of these settings.

**Cancel protection** applies to all heroes. With protection off, release over Cancel or beyond the dashed ring to cancel immediately. If your phone rounds your finger position on release, the game keeps your last aim or Cancel choice for a shift under 0.75 CSS pixels. Returning to the tap buffer still restores smart targeting. With protection on, hold in that zone [until the control turns red](https://www.doyo.cn/news/181967.html), then release to cancel. Release during the gold highlight to cast. Leaving the zone resets the timer. The [game update](https://www.taptap.cn/moment/227582337129382773) describes adjusting the delay. The 0–200 ms range and the 99 ms shortcut come from the APK’s `SkillCancleTimeSlider`. Its serialized position may differ from the live game's default. Browser profiles start with protection off.

Drag out from a skill button to preview its direction or area using the APK indicator textures. Drag distance sets placement for area skills. Keyboard casts use the cursor's world position. Release over Cancel or press Escape while dragging to discard the cast. Line and dash indicators approximate the path, especially when blocked by terrain or for very long range attacks.

## Skill buttons and cooldowns

A press briefly shrinks the icon and rank ring. The touch target, upgrade button and key label stay in place. The gold flash marks the start of a cooldown. A bright rim and brief sparks mark its end. **Reduced motion** disables the press animation and both effects. **Low** graphics skips the end effect.

| Button | What it means |
| --- | --- |
| Number and moving pointer | Time until the skill is ready. [Skill Cooldown Decimals](#battle-information) shows tenths during the last five seconds. |
| **MP** | The skill is ready but costs more mana than you have. |
| **Queued** | Your cast is waiting for a lock or movement to end. The original timer keeps running. |
| Cyan outer ring | Time left to scatter Garuda’s arrows, stop Angela’s beam or recast Ying’s Starburn. The ring resets when Spin changes to Sweep. |
| Blue cooldown ring | Progress since the original cast. A refund advances it immediately. A free recast hides it until the follow-up ends. |
| Lock and level | Gain the indicated level to unlock the skill, then spend a point. |

The common spell, Recovery and active items use the same moving pointer and cooldown effects. The common spell follows **Skill Cooldown Decimals**. Recovery and items show whole seconds. For Starburst, the counter shows the charges left. If both charges are spent, the timer waits for both the next charge and the shared team cooldown. Switching or selling an item clears its effects.

Recall shows channel progress. During Teleport, press **Cancel** to interrupt the channel. Pausing freezes the timers. When a countdown reaches zero, stuns, silence, targeting rules and resource costs still apply.

See [skill art and timing](assets.md#skill-buttons-and-hold-timing) for the APK measurements and [clock checks](testing.md#clock-and-movement-checks) for browser tests.
