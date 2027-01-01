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

Tap a plus or press **1**, **2** or **3** to spend a point. Gold marks the recommended skill and blue marks other choices. You can tap a plus while steering or aiming. Slide off the plus to cancel. If the rank changes before you lift, the tap won’t spend another point. You can also tap an available skill to learn it. Drag away to cancel. If it unlocks during a press, lift and tap again to learn it. If it was learned automatically, tap again to cast.

When you hold a skill on a touch screen, the gold ring names the skill after a quarter second. **Tap to learn** means you have a point to spend. A level number tells you when the skill becomes available. Lift after the details open to close them safely.

Assistive controls can activate a skill, **Attack**, **Last Hit** or **Tower** with a single click. An available skill takes one activation to learn and another to cast. A single attack uses your current lock and targeting settings.

A locked skill shows the earliest level at which you can spend a point on it. Tap the lock or press the skill key to see how much XP you still need. Hold it for one second on touch screens or hover with a mouse to check the first rank and any later level in your plan. Inspecting or learning a skill keeps your current pursuit and queued attacks intact.

On touch screens, hold **+** for one second to compare cooldowns and effects at the current and next ranks. The gold ring fills as you wait. With automatic upgrades on, the prompt names the first skill due for an upgrade. The comparison shows which skills will receive your remaining points and their resulting ranks. For an unlearned skill, read the full first rank in a single panel. For a learned skill, compare each effect across the two columns. **Both ranks** lists shared effects once. Lift after the comparison opens to close it without spending a point, then tap **+** to upgrade. This works with both cast modes when **Hold to show skill details** is on. The automatic upgrade timer keeps running while you read.

In **Pause → Skills → Ranks**, blue highlights the effects that change on an available upgrade. Hold a learned skill in battle to see the current effects and a shorter list of changes for the next rank.

Under **Settings → Skills**, change **Auto-Add Skill Points** for all heroes. For a single hero, choose their name under **Skill settings for**, then select **On**, **Off** or **Use global**. Save lobby edits before leaving. Changes in the pause menu take effect immediately.

The countdown starts with your first unspent point. After six seconds of match time, the game spends the remaining points according to your plan. Spending one manually restarts the countdown for the rest. Enabling automatic upgrades with points waiting also gives you six seconds. Pausing stops the clock.

Gold segments show learned ranks, up to six for a basic skill and three for an ultimate. A separate blue arc tracks cooldown. Reduced motion keeps the countdown and hides the rotating ring and upgrade arrows.

## Desktop combat

The desktop action bar sits at the bottom center. To steer continuously, hold the right mouse button on open ground and drag at least eight pixels. Release to stop, or press a movement key to take over. Right-click an enemy to pursue until it dies or leaves vision. **X** stops pursuit and cancels any portrait or health bar selection still under your finger. Right-click or **Esc** cancels a skill preview.

A dashed line ends where your hero expects to enter attack range. **Walk · ~1.4s** estimates how long it will take to get there. The line updates as the target moves. With **Incoming shot warnings** on, orange marks an approach that enters or crosses an enemy firing circle. Minion cover can change who takes the shot.

Losing sight of an enemy or losing the ability to target them ends a chase even while you’re stunned or winding up an attack. Regaining sight won’t restart it. Right-click the enemy again to pursue. Tapping a movement key or Attack during a short stun also cancels the chase. The same input clears the previous automatic follow-up target. A manual lock stays in place. A brief **Chase stopped** message explains an unexpected stop when no higher-priority message is showing.

After a sustained stun, a right-click pursuit expires so your hero won’t automatically run back into danger. This adapts the [post-control attack adjustment](https://blog.tradigame.com/2026/06/12/honor-of-kings-season-15-battlefield-adjustment-update/) to desktop. The browser uses an estimated half-second of continuous stun since the command. A new right-click restarts that timer. Ground movement, held buttons, portrait locks and queued skills remain independent.

When enemies overlap, point at a health bar or its level badge. Right-click to pursue, Shift-click to lock, or press **Space** to attack. The bar and the hero’s body stay clickable where you saw them until the next draw. A respawn invalidates both hit areas.

Left-click an enemy for one direct attack. A current lock takes priority. If the chosen enemy disappears before the swing, the click won’t hit a different enemy. A right-click on a lost target won’t send you walking to the ground behind it. **Space**, clicks on open ground and later swings while holding the button use your usual targeting rules.

Hold **Shift + Space** for hero-only basic attacks. The button reads **Heroes** until you release Space. A hero lock takes priority over the cursor, then your target preference applies. Other locks stay saved for ordinary attacks. Chase settings still apply, and splash damage or extra projectiles can hit nearby units.

On the battlefield, you can switch mouse buttons without releasing the first one. Press right while attacking to move, or press left while steering to stop and attack. Releasing the older button keeps the new command active. While dragging a skill from the action bar, press right to cancel without casting or moving. Hold Space instead of left-click to attack while moving with WASD.

Click your portrait or press **F2** to pause on Stats. Press **F2** again from Stats to resume. On a narrow desktop window the portrait hides and the shortcut still works. On touch, use **Pause → Stats**. While Resume or a tab has focus, use **← / →** to switch tabs and **↑ / ↓**, **Page Up / Page Down** or **Home / End** to scroll.

During battle on desktop, hover over **Attack** to see your passive and its current effect. Press **F4** to keep a hovered skill open or start at the passive. Use **←** and **→** to inspect skills while moving. **Esc** or **F4** closes the panel. Attacking, casting or switching to touch also closes it.

Hover over any of the three main skills or its upgrade button for a quarter second to see its rank, cooldown, mana cost where applicable, primary effect and current cast shortcut. If you can spend a skill point, a gold line previews the new rank using your current equipment and buffs. Damage is shown before defenses. Press **1**, **2** or **3** to upgrade. Moving off the button or starting to aim closes the preview. Touch keeps the joystick and skill wheel.

**Settings → Skills → Unaimed touch skills** controls when a touch casts a skill. **On release** is the default. **On press** sends the cast as soon as your finger touches the button and lets another finger aim the next skill immediately. The same cooldowns, mana costs and control restrictions apply. You can still drag Flash or Smite, choose a Teleport destination and aim targeted skills. Keyboard and mouse casting keep their own settings.

The APK’s `SkillSendCmdMode` group orders the two choices as press and release. The browser keeps release as its default and decides which actions need aiming from their targeting rules.

For skills cast on release, hold a skill or common spell still for one second to read its description and current values. After a quarter second, **Hold for details** shows your progress if there’s space above the fight. Keep holding until the panel opens, then lift to close without casting or upgrading. The hold counts even if you lift before the next frame appears. You can keep steering with your other thumb.

Drag beyond the skill buffer before the second is up to keep aiming. If a slow frame shows the description first, the game uses the time your finger crossed the buffer. A stationary hold still closes on lift without casting. Ying’s charged dash and active recasts keep their release behavior. Turn off **Settings → Skills → Hold to show skill details** to aim indefinitely without dragging. The gesture follows the [regional control setting](https://www.taptap.cn/moment/227582337129382773) and [hold-to-cancel behavior](https://www.233leyuan.com/post-detail/1952550345220317247).

Hover over **Recall** or **Recovery**, choose them with **F4** and the arrow keys, or hold a button for one second on touch. Lift to close without using it. The same details appear in **Pause → Skills**. During Recall, tapping the button still cancels immediately or lets Wukong board Nimbus Cloud. Turn off **Hold to show skill details** to keep long presses as ordinary taps.

An orange **!** warns that an incoming hit could interrupt the action. The button still works. See [Recall and Recovery](battle.md#spawn-and-recall) for healing estimates and warning limits.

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

Ying’s Cloudchaser charges until release or the three-second limit. If you hold through a cooldown, low mana or silence, charging starts on the first combat tick when the skill is available. Time spent waiting gives no extra range. Full range takes 1.5 seconds of charging. At the limit, the dash uses the last direction you aimed before time ran out. To cancel, finish the Cancel hold before the timer expires. If a single browser event includes several moves, the last direction before the deadline wins. Leaving Cancel and returning restarts the hold timer.

Hold Ying’s **Moonslash (Q)** to check which enemies each cut will reach. **Launch in** counts down to the first cut. **2 hits** means both cuts should connect. The first opens after 0.1s and the second after 0.35s. Each can catch an enemy who enters during its 0.2s window. Only the first can launch. After the first cut, the damage estimate updates to show what the second can still do.

With **Lead moving targets** on, a tap checks both cuts against the runner’s last visible steps. If the first cut launches them, Ying can usually keep her original aim. If they resist the launch, she can turn to catch them on the second cut too. A lock keeps your chosen hero as the priority. Drag to set a direction yourself, or pick a portrait to aim at that hero’s current position.

If a target portrait covers the center of a predicted hit, a small arrow beside the portrait points to the impact spot. The ring stays on the battlefield. You can still tap the portrait to lock on.

When Kaizer dashes, **Moonslash** and **Starburn** check where he’ll be for each hit. A launch can stop his dash. If he resists it, he can keep moving and escape the next hit. Lu Bu can dodge a follow-up by taking off between hits.

Queue **Q** during **Cloudchaser** or Starburn’s return to aim from the landing point. The damage label counts Moonslash alone. The projected health bar also includes pending Cloudchaser damage. If Shroud blocks the first cut, the guide checks whether the second can land after the brief immunity ends.

Hold **Cloudchaser (E)** to see the damage and time to contact for visible enemies. Reach and damage peak at 1.5s. Movement speed keeps increasing until 2s. The small circle marks Ying’s landing. The narrow trail can hit behind her and the wider slash reaches 5 units beyond the landing. Each enemy can be hit once, even where the two areas meet. The slash stays active for 0.2s after Ying stops. With **Lead** enabled, the guide accounts for enemies walking into or out of that area.

**Dash only** means the guide predicts no visible contact. The skill button’s accessible description includes the slow percentage when it applies. An enemy who ignores physical damage can still be slowed. Queue **E** during Starburn’s return to preview the dash from the return point.

With **Lead moving targets** on, tapping Cloudchaser can turn the dash to catch a runner with the trail or the wider slash. The guide checks whether that turn would move you farther into tower range or change which side of a wall you land on. Drag to choose your own direction. A portrait pick or movement-directed dash keeps the heading you chose.

Try **Practice → Targets → Triangle** with **Group aim on tap** on. Hold **E** without dragging. The gold ring marks your priority hero and green rings mark additional hits. Damage labels use the same colors. **+2 heroes** means the dash should hit all three. Lock a hero to keep the dash focused on that target. You can still lead a locked runner.

Hold **Starburn (R)** to see the four-stab area outlined in gold at the landing point. A target in that area can take **×6** hits from the outward pass, four stabs and the return. Outside the gold area, each pass can still hit once. Check the outline again near walls, where the landing can shift.

The countdown switches from **Launch** to **Stab** to **Return** as the skill unfolds. The damage label counts only hits still to come. An early **Spin** cancels the rest. Queue Starburn during Cloudchaser to preview it from the dash landing. With **Lead moving targets** on, the estimate accounts for the slow wearing off while the target is in the air.

Hold **Spin** or **Sweep** to see the opening damage. The label counts burns that land during the opening strike. Enemies can walk out of the fire afterward. When you queue Sweep on the way back, the guide aims from Ying’s landing and checks whether the return will stop a dashing target.

For a custom setup, open **Settings → Skills → Skill settings for** and pick a hero. Choose **On keypress**, **On release**, **On click** or **Use global** separately for each ability and common skill. Save changes in the lobby. Pause menu changes apply immediately.

Hold **Ctrl** with the mouse over the battlefield to preview basic attack range and the first target an attack-move would engage now. The preview follows temporary range bonuses and visibility changes, keeps your lock and does not issue an order. Release Ctrl to dismiss it.

Basic attack range and walking speed use the same distance scale. The APK lists 825 points (8.25 map units) for Hou Yi, Consort Yu and Luban No.7. Angela, Xiao Qiao, Wang Zhaojun, Garuda, Cai Yan and Sun Bin start at 650. Daji and Devara start at 600. Garuda can pierce targets beyond the selected enemy. Daybreak adds 125 points for five seconds.

Wang Zhaojun’s third attack reaches 750 points. Devara’s empowered attack reaches 650, or 800 during Legacy. If the range bonus will expire before a queued attack starts, **Range boost ending** warns that the target may be too far away.

The [PVP_16 tower and skill records](assets.md#combat-action-timings) give towers 890 points (8.9 units) of firing range. A standard marksman needs to enter that ring to attack the tower. Daybreak reaches beyond it. The browser measures distances between centers. The crystal ring uses its 9.3-unit radius. Minions must reach that ring to lift the crystal’s protection.

With Sunpool active, hold or drag **Attack** to see **Sunpool · 0.4s** beside the enemy likely to take the extra hit. The countdown estimates when your attack will connect. The nearest visible enemy within 4 units of the first victim wins the extra hit. A protected enemy can absorb it. With **Lead moving targets** on, the preview follows visible movement through windup and flight. Sunpool follows visible dashes, vaults and Nimbus Cloud with either setting. If the rider flies past a closer enemy before the first hit, the gold ring can switch targets. Garuda and Luban No.7 can trigger Sunpool on a nearer enemy crossing the firing lane. A turn can change the gold ring. Wang Zhaojun’s later icicles can still trigger Sunpool if an earlier one is blocked. Consort Yu’s preview assumes a normal shot until her double shot is guaranteed or fires.

Hold **Space** or **Attack** to see basic attack reach. The [brighter arc follows the hero’s facing](https://www.taptap.cn/moment/98570111845140465). With precise attack enabled, drag Attack to select a target. The wider selection circle can reach enemies outside your attack range. A long-range empowered strike can also reach past that selection circle. Aiming a skill hides the attack indicator.

With **Suppressive Fire** ready on Luban No.7, hold **Attack** to check the firing lane. **Strafe ×3** means all three rounds can reach your target. The count falls as rounds hit or the target moves out of the lane. Rings mark other enemies in the path. Keep walking through the windup to fire just the first round. Moving after a shot interrupts the remaining bursts, and rounds already in flight keep going.

With Garuda, hold **Attack** on a target in range. The circle shows who you can aim at. The blue strip shows where the feather can keep going. **Pierce ×3** means the selected target and two other visible enemies are lined up. Try **Practice → Targets → Line** and watch the strip shift between the three swings.

A homing attack can follow a defender beyond tower range. Look at the tower warning and the **Reflect** estimate before you fire. If Wukong vaults out of tower range before the hit, the tower can stay on your soldier even though the shot connects. Each bolt or icicle checks the distance when it lands. Lian Po can gain Spirit from the first return before a second bolt arrives.

Against a visible **Nimbus Cloud**, both Garuda and Luban No.7 follow the flight in the attack preview even when **Lead moving targets** is off. Watch for **Likely miss** if the rider will fly clear. If a round would interrupt the flight, the Strafe count includes later rounds that could hit at the landing spot.

With **Lead moving targets** on, Garuda’s Pierce count includes visible enemies expected to cross the strip while the feather passes. A filled diamond marks a predicted hit on a moving hero. An open coral diamond marks a likely miss. **Leaving range** means the selected target could move too far away before the next attack starts. Once Garuda begins the swing, the feather keeps its direction. Stepping into the strip just after the tip passes can still get you hit. A single feather only hits you once. The preview updates as enemies move.

## Aiming and targeting

Hold a skill key or drag a skill button to preview it. A [personal activation pulse](https://www.taptap.cn/moment/98570111845140465) appears for Arthur, Hou Yi, Dian Wei, Wukong and Liu Shan’s first skill, Consort Yu’s second skill, Sprint, Frenzy and Purify. The pulse repeats every two seconds. Reduced motion keeps the base circle still. The browser uses a fixed 3.2-unit visual radius for these buffs. Arthur’s manual dash shows its path instead. A filled area around the hero shows a radial effect’s reach. A hollow ring shows casting range for ground targets and turns red if a required target becomes unavailable.

For ground skills, the ring around your hero limits where you can place the center. The impact circle can reach farther. For example, **Afterglow** can land 10 units away and hit an enemy up to 13 units away. **Tremor Smash** lets Lian Po jump up to 5 units before steering. **Tremble, Mortals** lets Lu Bu jump up to 12. Both landing guides move back to open ground if the destination is blocked.

Both renderers use the full and forward meshes from `Auto_attack_01A_LOD3` and `Auto_attack_01A_LOD4` in 12.1.1.10. Skill previews use `Auto_self_01A`, `Auto_other01A`, `Auto_01A` and `Auto_01Ared`. The exporter checks the particle systems, meshes, materials, texture settings and shader math. The detached 128 px blue and red strips and 32 px highlight are visual matches. The browser assigns previews to skills and scales a 20.2-unit attack diameter to a ten-unit reach.

WebGL samples across each pixel four times to smooth thin edges on small screens. Canvas projects the meshes onto reusable surfaces and approximates the shader’s blend using source-over and additive passes.

**Ctrl + right-click** on the field or either map orders an attack-move. The hero pauses to attack visible enemies and exposed structures in basic attack range, then resumes the route when the way is clear. A locked target in range takes priority if your next basic attack can hurt it. The hero leaves neutral monsters alone unless they are already attacking you. Hold **Ctrl + Shift** while right-clicking to queue an attack-move after your current stop. Amber marks attack-move segments and cyan marks ordinary walks.

Attack-move checks for enemies on the last step into each destination, including before a queued walk. If an enemy enters range there, your hero fights at that stop until the enemy falls or leaves range.

Tap the floating Healing Dew icon to walk to the flower. Hold for more than 350 ms to check recovery and sharing, then lift without moving. A drag cancels the tap. On desktop, hover to inspect, then right-click the field or minimap icon to walk directly to the flower. Shift + right-click queues the pickup location. Enemy targeting takes priority where icons overlap. Ctrl + right-click still aims at the terrain.

The APK’s two PVP_16 navigation files share the same ground mesh with 980 vertices and 1,131 triangles. The browser maps 111 metres onto 100 units. It clips the mesh at the map bounds and the upper-left Clash Lane bank to keep heroes on visible ground. This is a static projection. Dynamic obstacle cuts and alternate navigation layers are omitted.

### Walking and queued routes

In a 5v5 match, open **Scoreboard → Objectives** to walk to a river boss or side objective. **Walk ~7s** starts a route around enemy towers and closes the scoreboard. It replaces the current route. **Route** during the respawn countdown plans the same walk from base, with the wait included. Both leave team signals and attacks under your control. If the target disappears or you respawn while holding the button, release it and choose the route again.

The objective name and travel time follow your current stop. The time on **Stop** includes all queued stops. If you arrive early at your last stop, the spawn countdown stays on screen until you take over or the monster appears. Combat notices and team replies take priority.

At the last stop, **Lock & hit** appears for up to five seconds if the monster is visible, in reach and your basic attack is ready or nearly ready. Arriving early starts this window at spawn. Tap the button or press **End** to lock the named monster and request one basic attack. **Unlock** or another press of **End** clears that selection. A walk alone never starts the fight. Steering, replacing the route or selecting a different target dismisses the offer.

After you call **Attack** or **Assemble** on a boss, golem or side objective, look for a teal dotted path on the minimap. The same shortcut can appear when an allied jungler calls for help at a boss. Release movement and aim controls, then tap **Walk** or press **End** to accept. A walk already in progress takes priority. Tap **Stop**, press **X** or steer to take over. [Objective timing](map.md#overlord-tyrant-and-tempest-dragon) explains the estimates.

To join a teammate, send **Protect** from **Scoreboard → Signals** or tap their portrait on the expanded map. Release the movement and aim controls. If a path around enemy towers can get you close before the seven-second call ends, tap **Help** or press **End**. The route follows the teammate and ends within 2.5 units without issuing an attack. If they fall, the call ends or the approach becomes unsafe, the game checks for a safe path to your next queued stop. Use **Stop**, **X** or manual movement to cancel. Send a new call to ask for the shortcut again.

The opening lesson highlights **Walk** when it leads to your lane. If a camp or teammate takes over the shortcut, check the minimap for the lane route.

On touch screens, tap **Walk** by the shop or minimap to follow your opening guide. The button shows your destination and estimated walking time. Before the first hit, the opening guide pauses while a visible enemy hero is less than 12 units away. Junglers stop within basic attack range of the Azure Golem. Watch the [camp countdown](map.md#jungle-camps), then hold **Attack** or **Space** when it appears at 0:30. Roamers join their Farm Lane ally. Drag the joystick to take over, or tap **Stop** at its center. If the guide is still active, you can tap **Walk** again to rejoin it from your current position. On desktop, press **End**.

After you finish an allied jungle pack, look for the next camp beside the shop or in the desktop key list. The gold dotted line on the minimap previews the walk. Tap **Walk** or press **End** to accept. You can ignore the offer and keep playing. See [jungle camps](map.md#jungle-camps) for when this shortcut appears.

Right-click either map to walk. **M** opens the large map. **Shift + right-click** on a map or the field adds a stop. The large map shows the remaining count and marks the next stop with the largest circle. **Backspace** removes the last queued stop without interrupting the current walk or attack-move. **Esc** closes the map and keeps you moving. **X** stops the route. WASD takes over immediately.

Tap **+** or press **M**, then choose **Route**. Select **Walk** or **Attack-move**. Hold the map to preview the path, slide to adjust the destination and lift to start moving. Slide outside the map before lifting to cancel. You can also tap the opening lane badge, a visible Healing Dew flower or a friendly Vision Spirit. The small minimap still controls the camera.

Turn on **Queue** to add several stops. Your hero starts moving as soon as you place the first stop. You can switch between Walk and Attack-move for each leg. **Undo** removes the last waiting stop. **Stop** cancels the route. Holding Undo while adding another stop leaves the new stop alone. A held Stop applies only to the route you pressed it on. **Done** closes the map and keeps the route. Reopening the map always starts on **Team signals**.

On the **Route** tab, a filled **1** marks the next stop in a queue. Solid outlines mark later stops, and a dashed outline previews an addition. Teal means Walk and amber means Attack-move. Numbers update as you arrive. If the map is crowded, it prioritizes the next stop and the final destination. The first time below the map estimates arrival at stop 1. **Total** includes all queued stops. Hold a new destination to see the estimated arrival there, including any stops ahead of it.

On touch screens, **Stop** appears in the center of the joystick while you follow a route. The time below it estimates travel to the final stop, including queued legs and the time before an attack or cast lets you move. Tap **Stop** to cancel the whole route without taking a step in another direction. Drag from the same spot to steer. The control disappears when you arrive.

Steering or pressing Attack cancels the current route and its queued stops even during a stun. You can lift before the stun ends without resuming the old route. Looking around with the minimap keeps the route.

Turn on **Avoid towers** to route new stops around enemy towers, the crystal and the spring. Red rings show their firing ranges. If a stop is inside a ring or no detour is available, the map shows a red cross and keeps your existing route. If you start inside a ring, your hero can move outward. The setting applies to each new leg, including right-clicks on the Route tab. Leaving the tab resets the switch and keeps the orders you already placed.

While waiting to respawn, choose **Route** beside **Death recap** to plan your return. **Avoid towers** starts on. The line starts at your base slot or your Practice position. The arrival estimate includes the remaining countdown and the speed boost on leaving base. You can mix Walk and Attack-move, queue more stops or replace the route. A highlighted **Route** button confirms your plan.

Reopen **Route** and choose **Stop**, or press **X** to cancel. On respawn the map closes and the hero starts following the saved path. A finger still previewing a different destination won’t change that plan. Steer or attack to take over. If your return position changes, the next route starts there and drops the old stops. In-place revivals leave the planner unavailable.

With **Avoid towers** off, holding a destination highlights only the ranges the new path crosses. Travel time includes turns, the spring speed boundary and temporary movement bonuses. It assumes uninterrupted movement. Fighting, new items and other speed changes can alter arrival. Manual steering takes over immediately.

The dashed route follows walkable terrain. A point within half a map unit of a walkable edge snaps to it. Deeper inside a wall, the game looks back toward the hero or previous stop. Heroes reach the marked point even for small corrections. Time left at a bend or ordinary queued stop carries into the next leg. Attack-move checks for targets when the leg begins and after each step. A ready attack can catch an enemy who is running away, even when the next stop is still ahead.

Players and bots use A* to find a corridor of connected triangles, then straighten the route through shared edges. For hero movement and the opening lane guide, a second search compares routes around the other ends of walls. Rebuild its index with `node tools/route-index.mjs` after changing the APK ground mesh.

Held attacks and right-click pursuit share this search. When you can attack across a bank, pursuit first looks for a clear path to the edge of attack range. It recalculates that edge as the target moves or bonuses expire. The hero keeps the next bends while the target stays close to its previous position.

`node tests/arena-routes.mjs` checks routes between camps, structures and river objectives at 20, 30 and 60 Hz. Use `node tests/map-walk.cjs` for map sizes and switching to touch. `node tests/movement-input.cjs` compares one second of straight and diagonal travel with equipped movement speed. Chrome exercises the keyboard and both touch orientations. WebKit exercises the keyboard.

Shields follow the protected hero in WebGL and Canvas. Both renderers use the same meshes and animation times. The Canvas fallback composites each visible effect on a shared surface, so shield light can appear in front of a unit that would cover it in WebGL. A blue or red dome shows ordinary protection, gold marks Rescue and violet marks Mist Veil when it is the only remaining barrier. Rescue can break independently of the dome. Outer tower protection fades as it absorbs hits or decays. The browser uses the APK’s Hudun, Jiuyuan and Fangyutahudun meshes and two material animations. The generic shield track is adapted to the available dome, with sizes, colors and light textures selected for the browser.

Hero bars use the 12.1.1.10 APK’s damage sprites to show recent HP loss after shield absorption. Each hit holds for 120 ms and drains over 400 ms. Enemy losses of at least 15% of maximum HP use the heavier damage sprite. Those timings and the threshold are browser estimates. A locked or pursued hero shows current and maximum HP until a status badge takes priority or the target leaves vision. Wukong’s Shroud uses the single-block badge.

The ring on Attack tracks the shared interval for basic, minion and tower attacks. If a skill delays the next attack beyond that interval, the ring counts down the skill recovery. It clears once you can attack again. The ring and the empowered attack indicator update on each combat tick. Luban No.7 and Wang Zhaojun gain a basic attack count when the shot leaves their weapon. A stun or loss of vision before release can cancel that shot. A miss after release still counts.

### Attack timing

**Settings → Attack → Attack timing meter** adds a thin strip under your health and resource bars. The strip shares its timing with the Attack button. Orange shows the windup through the last release. Blue means you can move between attacks. When the end of the strip gets a white outline, tap an attack button with a target in range. The strip turns gold and a check mark appears on **Attack**, **Last Hit** or **Tower** to show which button controls the next swing. A second tap moves the check to the new button. Other timers can take the strip’s place. Turn the meter off to keep the regular blue ring.

A gold sword on a portrait means a tap can lock the target and start or queue one basic attack. The same cue appears when you hold overlapping health bars to choose a target. A portrait outside attack range stays available for locking. Turn off **Attack timing meter** to hide the sword.

An orange **!** replaces the sword or queued check if you’re about to lose range. **Stop to stay in range** means you can release the stick or movement keys to keep the swing. **Step leaves range** means a quick flick has one step left. Push back toward the target to replace it. **Range boost ending** means your extra reach will expire before you attack. Move closer if you can. A threatened swing against a hero keeps the attack circle visible after you lift. The warning clears as soon as the swing looks safe again. A missed tap still shows the cancellation while you keep steering.

With **Lead moving targets** on, the portrait, health bar picker, precision wheel and queued attack check the enemy’s last visible steps. **Enemy leaving range** means even standing still would lose the swing. Move toward them to keep them in reach. The check stops at the start of the attack. A sudden turn can change the prediction. With Lead off, the warning ignores ordinary walking. It still follows **Blade Tempest**, **Valiant Charge**, **Thunderblaze**, **Burst Ram**, **Cloudchaser**, **Starburn** and **Leap of Fury**. Against Wukong, it tracks the staff lunge, **Nimbus Cloud** and the vault after **Furious Advance**. A dash can carry a hero out of range even on the first tick after a tap. **Takeoff breaks lock** means Lu Bu will leave the ground before your attack starts or on the same tick. Pick another target or wait for him to land.

- **Tap** for one attempt. The browser remembers which target was under the cursor when you pressed. A later cursor move or lock change cannot redirect an earlier swing that was already due.
- **Hold** to repeat. Moving the cursor guides later swings. Starting a skill with a second finger leaves a repeating attack active until you lift the attack finger.
- **Press during recovery** to reserve a swing up to 150 ms early. The browser rounds this window to the next simulation tick. Losing sight or range, aiming a directional or ground skill, getting stunned or pressing **X** cancels the reservation.
- With attack timing enabled, a white segment on the Attack ring marks the early tap window after a skill. This works even before your first basic attack. The strip under your health bar appears once a basic attack starts.
- During [Furious Advance](heroes.md#wukong), [Storm and Stress](heroes.md#wuyan), [Blade Tempest](heroes.md#kaizer), [Thunderblaze](heroes.md#devara) and the return leg of [Starburn](heroes.md#ying), the ring turns white when you can queue an attack for landing. A gold check confirms your tap. The guide measures reach from the end of the dash, including any wall slide.
- During **Hurricane Hammer**, **Take It for a Spin** and **Blazing Brilliance**, tap when the ring turns white to attack once the skill ends. Keep steering through the final hit. Wuyan waits for both her dash and spin to finish. Liu Shan can spend **Overcharge** during his spin. Stopping Angela’s beam early cancels a queued shot.
- **Arrow Volley**, **Protecting Winds** and **Time Flux** keep a reserved tap even if you hold the skill to preview it. Activating one leaves the current shot and its cooldown intact. You can still fire as soon as the previous attack or skill recovers. With **Auto basic attack** on, holding the preview lets you keep shooting the enemy you tapped. If you lose that target, automatic targeting waits until you close the preview.
- If a stun and attack recovery end together, a held attack or a fresh tap can start a swing on that same tick. A gold sword on the target’s portrait means you can tap it now. On the last tick of a stun, the Attack ring, Last Hit marker and tower warnings show what will happen if you tap on that tick.
- If your queued target moves beyond reach, you’ll see **Out of range · Attack canceled**. If it disappears, you’ll see **Target lost · Attack canceled**. A queued tap cannot switch enemies or hit the same enemy after revival. Holding Attack or enabling Auto basic attack allows a fresh swing. Losing sight also cancels a strike still winding up. A projectile already in flight can keep going.
- At maximum range, a ready tap or queued swing starts before your next step can take you out of reach. With **Chase while moving** off, you still take the step if it keeps your target in range. During recovery, retreating beyond reach cancels a tap without switching to a closer enemy.
- Holding **Attack** follows your chase settings. When you catch a retreating enemy, a ready basic attack starts on the step that brings you into range. This also applies to right-click pursuit.
- Ying can move during a basic attack. With no Spear Will stacks, the swing keeps its original direction and moves with her. Watch the cyan rings as you steer. Stepping sideways can catch another hero and draw tower fire. Backing out of reach of your main target can make the whole swing miss.
- With **Spear Will** and no target in reach, tap **Attack** or press **Space** to strike in your movement direction. Standing still uses Ying’s facing. A queued tap keeps its direction even if you turn. The blue strip shows the path. Holding the button after losing a target won’t spend the stacks in open space.
- Watch the status icons after using **Spear Will**. Peacemaker’s movement bonus ends one second before its shield. Devastation slows on its third hit. Wildfire lets you run across walls for 0.8s. If the timer runs out above a wall, Ying lands on the last open ground she crossed.
- With **Spear Will**, hold **Attack** to see how many hits each visible hero could take. The cyan counts update as you steer. **Peacemaker** can hit once on each of four passes and **Devastation** once on each of three. **Wildfire** travels straight from the launch point and hits each enemy once, even if Ying is stunned after release. **Lead moving targets** uses the enemy’s last visible steps. A change of direction can change the count or draw tower fire.
- With Luban No.7, keep steering as you fire **Suppressive Fire** to release one round and move away. Stand still to fire all three. With **Attack timing meter** on, three gold marks on the cyan channel bar darken from right to left as each round fires. Starting to move from rest can interrupt even the first round.
- A right-click to walk or pursue replaces an earlier attack tap still waiting for its first simulation step. An attack already in motion continues. Holding Space keeps the attack command active.
- While aiming a skill, you can tap **Tower** with a second finger. Where the touch areas overlap outside the visible buttons, the skill you’re already aiming keeps its first finger and Tower can take the second.
- While holding **Attack**, tap **Last Hit** or **Tower** to direct one ready or reserved swing. If both buttons go down together, **Last Hit** or **Tower** takes priority. Release that button and keep holding **Attack** to resume your usual target on the next swing. Pressing **Attack** again after release replaces a reservation.
- If a locked hero disappears, a queued **Last Hit** or **Tower** still goes through while its own target remains available. Selecting a new portrait or health bar can replace an earlier tap, even before the next tick.
- Lifting your finger keeps a reserved swing. If the phone interrupts the touch, the game drops that finger’s pending attack. A swing already underway continues.
- Defeat clears held movement, attacks and skill aiming, including when Sage’s Sanctuary revives you. A press that starts during the countdown cannot trigger Recovery, Recall, Teleport or an active item after you return. Press again after revival to give a new command. Auto Attack still follows your settings.
- A minimap drag ends when you fall and when you return. Drag again to look around during the countdown. You can still shop and plan a route while waiting for a fountain respawn.

The browser processes inputs at 30 simulation ticks per second. When a draw runs late, each action still uses its own tick. An event delivered after its tick runs on the next available one. A quick joystick flick between ticks moves you one step, even just after you lift from a longer drag. Resting your thumb back at the center keeps that step. Pushing in a new direction replaces it.

### Chase distance

Hold **Attack**, **Last Hit** or **Tower** to approach a target. A dashed line ends where you can start a swing. **Chase · ~1.5s** estimates the walk if the target stays still. With **Incoming shot warnings** enabled, orange warns when you’ll enter or cross enemy firing range. Releasing the button stops the chase.

Under **Settings → Attack**, **Close** searches up to 2 units beyond basic attack range and **Standard** searches up to 5. **Off** keeps your hero in place unless you steer. When you hold Attack near a river wall, the chase guide checks where your attack circle meets the bank. A long weapon can sometimes reach across the water while a shorter one requires a detour. **No path in chase range** means a wall prevents you from reaching attack range while staying inside the search radius. Steer around the wall or try **Standard**. A right-click pursuit can take a longer detour.

The browser uses the two distance settings and default selection from the APK controls. The distances in map units and the path rules are browser choices. The route follows the PVP_16 walkable terrain.

### Slide between attack buttons

To steer and switch targets with two thumbs, enable **Settings → Attack → Slide between attack buttons**. Keep **Minion and tower buttons** on and **Precise Basic Attack** off. The slide option starts off and stays saved if you switch to precision aiming.

Hold **Attack** with one thumb while steering with the other. Slide onto the helmet for a minion or monster, or onto the tower for an exposed structure. A gold rim follows the selected button. Moving through empty space keeps that selection. Slide back to **Attack** to use your hero lock or usual target priority. You can start on any of the three buttons.

With two fingers on different filters, the most recent press or slide takes priority. Lifting that finger returns control to the other held filter. Each switch works like a new press. It can redirect a reserved swing during the final 150 ms of recovery. A swing already underway finishes on its original target. A final flick can still switch buttons as you lift your thumb. The game ignores subpixel rounding on release so a stationary lift at the edge keeps the highlighted button.

### Basic Attack Target Priority

Holding **Last Hit** or **Tower** keeps your existing hero lock. When no target matches that button, the locked hero keeps its ring and the game hides damage previews and reflection warnings for that hero.

Open **Settings → Attack** in the lobby or pause menu. Select the question mark for an example. The same priority applies to basic attacks, attack-move and automatic skill aiming when the same targets qualify.

| Priority | Target in range | Example |
| --- | --- | --- |
| Lowest Health Percentage | Enemy hero with the smallest fraction of HP left | A hero with 500 of 5,000 HP (10%) takes priority over one with 300 of 1,000 (30%). |
| Lowest Absolute Health | Enemy hero with the fewest HP left | The hero with 300 HP takes priority over the one with 500. |
| Nearest Unit | Closest eligible enemy | A minion between you and both heroes can take the hit. |

The two health choices break ties by distance and pick the nearest eligible unit when no enemy hero qualifies. Basic attacks can hit exposed structures. Only Liu Shan’s siege skills include them in automatic skill targeting. Skills skip invulnerable enemies. Direct skills favor heroes and keep their own target restrictions. A ground spell can aim at an enemy just inside the outer edge of its damage circle.

**Auto basic attack** and attack-move skip enemies that are immune to your next strike. Garuda’s feathers still hurt Consort Yu during Protecting Winds, as do Wang Zhaojun’s icicles, Devara’s enhanced strike and Lu Bu’s enchanted basic attacks. With a locked or tapped target, idle follow-ups wait for immunity to end. Attack-move can engage a different enemy and keeps your lock. Tap or hold **Attack** yourself to start a swing early.

A lock overrides the priority. A precise hero lock still guides skill taps with enemy portraits hidden. Drag a ground spell to choose a different spot. The dedicated minion and tower buttons keep their own filters. **Shift + Space** limits basic attacks to heroes.

The regular and beginner settings panels in APK 12.1.1.10 both select **Lowest Health Percentage**. The browser uses it for new profiles and the former **Prefer heroes** default. It keeps existing percentage, absolute and nearest choices. The tie-breaker and fallback rules are browser decisions.

### Tap enemy health bars

Turn on **Settings → Attack → Tap enemy health bars** to target a nearby hero, river boss, golem, Fire Falcon or Teleportation Sprite directly on a touchscreen. This option starts off and works even when enemy portraits are hidden. Ordinary jungle packs and lane minions leave the touch area free for steering.

Tap the health bar or a hero’s level badge to lock on. Your hero attacks once if the target is in reach and the attack is ready or almost ready. You can keep steering with your other thumb. Tap the same bar again to unlock.

When your health bar covers a nearby enemy’s level or HP, their status icon can move above their level on a separate row. The strip above their HP shows the remaining duration when you know it. Tap the level or HP to lock, then tap either again to release.

When two enemies with status effects cross, their health bars can stack in separate rows. Each status icon sits above its hero’s level. During Recall or Nimbus Cloud, both rows stay in place when an effect ends, so you can tap the same spot to unlock. If there’s only room for the bars, a covered icon can move beside its bar. Tap the HP strip or level number to select that hero.

If an enemy’s level badge overlaps a stat icon on the right of your health bar, look for the icon on the left when there’s room. If your bar covers an enemy’s remaining HP, their level badge can move to the right or their bar can rise a short distance. The raised bar stays in place when you lock with a portrait or precision attack. On a crowded screen the HP number can sit beside the bar. Tap the strip or level badge to unlock. If a portrait clips the level badge, the strip can shift slightly toward you. If a resource strip covers a status icon, look for the icon and timer at either end of the enemy’s bar or beside it. When two enemies line up and a portrait blocks the side, check below the lower enemy’s level badge. The tap targets stay in place.

During Recall or a Nimbus Cloud flight, the progress meter moves with the health bar so you can see how much time is left to interrupt. If the space above is blocked, the bar can shorten and move the level badge to the right while keeping the full progress meter visible. If a portrait blocks the bar, the bar can fit above or beside the portrait. The portrait stays in its usual slot. Tap the visible bar or badge to lock on. The layout leaves room for the HP number so you can tap the same spot again to unlock while both heroes stay still.

When an enemy’s health bar is squeezed between yours and another enemy’s, the middle bar can move up. Its level badge and HP strip both work as tap targets. A living hero keeps at least one pixel of HP color, even at 1 HP.

When three enemy bars crowd yours, they can split into two rows. The two higher bars sit side by side. The lowest stays over its hero. Each leaves space for the HP number, so you can tap again in the same place to unlock. If a control effect or HUD button blocks the layout, you can still hold where bars overlap to choose a target.

When health bars overlap, the selected enemy’s HP number can appear above their stun, silence or protection badge. The bar stays over the hero. Tap the bar itself to target them. If the minimap or teammate portraits leave too little room above the HP number, the picker can open below the fight. It leaves space for the number even if you hold the bar again immediately after locking a hero. Its choices stay in place while you slide, even when the stun ends.

If enemy bars overlap, a quick tap picks the top bar. A locked hero stays above the other enemies, even if you chose them by portrait. Tap their bar again to unlock without switching to a different hero. To choose another target, hold still for **350 ms** where the bars overlap. A gold padlock marks your current target. Slide onto a portrait or monster icon to check the name and whether lifting will lock or unlock it. Release there to confirm. You can slide to another choice right up to release. A tiny rounding difference at the edge of a portrait keeps your highlighted choice. Lift outside the row to cancel. **Monster Health → Hide** hides the monster’s health percentage in the picker.

With **Attack timing meter** on, the line under the name shows what lifting will do. **Attack on release** starts a basic attack on the next game tick. **Queue attack** reserves it until recovery ends. **Lock only** selects the target without ordering a hit. Keep your finger down to see these cues change as you walk or recover. A [range warning](#attack-timing) takes the place of the attack cue while the name stays visible.

With **Incoming shot warnings** on, **Tower risk** or **Crystal risk** means the attack could draw [defensive fire](map.md#tower-attacks-and-warnings) away from your minions. This checks the target under your finger, including splash damage to nearby defenders. Slide to another portrait to compare. You can still release to attack.

The choices come from the frame you touched. If the top enemy dies, leaves sight or moves out of lock range, a quick tap cancels. Keep holding to choose among the original enemies if at least two are still eligible. Once the row opens, an enemy who disappears leaves an empty spot until you lift. If you see **Target lost**, slide to another portrait or lift to cancel. Holding a single bar past 350 ms cancels the tap. Moving before the portraits appear still steers or pans. You can hold the joystick before opening the row or start steering with your other thumb once it opens. Lift either finger first.

A bar just outside a skill or attack button takes priority over the button’s extra touch area. If the target dies or the tap arrives more than 350 ms late, the game cancels the recorded bar press without passing it to the nearby skill. Tapping the button itself still uses it.

With **Not Fixed** or **Fix Visual Only**, a bar over open ground in the joystick area accepts a tap. Drag eight pixels from that same spot to steer. The visible joystick keeps priority. Outside the movement area, a swipe still moves the camera when swipe controls are enabled.

### Target Lock Display

**Settings → Battle → Target Lock Display** shows portraits of visible enemy heroes within 16 map units. This browser setting starts on. The blue ring shows remaining health.

| Action | Touch | Desktop |
| --- | --- | --- |
| Lock and attack a hero in range | Tap a portrait | Click a portrait |
| Aim one skill at another hero | Drag the skill to their portrait | Hold the skill key and point at their portrait |
| Clear the lock | Tap the gold portrait again | Click it again or press **X** to stop pursuit too |

A tap orders one basic attack if the enemy is in reach and your swing is ready or within its 150 ms buffer. **Auto basic attack** allows follow-up hits. If the enemy is too far away, the tap only locks them. During Recall, Teleport or a lane portal channel, tapping an enemy portrait or health bar also sets only the lock. Even if the channel ends early, that tap won’t start an attack. Hold **Attack** to approach within your chase setting. On desktop, **L** cycles locks without ordering a swing.

On touch, the attack uses the moment you lift your finger. Dragging away from a portrait cancels the tap, even if you slide back. If the enemy disappears during a tap, tap again when they return. Browser toolbar changes keep the portrait under your finger while you tap or aim a skill. When you drag onto **Cancel**, the circle stays put and nearby portraits move clear if the toolbar changes. You can still drag back to a portrait before lifting.

With **Incoming shot warnings** on, a red **!** on a portrait means attacking that hero could draw [tower or crystal fire](map.md#tower-attacks-and-warnings). Each portrait checks its own target. The warning includes the step you can take while tapping a portrait or health bar. Holding **Attack** with **Chase while moving** on can stop that step. You can still tap the portrait to attack. This warning works even with the attack timing meter off.

If you change targets with a second finger or cycle with **L**, the older press can no longer order an attack. Cycling also closes an open health bar picker and cancels a pending bar tap, even in the floating joystick area. You can also unlock with a portrait or health bar while holding another portrait. Lifting the first finger leaves the lock clear.

After securing a Shadow Vanguard, look for the gold outline and dashed minimap route. Hover over a lane or hold its button to preview the flight. Move off the button before releasing to cancel. Tap **Clash**, **Mid** or **Farm** or press **4**, **5** or **6** to launch. The small time under each lane estimates the flight to the first surviving defense. The larger timer counts down the time left to choose.

Enemy portraits and **Cancel** stay in place when the portal opens or you earn a Shadow Vanguard summon. In portrait, the Cancel circle sits below kill announcements and assists so you can see where to release a skill. In landscape, the Teleport button or the three lane choices temporarily replace the signal buttons along the right edge.

In landscape views under 310 CSS pixels high, **Cancel** sits above the second skill slot. The upgrade buttons sit to either side so a short swipe from the ultimate can aim into the fight. Swapping skills keeps the upgrade buttons with their new slots.

The gold ring marks the saved lock. A yellow line connects the portrait to its hero on screen. During a skill drag the line follows the cyan portrait instead. Release or cancel to return to the original lock.

If a target disappears, release in the empty slot to cancel or slide to another portrait. If the same enemy returns, slide off the portrait and back to select them again. New arrivals use free slots during a hold. An enemy appearing under a stationary finger cannot take over the cast. A lock ends when the enemy dies, leaves vision or moves beyond the display radius. A pending swing cannot transfer to a replacement hero or a new life.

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
| Monster Health | Toggle HP numbers over monsters, in the target panel, on the Jungle map and in Objectives. With numbers hidden, the panel shows the monster’s name. The map shows a single monster’s health relative to half or how many members of a pack are in sight. Bars, reset warnings and Smite thresholds remain visible. |
| Highlight vision range | Sharpen the edge of allied sight. Adjust **Fog intensity** on both the field and minimap. |

The browser keeps monster numbers on for existing and new profiles. The APK’s settings prefab opens that slider at Hide. The five-second cutoff, compact skill names and gold placement are browser choices. The APK provides the example images and panel geometry.

### Precise basic attacks

Open **Settings → Attack → Precise Basic Attack** in the lobby or while paused. The default is **Off**, which attacks on press. **Precise** places a crosshair on the ground. It snaps to the highlighted enemy and turns red over empty ground. **Fan-shaped** selects the enemy closest to the center line of a 90° fan. Drag Attack to aim, then release on gold to lock. Release on red to clear the lock. You can keep steering with another finger.

| Casting Method | First attack |
| --- | --- |
| Lift to Cast | Release to attack. A drag can select your target before the first strike. |
| Tap to Cast | Press to attack the default target. A drag changes the lock for the next strike. |
| Adaptive Cast | A quick drag aims first. Hold still to start repeating attacks. The delay adapts to completed swipes during this match. |

With **Attack timing meter** on, dragging beyond the buffer shows the target’s name and what you can do on release. **Queue in 0.3s** counts down to the first usable moment in the 150 ms input window. If a stun or channel lasts through that window, **Attack in 0.3s** counts down to a direct attack instead. **Lock only** means you can select the target, but a release won’t start or queue a swing. Keep aiming until **Release to queue** appears to reserve that swing. **Release to attack** means the swing is ready. A [range warning](#attack-timing) replaces the cue if your next step or an expiring boost would cost you the hit. **Out of range** means the target is beyond your current reach. You can still save the lock.

With **Tap to Cast**, a flick before the first game tick shows **Next lock**. The opening attack still uses the previous selection. Aiming over empty ground shows **Release to clear lock** if you have a lock, or **No target** otherwise.

While aiming **Attack**, you can tap **Last Hit** or **Tower** with another finger. The swing uses the usual 150 ms recovery buffer. Your crosshair stays on its target and a second ring marks the unit receiving the swing. Keep steering normally. While the precision wheel is active, the hero won’t chase an out-of-range target.

If you aim a skill first, you can still press Attack with another finger. The skill keeps the wheel. Attack follows your casting method and uses your current lock or normal targeting. To change targets with a drag, release both fingers and start a fresh Attack gesture.

If you press Attack first and then aim a skill with another finger, the skill takes the wheel. **Tap to Cast** keeps the first attack, even if you lift before the next frame. A completed flick still sets the target for your next strike. **Adaptive Cast** keeps the original hold delay and treats a quick release as a tap. An unfinished precision drag or a **Lift to Cast** press ends when the skill takes over.

**Basic Attack Buffer Zone** adjusts how far you must drag to aim. The small blue circle on the attack wheel marks the tap area. Drag back inside it to keep your current lock or use smart targeting. With the attack timing meter enabled, the caption changes to **Keep lock** or **Smart targeting**. After losing a target you can swipe through the circle and back to the same bearing to choose a new enemy. A larger value makes unintentional swipes less likely. If the phone rounds the position of a stationary finger as you lift, a tap stays a tap and a lost target stays canceled.

If the highlighted enemy disappears, respawns or leaves lock range, **Target lost · Aim again** appears. Move your thumb to pick a new target or lift in place to cancel. Losing the target after you lift also cancels that attack. **Tap to Cast** still makes its opening attack when you press. After you release a precision drag, lifting an older portrait press can no longer change your selection. This also applies when you aim at empty ground to clear a lock.

The supplied APK contains the three targeting stops, casting descriptions and a continuous 3–8 buffer slider with a preset of 5. The browser scales that value to the Attack button. The preview is illustrative. Older profiles with precise attacks enabled use Precise and Adaptive Cast. The adaptive delay starts at 140 ms. Each completed swipe in the first 300 ms moves the delay a quarter of the way toward the swipe time plus two simulation ticks, bounded to 70–220 ms. The timing, conversion to pixels and default casting method are browser choices.

Both renderers use the APK’s `Sector_90A` prefab, `JD_B2_90B` mesh and `YH_B2_02` atlas for the fan. The browser applies the center-line rule described for directional skills to basic attacks. Ties favor the nearer target. This interpretation and the 16-unit selection reach have not been verified against a running Android client.

On desktop, **Shift-click** to toggle a lock or press **X** to stop attacking and clear it. Both layouts can lock a visible hero, monster, minion or exposed structure within 16 map units. Losing vision, death or leaving that radius clears the lock. Only a hero lock can guide a hero-targeted skill.

WebGL and Canvas mark the current target under its feet. Precision drags and locks take priority over ordinary attacks. A separate ring can show the minion or structure you attack while retaining a hero lock. While you hold Attack, the ring stays on the current victim through melee contact or the final hand release. Moving the cursor changes the next candidate. Choosing a filter that excludes the target, aiming a precision drag or losing vision can replace the marker immediately. A quick tap keeps its marker for 350 ms or through a longer windup. The 350 ms minimum and the conversion to battlefield scale are browser choices. The 14 APK presets cover heroes, minions, ordinary monsters, buff monsters, bosses, towers and crystals in both modes. The two texture masks were matched visually from the APK. The player, shield and spectator rings reuse the normal mask with browser-specific tints.

Hold **Attack**, drag to aim a precise attack or hold **Ctrl** over the field to see where the next melee strike can hit. The range circle shows which primary targets you can reach. A queued attack must stay in range until the swing starts. After that, an ordinary melee swing can catch its target up to 1.2 map units beyond the weapon’s reach. The strip or disk shows where the strike can hit other enemies. Wukong’s enhanced staff and Kaizer’s lunge use the projected landing point. Once you start swinging, the guide keeps that facing while enemies can move in or out of the area.

Smaller cyan rings mark visible secondary targets, including enemies in the path of Devara’s wave or a Legacy bounce. These are predictions, so moving targets may escape. The melee contact areas use the APK action data. The guide opacity, cyan tint and smaller ring size are browser choices.

For a melee swing that keeps your hero in place, turn on **Lead moving targets** to see where enemies are likely to be when the weapon lands. This includes Wuyan’s enhanced hammer. A filled diamond marks a predicted hit. An open diamond shows an enemy moving clear. **Likely miss** means the primary target may escape before contact, taking the whole swing out of play. Even with Lead off, the guide tracks visible dashes, vaults and Nimbus Cloud. The tower and Reflect warnings also check the target’s position when the weapon lands. If Lian Po hits a wave with **Burst Ram** before your strike, the Spirit he gains can reduce both your damage and the amount reflected back at you.

Wukong’s enhanced staff and Kaizer’s **Blade Tempest** follow-up check enemies from the landing point 0.3 seconds after the attack starts. The landing stays fixed if the target turns. With **Lead moving targets** on, watch for nearby heroes crossing the strike. A second enemy can cost Kaizer his isolation bonus. If the main target escapes, the swing misses everyone.

Liu Shan’s **Overcharge** lands in a fixed circle half a second after the swing starts. If the main target escapes, the slam can still hit others. **Likely miss · +1 hero** means another visible hero is in the predicted impact area. Check the Reflect and tower warnings before committing.

Devara chooses a punch or a bolt when the attack starts. If the target dashes out of reach during the punch, **Punch dodged** marks the miss. The tower and Reflect warnings follow that dash even with **Lead moving targets** off.

During Devara’s **Legacy**, hold **Attack** on a distant enemy. Dashed links show the expected lightning path. **1** is your main target. **2 · Wave** means the first bounce and the widening wave can both hit that enemy. Each bounce picks the closest eligible enemy when it lands, so the order can change. The guide follows a visible **Nimbus Cloud** even with **Lead moving targets** off. If the first hit interrupts the flight, the guide checks later hits from the landing spot. A plain **2** means the bounce should hit without the wave.

With **Lead moving targets** on, the preview follows visible heroes and soldiers. A diamond on a moving hero marks their first predicted secondary hit. If you hold Attack during recovery, the preview also checks whether your target will be close enough for a punch when the attack starts.

## Common skills and movement

Press **G** or tap the equipped spell to activate **Sprint**, **Frenzy** or **Purify**. The icon above the battlefield counts down the active effect while the button shows its cooldown. Sprint leaves a trail while walking. Hold its status icon or open Stats to see the current bonus. After five seconds without a hit, Sprint rises from 30% to 50%, Dark Tyrant rises from 10% to 15% and Divine Wind activates on the same tick. These bonuses apply before the movement speed curve. Reduced motion keeps the glow steady and stops Purify’s arcs from spinning.

An amber **Resist** countdown on **Purify** warns of an incoming stun, knock-up, freeze or silence. Hold the button to see which effect is coming. Cast before the timer runs out to prevent it. If control lands first, a blue **Clear** countdown shows how long you would stay controlled. You can still cast to break free. A freeze that lands on the last tick of a lane portal can still stop you. When the portal will finish first, Purify waits to check threats at your destination.

Hold the spell to see the current control effect. When you can move and cast freely, the preview lists up to two penalties you can clear and counts any others. After casting, inspect the Purify status icon to see what you cleared. Two pale arcs stay around your hero during the 1.5 seconds of control immunity. You can still take damage.

A coral **!** warns that casting will detonate Sun Bin’s **Time Bomb** immediately. Hold to preview the estimated HP loss and see **Blast** over exposed teammates. The preview updates as they move. A hidden Sun Bin makes the damage estimate unavailable. The blast happens before immunity begins, so a fatal hit can still kill you. These warnings are browser aids.

The browser uses the APK’s Chongci trail and Jinghua arc meshes, Sprint tint animation and Kuangbao material motion. It adapts the latter to move a flare on an APK particle plane. Scale, placement, fades and the choice of existing APK light textures are approximations.

Hold **Execute**, **Stun** or **Intimidate** to see nearby targets. Hidden enemies can still be hit. Execute marks lethal hits in red and shows [surviving HP or protection](equipment.md#execute-timing) on other targets.

**Stun** reaches four units and shows the duration after resistance. A plus sign shows how much time you would add to an existing stun. Wait until it’s nearly over to chain the two. The button lights up green and reads **Stop** when you can interrupt Recall, Teleport, the lane portal, Angela’s unshielded beam or Luban’s barrage. Green labels identify the action. Shots already fired continue to travel. Blue labels show immunity.

**Intimidate** gives you 20% damage reduction for four seconds. The amber circle moves with you and reaches 4.5 units. Enemies who enter it deal 25% less damage until the guard expires. Gold labels show who would be affected immediately. Each cast catches a given enemy once per life. A second cast that hits them within five seconds applies only 12.5%, even after Purify. A coral **25→12.5%** warns that casting now would replace a stronger penalty. If all visible targets would take the smaller penalty, the countdown shows when all of them will be eligible for full strength again.

When no visible enemy can be weakened, **Guard** on Intimidate means the damage reduction could save you from an otherwise lethal hit or series of hits. Hold to see how much HP you could have left. Cast before the first damaging hit you can reduce. A shield that already saves you, an available automatic revive or a hit that would still kill you with Guard can keep the prompt from appearing.

The forecasts on Purify, Intimidate, Protective Shroud and Protecting Winds use visible attacks already in progress. They look up to 0.9 seconds ahead. They follow your steering for ranged basic attacks, tower, crystal and fountain bolts, Vaulting Shot, Burning Sun Arrow and Shark Cannon. Turn off **Settings → Battle → Incoming shot warnings** to hide these predictions. Purify still shows **Clear** and the bomb warning.

Dashing away can delay a homing shot until after your shield expires. Becoming untargetable breaks the lock on a tower bolt or Daji’s **Strike a Pose** even if you land before the shot would have reached you. A shield can absorb the damage while leaving you stunned.

Hold **Disrupt** to see which nearby tower or crystal will be fortified or disabled and for how long. Repeating Disrupt on the same structure within 90 seconds adds one second.

WebGL and Canvas use five meshes and two animation clips from the APK’s ZhanSha, Xuanyun and Ruohua resources. The browser adapts the size, rotation, opacity and material offsets, using APK light textures from other effects.

Disrupt shows a gold shell around a fortified tower or crystal. The structure takes no damage and recharges its next shot twice as fast while the spell lasts. A cooldown that crosses expiry finishes at normal speed. A second cast can extend the protection without replaying the opening flash. A disabled structure stops firing. Both countdowns appear above the health bar if the two effects overlap. Near the top edge, a tower’s bar can shrink or shift to clear the score and active effects. On a short screen, the shield can move to the left of the strip to keep both clear of Cancel. When a team warning takes that space, look for the bar just below the tower. Mouse targeting follows the displayed HP strip. On touch, use the tower attack button.

WebGL and Canvas use the two shield meshes, seven emitters and material motion from `fangyutahudun_01` in 12.1.1.10. The browser adapts the emitter timing to the spell duration, samples the spark paths deterministically and uses light textures from other APK effects. The disabled structure shows the APK common skill icon because the detached `ganrao_cpmj_hjj_002` image has no confirmed match. Reduced motion keeps the shell steady and omits the burst and sparks.

Flash travels up to four map units on open ground, the distance walked in one second at 400 movement speed. This estimate uses a [regional Flash measurement](https://www.dvg.cn/news/107134.html) and a [timed walking comparison](https://www.sohu.com/a/500581633_99925413). The exact distance in the global 12.1.1.10 client is unverified. If the destination is blocked, the preview and cast both search back along the aim direction in quarter-unit steps.

**Settings → Skills → Flash direction** has three choices in the order stored in the 12.1.1.10 APK’s `FlashDir` control group. **Movement** follows the joystick or movement keys. **Hero facing** keeps the browser’s default. **Smart targeting** follows a visible locked hero or your targeting preference during a supported windup. It uses Hero facing otherwise. Explicit mouse aim or dragging overrides all three. On desktop, move the cursor off the field for a direction based on the setting and press **G**. On touch, tap Flash while steering.

Try [Consort Yu’s Oak Bolt into Flash](https://news.17173.com/content/11252025/214605438.shtml). Aim across a lane, then drag Flash in a different direction while the bow is charging. The second preview shows the [redirected shot](https://m.hupu.com/bbs/34872536.html) from the reachable landing point. Releasing Flash preserves the charge time. Liu Shan’s Robo Smash previews its rectangle and targets from the landing point. Lu Bu’s Impaling Thrust shifts with Flash and keeps its original heading.

With Angela, hold Flash during the first 0.2 seconds of **Scorching Barrage** or **Chaos Cinders** to see where the spell will go. The five fireballs keep their original focus distance. Flash changes the launch point and direction without restarting the windup. If you cast both skills in quick succession and both are still forming, the browser turns only the newer spell, Chaos Cinders. Drag Flash to choose the direction yourself.

With **Lead moving targets** on, the preview stays visible until launch. Try **Step** in Practice and press Flash within five steps of casting.

With **Lead moving targets** on, **Smart targeting** can turn Flash ahead of a running hero. This works during the windup of Angela’s two spells, Xiao Qiao’s **Blossoming Fan**, Daji’s **Soul Impact**, Liu Shan’s **Robo Smash**, Consort Yu’s **Oak Bolt**, Hou Yi’s **Burning Sun Arrow** and Luban No.7’s **Shark Cannon**. The correction keeps the same Flash distance and stays on the original side of a wall. A manual drag still sets the angle.

For **Robo Smash**, Smart targeting keeps the direct landing if the runner will still be inside the box. Otherwise it checks how far you can both walk before the fists meet. Hold Flash to see the projected box, then release before impact. Turning Flash does not restart the windup.

For Blossoming Fan, Soul Impact and Oak Bolt, turn on **Group aim on tap** to try to hit more heroes after Flash. Oak Bolt can also avoid a crossing soldier to keep more damage on the selected hero. A hero lock keeps the turn focused on one opponent. Try **Triangle** with **Strafe** in [Practice](setup.md#mid-lane-targets).

The [S38 notes](https://bbs.4399.cn/thread-view-tid-47445439) list seven smart Flash heroes available here. The browser pairs them with Oak Bolt, Robo Smash, Xiao Qiao’s Blossoming Fan, Daji’s Soul Impact, Luban No.7’s Shark Cannon, Hou Yi’s Burning Sun Arrow and Angela’s Scorching Barrage and Chaos Cinders. Only unreleased shots turn. The individual skill assignments, redirection behavior, timing up to release or contact, and 16-unit search limit are reconstructions. The APK settings prefab verifies the menu choices, but does not give these combat rules.

**Flash** previews the reachable landing point. It can cross a wall if the far side is open. A dim marker under your hero and **No room to Flash** mean there is no landing spot in that direction. The message appears on touch and desktop even with collision warnings off. Releasing there leaves Flash ready. The light at each end uses the APK Shanxian prefab offsets and the arrival clip’s rotation and fade, with visually matched APK light textures. The browser adapts their size and timing.

Hold a skill during crowd control to see the remaining lock time. If a stun ends before a silence, basic attacks become available first. The held skill countdown includes both effects. Cooldown and mana requirements still apply. Purify and other control breaks keep their usual exceptions.

When a channel or movement skill blocks your common spell, the prompt reads **Channeling** or **Skill in progress**. In **On release** mode, keep holding until the lock ends, then release to cast. On touch, drag before one second or turn off **Hold to show skill details** to avoid switching to inspection. A blocked release shows the reason and leaves the spell ready for another attempt.

Hold a ready skill through a dash, stun or silence. **Locked** shows how long you have to wait. In the final half second, **Release to queue** shows the estimated delay before the cast. On desktop, hold the skill key or the button with your mouse to see the wait. With click confirmation, release the button to aim and use **Left-click to queue**. Dragging the button still casts or queues on release. On touch, look in the effects strip or, when the strip has no room for text, above the controls. A blocked release leaves the skill ready to try again when the lock clears.

The countdown checks whether a stun will still be active on the next combat tick. If it stops a dash, the wait drops the remaining travel time. Silence lets the dash finish. Either effect can interrupt a shot before it fires. The damage preview for Oak Bolt or Soul Impact disappears as soon as that interruption is predictable. A shot already in flight keeps going. A committed attack such as Robo Smash keeps its impact time. If the effect expires exactly on the next tick, the action continues.

Release a ready skill during a short dash, stun or silence and its button reads **Queued**. When the recovery time is known, a gold ring fills and the number shows the estimated wait in seconds. If a silence lasts longer than a stun, the countdown includes both. A moving target can still affect the outcome. For example, try **Q → E** with Wuyan. Shock and Awe starts at the landing point using your aim at release. Its two damage circles and mouse aim account for the rest of the dash, including slides along walls.

- **Check the target.** A skill that needs an enemy checks for one when you release. An empty tap cannot spend mana on someone who enters range later. A valid smart tap checks for the best target again when it fires. With **Lead moving targets** on, it includes the step a runner can take on the tick you regain control.
- **Check the timing.** Hit previews include the estimated queue delay for Divine Judgment, Soul Impact, Oak Bolt, Shark Cannon, Burning Sun Arrow, Scorching Barrage, Chaos Cinders and both passes of Blossoming Fan. On a phone, **Hit in** is the total time to impact, including the wait shown beside **Release to queue**. For Time Bomb, Time Lapse and Earworm, the guide includes how far a visible runner can move during the wait. That can change who catches a projectile or where a note bounces next. Shots already winding up keep their original launch time.
- **Lead a moving target.** With **Lead moving targets** on, ground spells include the queue delay when estimating where a runner will be at first contact. Wang Zhaojun’s shield circle and damage preview also account for a recharge before release.
- **Follow the target.** The ring and health display follow the enemy you marked for the skill. A separate basic attack lock stays available afterward. If that other enemy disappears, the spell still follows its own target. If your hero needs to walk, the path shows the travel estimate.
- **Cancel or replace.** Tap **Cancel** before the skill fires. When it covers an enemy, the label moves to the bottom of the circle. You can still tap the center to cancel. Drag off the button to keep the cast. On desktop, right-click or press **Esc**. You can also tap Attack, press **X** or pause to clear the cast. Steering keeps a skill waiting through a short disable. A new skill replaces it.
- **Aim again after losing sight.** A marked enemy that disappears, even briefly, cannot hand the skill to another enemy. If you’re still aiming, move the cursor or drag again to pick a new target. A lost target after release cancels the queued cast without spending mana or starting its cooldown.

The game checks the target, mana, cooldown and skill form before firing. If the current lock would outlast a follow-up, you’ll see a warning such as **Spin may expire** while aiming and **At risk** on the queued button. Clearing the lock early can save the cast. Otherwise **Recast ended** confirms its cancellation.

With **6 Resolve**, Devara’s cooling basic skills show **Free**. The small timer counts down to the end of recovery. Release **Q** or **E** in the last half second to queue it. Cancel or replace the cast to keep all six segments. If the original cooldown ends before the queued cast fires, the queue clears. Press again for a normal cast.

To practice dodging Ying’s **Starburn**, open **Practice → Enemy cast**, select the third skill and press **T** or tap an [ending](setup.md#enemy-cast). **Spin** cancels the return. **Sweep** aims again on landing unless you chose **Fix aim here**. The Practice timer counts down to each cast and shows **ATK** while Ying recovers for a follow-up attack.

Keep holding Ying’s Spin as she starts her return and the aim changes to Sweep. Release Sweep during the return to launch it on landing. A Spin you already queued expires at the switch. Garuda can queue Burst at zero MP while arrows remain.

The [S20 control change](https://www.taptap.cn/moment/30012035009875114) describes discarding a pending skill during hard control longer than half a second. This browser uses a single 0.5-second window for remaining control and the end of movement skills. It leaves immediate combos and control breaks available. This timing is an adaptation.

When a hit costs health, heroes flash white at the edges and then red. The browser samples the APK’s four `RGBCurve_Hurt_Hero` channels over 100 ms. Minions and jungle units use `RGBCurve_Hurt`, and towers and crystals use `RGBCurve_Hurt_Organ`. The hero shaders use the fourth channel to sharpen the edge and square the tinted vertex color before interpolation. The browser applies that response across units, estimates the unit assignments, and approximates linear color addition on Canvas. Hits absorbed by shields and fatal blows skip the flash. The browser spaces flashes on each unit by at least 380 ms, matching its recoil limit. Reduced motion disables them.

Run `node tests/hurt.cjs` to compare pixels with and without a hit across all 21 heroes in WebGL and Canvas on Standard and Eco. The check also verifies that the original pose colors return after the flash.

A blocked skill names the active effect shown over your hero, including **Airborne**, **Petrified**, **Frozen** or **Dread**. The wait includes any other effect still preventing the cast. For example, a silence can keep the skill locked after you land.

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

A white minion bar means the minion is weak enough to finish. The helmet counts down to the first tap you can queue. It can start counting while the bar is still red if a bolt already on its way will weaken the minion enough. During the last second of recovery, a soldier that will fall before your swing loses its white bar. The helmet can count down for another soldier in range. Tap when the helmet lights up. **Last hit · 73g** marks the selected minion and estimates your share at current positions. If an allied attack will finish that minion first, the helmet can switch to another minion you can finish in range. Hovering over a specific minion keeps your choice. If you press Attack while holding the helmet or tower button, releasing that button keeps its reserved swing.

You can still check **Last Hit** while aiming a skill. Once you release the skill into the queue, the helmet hides the gold estimate until the attack is available again.

For an attack with known timing, the gold amount uses the predicted finishing hit. For example, a jungler with a tier-one item finishing a 49-gold caster alone gets 36 gold just before 4:00 and 73 gold at 4:00. A burst can cross that boundary, as can a Frostbite hit one tick after your arrow. The helmet checks temporary damage boosts at impact. At 10:00 the jungle item’s 25% damage penalty against minions ends, even for arrows already in flight.

A Crimson Golem burn can put a minion in finishing range or kill it before your attack lands. If both land on the same tick, your attack goes first. The white bar and helmet account for the next burn when choosing a target. A basic attack that refreshes the burn keeps the next tick in place.

Last Hit checks equipment at impact. Frostbite and Dragon’s Rage can become ready while an arrow is flying. For Wang Zhaojun’s icicles and Ying’s spear attacks, the estimate checks each hit and counts each bonus once. A Master Sword charge that expires as the arrow lands adds no damage. For Ying’s spear, Garuda’s Keen Feathers and Luban No.7’s Strafe, the helmet checks which visible target receives each shared item bonus. Feathers travel from near to far. When a Strafe round hits several soldiers on the same tick, the game checks them in spawn order. If the lowest-health soldier would miss the bonus and survive, the helmet can choose another soldier in reach. Hovering still keeps your choice. Movement, unseen enemies and other attacks can change the result.

**Minion leaving range** means the troop is likely to move too far away before your melee swing lands. Step closer and watch for the gold amount to return. Last Hit prefers another minion you can finish in reach, unless you point at a specific target. A queued tap stays on its original target and shows a warning if the troop is getting away. These estimates use visible wave movement and the timing of your melee attack.

Arthur’s **Valiant Charge** checks whether the minion will stay close enough for the dash to start and whether the sword will reach it from Arthur’s landing. If the queued minion is getting away, the dash arrow disappears. Tap **Last Hit** again to choose another minion in reach.

For Liu Shan’s slam and Dian Wei’s cleave, **Last Hit** checks where the soldier will be when the blow lands. Wukong’s staff and Kaizer’s **Blade Tempest** follow-up also check reach from the landing point. If a queued target gets away, the dash arrow disappears. Tap again to select a closer soldier.

During **Millennium Echo**, **Last Hit** checks each lightning bolt and the landing blast. A nearby hero can draw a bolt away from a soldier. Check the helmet again as Devara approaches the ground.

When Devara uses **Thunderblaze**, **Last Hit** checks the full damage area ahead of her dash. A soldier beyond her landing point can still take damage. The helmet updates if a launch cuts the dash short.

When Lian Po dashes through the wave with **Burst Ram**, the **Last Hit** guide checks each soldier along the dash. A soldier can enter at the tip after Lian Po stops moving. The same dash can hit each soldier only once.

During an ally’s **Tremor Smash**, the white **Last Hit** bars and helmet follow all three blows. A slow can keep a soldier inside the next ring or delay an arrow already chasing it.

When an allied Lian Po plants **Magma Slam**, the white **Last Hit** bars account for the pull and the damage ring each soldier will reach. The rings stay where he planted them even if he dashes away with **Burst Ram**.

When an allied Dian Wei uses **Cleave**, check the white **Last Hit** bars again. The swing can catch several soldiers, including late arrivals, but it hits each soldier only once. If his charge loses its target before the swing, the guide drops that hit.

When an allied Dian Wei stomps, **Last Hit** follows **Outburst** until the circle lands. **Leap of Fury** fixes its rectangle at takeoff. Both can catch a soldier that enters late, but each skill hits that soldier only once. If Fury is active, the guide includes the extra true damage after a successful stomp.

When an allied Lu Bu attacks a wave, **Last Hit** checks which soldiers are inside the 200° arc of **Impaling Thrust**. It also accounts for his landing and the sweep that follows. A visible enemy hero caught in the swing can turn the damage against soldiers into true damage.

When an allied Wuyan attacks enemy soldiers, **Last Hit** checks the center and rim of **Shock and Awe**. During **Hurricane Hammer**, the helmet follows each turn, including a dash through the wave. The guide follows moving soldiers across successive turns. Petrifying Strike only stops heroes.

If an allied Liu Shan is attacking the wave, watch the white strips before tapping **Last Hit**. **Robo Smash** follows Liu Shan until his fists meet. The **Overcharge** slam lands where he aimed at takeoff. A later spin pulse can finish a soldier before your swing, moving the helmet to a surviving target.

Kaizer’s **Needs isolation** means the selected soldier will survive if another enemy shares the sword swing. Wait for the group to split, or change your angle. An allied shot can clear the second soldier in time. The warning follows that soldier as it moves toward or away from the shot. **Stand still to finish** appears if releasing movement will secure the kill. The helmet can choose another soldier before you tap. Once you queue a strike, it keeps your choice and warns if another enemy moves into the swing.

Ying can keep walking through a thrust. **Last Hit** counts the spear passes that can reach a moving minion. If **Stand still to finish** appears, release the stick so a later pass can connect. **Minion leaving range** means stopping alone won’t secure the kill. A visible ice shield can slow Ying mid-attack, and an allied shot can reach the minion before Wildfire does.

When Kaizer casts **Invincible Warrior**, Last Hit checks which soldiers will be inside the blast when his armor appears. It also checks the later burns. Watch the white strip as Kaizer dashes through a wave. If the next pulse will finish your target first, the helmet can switch to another soldier.

After an allied Ying releases **Wildfire**, Last Hit follows the wave even if she turns or gets stunned. The helmet can switch to a different soldier if the wave will beat your attack. A soldier the wave already struck cannot take that hit again.

**Target falls first** warns that another hit is due to finish the minion before your queued attack can. Tap Last Hit again to pick another available target. The helmet checks allied melee swings already in progress, including nearby troops inside the weapon’s sweep. If the attacker is stunned or loses the primary target, the warning can clear.

The white bar and **Last Hit** reward follow a marching soldier through the flight of a tower bolt or arrow. A released allied shot can finish the soldier with its weapon bonus. Hou Yi’s three shafts and Wang Zhaojun’s three icicles each share a single weapon trigger. The estimate covers direct effects such as Precision and Spark on the target. A shot chasing the soldier can arrive later than one coming head-on. If you queue a ranged attack, the forecast also accounts for where you’ll be when it starts. Zhaojun’s first icicle can slow the soldier before the next two arrive.

After an allied arrow leaves the bow, the helmet also checks for **Frostbite**, **Frozen Breath** and **Dragon’s Rage**. The follow-up damage can arrive one tick after impact. If the arrow leaves a sliver of HP and the follow-up will take it, keep aiming for the other soldier. A follow-up that defeats a Time Bomb carrier can bring the blast forward for both Last Hit and Smite. Other attacks can still spend an item cooldown or change who takes the last hit.

Devara’s ordinary ranged strike hits on release while Legacy is active. Other lightning bolts follow their target. The wave from **Wish of the Living** keeps going even if the bolt loses its target. Last Hit tracks soldiers crossing the wave as it widens in **Legacy**, including those entering the final strike during the 300 ms after the wave stops moving. Each bounce picks the closest visible candidate in the forecast when it’s due. **Last Hit** and **Smite** follow a dashing hero carrying the bolt, including the delay before the final jump. A dash can bring a soldier or monster into range or leave it out of reach. An unseen enemy can change the result.

For **Keen Feathers** and **Strafe**, the white bar and helmet follow soldiers crossing a shot’s path. Each feather uses the path of that swing. Only rounds already fired count toward a Strafe finish. Interrupting Luban leaves those rounds in flight.

For Garuda’s **Volley** and **Burst**, Last Hit counts each arrow as it leaves the wings. Last Hit and Smite also check visible heroes who dash across these arrows or Angela’s fireballs and Cinders. Wuyan can slide along a wall during **Storm and Stress** and catch a projectile that looked clear. A soldier or hero in front can take the hit and leave the soldier behind them available. If the first arrow defeats the blocker, a second arrow can reach the next soldier. A shield or Destiny can keep the blocker in the way. Manual targeting still takes priority.

For **Shark Cannon** and **Burning Sun Arrow**, a visible enemy hero must be in the shot’s path for Last Hit or Smite to predict splash damage. The rocket explodes on its flight line. The arrow explodes on the hero. With two shots in flight, the second can pass a hero who finishes Recall. Even through physical immunity, a direct arrow stun or the rocket’s missing-health magic damage can interrupt Recall. Check the countdown again if the hero turns or disappears. **Sun Arrow → Smite** means the blast should bring the monster into Smite range. **Sun Arrow KO** means the blast is likely to finish it first.

Once **Oak Bolt** leaves Consort Yu’s bow, Last Hit tracks soldiers moving into or out of its path. Each enemy pierced reduces the next hit by 15% of the original damage, down to 40%. A soldier that dies before the bolt arrives leaves its power intact.

Last Hit checks whether a marching soldier will enter or leave **Soul Impact** before the wave reaches it. **Strike a Pose** can stop a soldier in another spell’s path. Each **Heartbreaker** heart counts once it picks a target. The guide follows the heart as the soldier moves and applies Captivate to later hits.

When Gao uses **Strike**, Last Hit checks the dash from his retreat point through the area beyond his landing. A stun before he lands can make the original soldier safe to target again. After he lands, the attack stays in place briefly and can catch a soldier walking in.

For **Split**, the white HP bar and Last Hit helmet account for soldiers walking into Gao’s opening cut. The shadow counts once it picks a soldier. If either hit will defeat your target before your attack lands, Last Hit can switch to another soldier. You can still choose a target manually.

When an ally throws **Sling**, Last Hit checks which visible soldiers the dagger should reach before a hero stops it. It also checks when each attached mark will detonate. The helmet can switch to another soldier if either hit will finish your target first. A manual selection stays on the soldier you chose.

For **Arrows of Gold** and **Winter Is Here**, Last Hit tracks each visible soldier’s next eligible pulse. A soldier entering late can take damage between hits on its neighbors. A blocked pulse spends that soldier’s turn. Last Hit also checks a released **Frigid Prison** and applies the freeze bonus to each of Wang Zhaojun’s icicles that lands during the freeze.

After Ying recasts **Starburn**, Last Hit checks the opening **Spin** or **Sweep** separately from the fire left on the ground. A soldier can survive the first strike and still burn before your attack lands.

During **Starburn**, Last Hit checks Ying’s outward pass, each of the four stabs and the return separately. A soldier can miss a stab as it moves, then take the return hit. Watch the helmet for a change of target if Ying turns back early.

During Ying’s **Cloudchaser**, Last Hit checks both the narrow trail and the wider slash at the end. A soldier caught by the trail can’t take the same dash’s damage twice. If Ying is stopped before the slash, the helmet updates.

After an allied Ying releases **Moonslash**, Last Hit checks both cuts. A soldier can march into the first cut late and get launched into the second. The helmet switches targets if the cuts are expected to finish that soldier before your hit.

Last Hit checks **Afterglow** and **Blowfish Grenade** after launch. You can still finish a minion if your attack will arrive first. If the blast will beat your attack or finish the minion on the same tick as your arrow, the helmet looks for another target. For **Air Support**, it checks only shells with a marked landing point.

While Angela channels **Blazing Brilliance**, Last Hit checks which soldiers will be inside the beam on each pulse. The first pulse lands after 0.3 seconds. Later pulses are a quarter second apart. Turning the beam away can make a soldier available again before the next pulse.

Once Devara releases **Divine Judgment**, the Last Hit button checks when and where the orb will explode. A soldier that will die to the blast loses its white bar. If a soldier will survive the blast but move beyond an ordinary melee swing, **Minion leaving range** marks the predicted landing point.

After Cai Yan releases **Earworm**, the helmet checks the initial throw and the remaining bounces. A soldier can pass the note on even if that hit defeats it. If an allied arrow clears the soldier first, the note can travel straight to the next target. Last Hit and Smite follow visible movement through Thunderblaze, Valiant Charge and Wukong’s staff lunge. A stun can stop the next step and change who receives the bounce. The estimate stops if the selected target disappears from sight.

When Sun Bin releases **Time Bomb**, the helmet follows the first visible interceptor. The blast moves with a marching soldier or a visible hero using Valiant Charge, Thunderblaze, Blade Tempest or Wukong’s staff lunge. If Dian Wei carries the bomb, **Leap of Fury** can bring it into range during the backstep or the forward leap. A bomb already attached to Lu Bu follows him through the air. A bomb on Wukong follows **Nimbus Cloud** until he lands or the flight is interrupted. If Arthur carries it, track his **Might of Excalibur** landing before using Smite. It can burst over a camp before he lands. If the carrier falls to a visible ranged basic attack, **Volley**, **Burst**, **Earworm** or **Time Lapse**, the bomb goes off on that hit. A lethal hit from the throw itself can also cause an immediate blast. **Last Hit** and **Smite** account for **Sling**, **Soul Impact** or **Oak Bolt** wounding the first visible hero before the bomb attaches. A shield or a death save can keep the carrier alive and delay the blast. Check for **Bomb burst KO** before spending Smite. **Time Lapse** hits on landing and again five seconds later at the same spot. You can still take the last hit if your attack will land before the blast. Hidden blockers, a cleanse or a sudden change of direction can change the timing.

Against a wave, you can sometimes land an arrow before an allied Angela’s **Scorching Barrage** catches up. The helmet checks all five paths and counts repeat hits and Burning stacks. A blocker can dash into the path with **Burst Ram** or **Cloudchaser**. If they dash clear or fall to an early fireball, the remaining shots can reach the minion or monster behind them. The Smite estimate uses the same check. For **Chaos Cinders**, it checks where the orb will stop and which visible minions will stay inside the drifting vortex. The white bar can disappear before impact if Angela will finish the minion first. A hidden blocker or a hero stepping into the path can change the outcome.

Once Xiao Qiao releases **Blossoming Fan** or **Honeysweet Breeze**, the white bars and helmet follow visible minions through both fan passes and all six wind checks. A turn can bend the fan’s return. A hero defeated on the way out can’t weaken the return. If that hero carries a Time Bomb, the early explosion can finish a nearby soldier. If Xiao Qiao falls, the fan disappears but a released wind can still finish a minion. Hidden units and changes in movement can affect the estimate.

The helmet checks each minion’s own timer for Arthur’s **Whirling Strike** and the seal left by **Might of Excalibur**. His shields follow him, even during a charge or leap. The seal stays where he landed. Both check for soldiers entering or leaving the circle every 0.1 seconds. A soldier that leaves and comes back keeps its own 0.9-second timer between hits. A hit from the shields on the same tick as your arrow can take the minion first. The helmet also checks sword swings and **Valiant Charge**. You can still aim at a specific minion to keep it selected.

When an allied Wukong dashes, the helmet checks which visible unit will intercept **Furious Advance**. When an enemy Wukong vaults over a target, he can intercept attacks on the way to your last hit. Check the helmet again before firing. A soldier can move into the path or die before Wukong reaches it. If an earlier hit brings a minion below 15% HP, the dash can execute it before your next shot. Once **Golden Cudgel** lands, the helmet checks whether the soldier will enter the ring before the last pulse. It also counts staff swings that can hit several minions. A moving blocker or an interrupted swing can change the prediction.

The helmet tracks **Vortex Brand** once the blade leaves Kaizer’s hand. A dashing hero can intercept the blade or deny the isolation bonus on **Blade Tempest**. If a tower shot removes a blocker first, the next hit can reach the soldier behind it. It follows bounces between visible units and ignores the return. Both **Blade Tempest** cuts count while they can still reach a minion. For Kaizer’s own next swing, the helmet follows marching soldiers and checks whether a blade or an earlier shot will remove a nearby minion in time for the isolation bonus. **Lead moving targets** also accounts for a visible hero’s recent steps. For blade bounces and both cuts, the helmet now follows visible soldiers as they march into or out of reach. A sudden turn or interruption can change the result.

When an allied Devara starts a punch, the helmet checks which soldiers will survive it. Her enhanced punch can catch a second soldier in the same swing. If she loses her target or gets interrupted, check the helmet again.

**Stand still to finish** means steering would take you out of range before the queued swing or cut Luban No.7’s Suppressive Fire short. Release the stick or movement keys, then tap the helmet when it lights up. Keep still for the remaining rounds. The estimate includes allied shots already in flight. A moving target or a new attack can still change the outcome.

An [orange exclamation mark](map.md#tower-attacks-and-warnings) warns that the attack could hit a defender and draw tower or crystal fire. This also turns a risky last-hit estimate orange. A safe angle may leave just one button marked.

The tower button lights up when an unlocked enemy tower or crystal in range can take damage. Check the blue ring on Attack for the next swing. Reduced motion keeps the steady light and skips the four animated layers. Toggle these indicators in **Last-hit, tower, camp and sharing hints**.

Tap **Tower** or use its keyboard shortcut (default **C**) to attack a structure. Pointing at a valid structure selects it. Otherwise the button prefers the nearest structure you can damage, with one exception. If the next hit can finish the crystal, **Tower** targets it even when a tower is closer. A tap in the last 150 ms of recovery can reserve that hit. Your hero lock and normal **Attack** priority stay in place.

**Queue final hit** means you can tap now to reserve a finishing attack. **Final hit ready** means the attack can start on the next step. Narrow phones show **Final hit**. Both cues show the crystal’s HP and give the Tower button a gold ring. If you’re moving out of range, stop when the warning appears. Pointing at a different tower clears the cue. With the basic attack layout, the cue appears only when Attack would select the crystal. Turning off **Last-hit, tower, camp and sharing hints** hides the cue and keeps the targeting rules.

The estimate uses the first hit without minion cover or bonus item triggers. It counts repairs up to the impact, including recovery, windup and projectile flight. It checks range when the swing starts and damage modifiers when it lands. If contact timing is unknown, the estimate allows one second for the hit. Movement, control effects or new protection can still change the outcome.

Run `.work/env/bin/python tools/attack_buttons.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the regions, colors, particle curves and textures.

### Movement joystick

**Settings → Layout → Movement joystick** has the three stops from the APK’s `JoystickMode` slider. Tap a label, drag the handle or use the arrow keys. The lobby applies changes on Save. Pause applies them immediately.

| Mode | Where to start | What moves |
| --- | --- | --- |
| Not Fixed | On the wheel or nearby open ground | The base appears at your touch and follows when you drag beyond full travel. |
| Fix Visual Only | On the wheel or nearby open ground | The visible base stays put. Steering starts at your touch and the hidden center follows the same way. |
| Fully Fixed | On the wheel | Steering uses the center of the visible wheel. |

**Joystick dead zone** controls how far your thumb can drift from center before you start walking. Drag the dot in the test pad to see **Stopped** inside the blue circle and **Moving** outside it. Choose **Off** for the original response or set a radius up to 40% of the thumb’s full travel. For example, at 20% on a stick with 40 pixels of travel, moving up to 8 pixels keeps Recall active. Beyond that, your hero walks at normal speed.

The zone follows the steering center in both floating modes. Returning to it stops manual steering while you keep aiming with a second finger. It has no effect on the keyboard, camera, skill aim or attack controls.

The browser keeps Fully Fixed as its default. Older Follow settings map to Not Fixed. Moving the wheel in the layout editor also moves the starting area for both floating modes. The game uses the touch region from `Form_Battle_Part_Joystick`, roughly 44% of the screen width and 65% of the height from the lower left. Visible controls take priority. The browser fits this region inside the safe area and uses compact spacing in portrait.

At 1136 × 640 the movement wheel is 240 units across, with a 90-unit thumb and 80 units of travel. The base mirrors a quarter sprite. The heading light mirrors a half sprite and turns with your drag. The browser uses the prefab’s 60% fade value at rest and carries the floating center when the thumb reaches its visual travel limit. The thumb and light follow screen coordinates while the movement direction accounts for the tilt of the map.

Run `.work/env/bin/python tools/joystick.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the control settings, English mode labels, movement, camera and attack panels, and their atlas sprites. The detached texture streams were matched visually.

Touch matches start with the joystick on the left and attacks and skills on the right. Hold a skill still to preview automatic targeting. The indicator tracks moving targets until release. Drag to aim manually, or release over Cancel to stop casting. Hold Attack for repeated basic attacks. On hybrid devices, using the other input layout clears pending movement and aim.

When the browser sends several finger movements together, the game uses their timestamps to follow quick turns and slides between attack buttons. A swipe off a health bar, skill upgrade or Quick Buy button and back still cancels the tap.

Diagonal joystick and skill drags follow the direction on screen. The controls account for the camera tilt while keeping movement speed and cast distance in map units. WASD follows the map axes, so W + D follows mid lane.

All three joystick modes use the [Season 15 movement adjustment](https://www.memuplay.com/blog/honor-of-kings-s15-the-grand-venture-everything-you-need-to-know.html). A centered touch starts neutral. With the dead zone off, even a one-pixel drag selects a direction, and releasing the stick stops movement.

If you flick the stick and lift between two combat ticks, the game keeps one step. Lu Bu’s sweep and thrust, Liu Shan’s smash and spin, and Wuyan’s hammer preview include that step. Ground warnings also show when a flick will carry you into or out of a marked area. A stun can prevent the step, and a hit due on the very next tick lands before you move.

### Multitouch and rotation

You can steer, aim a skill and attack with three fingers. The skill keeps its aim until release, including when [Precise Basic Attack](#precise-basic-attacks) is enabled. The separate minion and tower buttons stay available during skill aim.

On the [Teleport destination map](map.md#river-objectives-and-portal), hold and drag to inspect a target, then release to go. To pick one minion out of a group, use the previous and next buttons and tap **Go**. If you change destinations while holding **Go**, release it and tap again to confirm the new target. **↑** and **↓** change lanes, **←** and **→** cycle through targets and **Enter** confirms.

You can tap Recovery or Gao Changgong’s Shadow while steering. Either thumb can touch down first. The same gesture opens the Teleport map. For Recall or Teleport, return the stick to center first because movement interrupts the channel. If you’re still steering or holding Attack, a prompt tells you which control to release. You can still select a destination while **Go** is dimmed. Release the control, then tap **Go** or retry Recall. A quick attack or stick flick you already released won’t cancel a newer channel. These taps work with skill descriptions on or off. Sliding away and back cancels a tap on these controls, a quick purchase or a skill upgrade.

If the phone rounds your position when you lift, a stationary tap keeps the last position of your finger. This applies to utility buttons, unlearned skills, upgrades and Quick Buy. A swipe beyond the tap limit still cancels the command.

When the browser toolbar moves or the phone’s safe area changes, most controls stay under your finger until you lift it. The next gesture uses the new layout.

| While you’re holding… | What stays in place |
| --- | --- |
| Movement, aim or Attack | The joystick, Cancel circle and camera controls stay under your fingers. You can keep steering, aiming and attacking. |
| Recovery, Recall, equipment skills, Shadow, Teleport or a skill upgrade | The button stays in place until you release it. |
| Quick Buy | Both offers stay in place until the last finger lifts. |
| The minimap or a quick signal on it | The minimap stays in place until the last finger using it lifts. |
| A signal or route on the expanded map | If the map shifts, **Map moved · Tap again** cancels the old gesture. Tap the new location to continue. |

If the game buys an item or upgrades a skill automatically during a tap, releasing the button won’t spend gold or a skill point twice.

**Rotating your phone cancels held touches.** The game loads the saved layout for the new orientation. Lift your fingers and touch again to resume. Releasing an old touch won’t buy an item or activate a button.

## Camera

Choose **Settings → Layout → Camera movement** in the lobby or pause menu. The default is **Swipe**. You can keep moving or attacking while you look around.

On touch, **You** shows your own health whenever your hero is off screen. If you take damage, **Hit** shows the HP lost on the latest hit for two seconds. A hit absorbed entirely by shields leaves your HP display unchanged. Release a teammate portrait or the minimap to return to your hero.

| Option | How to use it |
| --- | --- |
| Swipe | Drag the field with a free finger. The view follows your hero until the drag begins. Release to resume tracking. |
| Dynamic sensitivity | Swipe slowly to inspect a small area or quickly to move farther. |
| Camera shift button | Drag the camera icon to look ahead while your hero moves. Slide back toward the center for a shorter shift. Lift to keep that view or tap the icon to recenter. |
| Wheel | Touch open ground in the upper right. In portrait, start below the teammate row, about a third of the way down the screen. Push the thumb toward the rim to pan continuously. Pull it inward to stop or release to return. |
| Off | Disable field drags and edge scrolling. The minimap, teammate views and arrow keys remain available. |

**Camera sensitivity** runs from 0% (Slow) to 100% (Fast). Tap the track, drag the thumb or use the arrow keys for one percentage point at a time. With dynamic sensitivity off, 50% keeps the terrain under your finger. The browser maps existing Slow, Normal and Fast preferences to 0%, 50% and 100%, preserving their 0.65×, 1× and 1.65× speeds. Turning movement off keeps the saved speed.

In **Settings → Skills**, enable **Follow skill aim** to look farther along a long shot. The camera responds to touch aim on the same frame as the indicator. Short placements already in view keep your chosen camera shift. Casting or cancelling returns to that shift. A manual view takes priority.

On desktop, use the middle mouse button or **Alt + left drag**. Click **Follow** beside the minimap or press backquote to toggle **Free** mode. Free mode keeps the view where you drag or click the minimap. Pan with arrow keys or move the mouse to a screen edge. Hold a teammate shortcut to peek, then release to return. An ongoing right drag or beam keeps its heading in Follow and its ground target in Free. Move the mouse to adjust either one. A new click still targets the field you see. **Home**, death or switching to touch restores Follow mode.

The APK’s `Form_Battle_Part_CameraMove` supplies the 349 × 260 input region, 145-unit wheel, 49-unit thumb and 47/50 response and travel radii. The camera button uses a 48-unit icon and a 180-unit backdrop. Its touch area expands on small screens. The lobby and pause menu ask for confirmation before switching between Wheel and incompatible options, as described by the APK’s English messages.

The main camera stores a movement rate of 20 and an edge hover offset of 10. The browser interprets these as scene units per second and CSS pixels. At 50%, full wheel and keyboard input cover about 18 map units per second (20 ÷ 1.11), including diagonal movement. Each wheel direction contributes only for the time it was held. The sensitivity curve, shift limits and portrait framing are browser estimates. The [camera shift notes](https://www.taptap.cn/moment/98570111845140465) and [swipe update](https://www.taptap.cn/moment/128967790387266875) describe the Chinese edition.

## Skill aim

**Settings → Skills → Skill Buffer Zone** controls how far you must swipe to aim manually. After dragging, return to the blue circle to use smart targeting again. A fixed wheel also shows a dashed circle at an off-center first touch. Returning to either spot lights the center. The circles use the same radius as the touch controls, even if you change the size of the skill wheel. Try it under **Try touch aiming** without spending mana.

The APK’s English help describes the release rule. Its buffer demonstration uses the same point and circle on the Attack button and three skills. The browser uses separate preferences for skills and attacks. Both use the panel’s 3–8 scale and start at 5. A skill value of 5 corresponds to 10 CSS pixels here. The APK does not establish a separate numeric scale for skills.

**Settings → Skills → Lead moving targets** is off by default. Turn it on to aim a tap ahead of a running hero, including a hero you have locked. Dragging still places the spell where you aim. A direct portrait selection uses that hero’s current position.

Hold a supported spell to see a dotted path from a visible hero to their estimated position at first impact. A cyan diamond means your aim covers that position. A coral diamond means they could escape. If the end of the path is offscreen or behind a control, an arrow of the same color points toward it. The estimate uses recent visible steps and follows walls. It resets when you lose sight of the hero. A sudden turn, stop or change in speed can still make a shot miss.

Lead works with Wang Zhaojun’s three spells, **Honeysweet Breeze**, **Arrows of Gold**, **Blowfish Grenade**, **Shark Cannon**, **Earworm**, **Time Bomb**, **Time Lapse**, **Divine Judgment**, **Shock and Awe**, **Hurricane Hammer**, **Take It for a Spin**, **Afterglow**, **Burning Sun Arrow**, **Blossoming Fan**, **Vortex Brand**, **Burst Ram**, **Thunderblaze**, **Cloudchaser**, **Strike**, **Impaling Thrust**, **Moonslash**, **Soul Impact**, **Oak Bolt**, **Scorching Barrage**, **Chaos Cinders**, **Blazing Brilliance** and **Wings of Judgment**. When possible, the browser tries to cover both a stop and a continued run. For Shock and Awe, Wuyan can only rotate the landing point. With Group aim also on, an unlocked tap can favor several projected hits. Try [moving targets in Practice](setup.md#mid-lane-targets).

For [Garuda](heroes.md#garuda), **Lead moving targets** compares a direct shot with aiming ahead at the start, middle and end of the first 15 arrows. It accounts for the 0.85-second windup, your movement and visible blockers. Hold **Wings of Judgment** still to see the estimated hits. Lead can aim ahead of a visible **Nimbus Cloud**. Even with Lead off, the preview follows the flight and shows where an arrow could interrupt it. A shielded hit grounds the rider. Shroud can keep them airborne. A queued tap checks the runner again when the skill fires. After release you can move to shift where the arrows start, but their heading stays fixed. Drag **Flash** during the barrage to preview the new lane and hit count. Arrows in flight stay on their original paths.

For [Xiao Qiao](heroes.md#xiao-qiao), hold **Meteor Storm** to check the first target pool and damage. Your held direction moves the search circle. A visible enemy dashing across the edge can enter or leave the pool before the search, even with Lead off. Try **Practice → Targets → Pair**. After casting, the gold notch on the timer marks the next search. The status line and skill description show the next search number and likely choices. The gold star on an enemy marks a meteor already falling. Last Hit accounts for that meteor if it will hit a soldier before your attack.

For [Daji](heroes.md#daji), hold **Strike a Pose** to see where the heart should catch a runner. Hold **Heartbreaker** to check the five draws. The solid circle shows the 8-unit cast range. The dashed pink circle marks the first heart’s 9-unit search area. Each heart checks again from Daji’s position when it launches. The ring and charm indicator move to the projected cast position while you steer through a silence. Even with Lead off, the preview follows your steering and visible enemies using Blade Tempest, Thunderblaze, Valiant Charge or Wukong’s staff lunge. A marked Strike a Pose keeps its target while queued. Heartbreaker checks the targets in range again for each heart. **No target at cast** warns that nobody will be in range when the queue releases. Retreating can leave fewer hearts in range. **Aim lock breaks** means the queued charm will lose its mark before release. With Lead on, the diamond marks the runner’s position at the last draw. Coral means they could be outside by then. Try **Practice → Targets → Strafe → Line**. When one hero runs out of range, **1 in 3 → 1 in 2** shows how the odds change for a hero still inside. The status line names the hero whose odds you’re reading.

Turn on **Settings → Skills → Group aim on tap** to try to catch several visible enemy heroes with one skill. Hold the skill still to check coverage, then release. Drag to choose a different spot. A portrait selection, target lock or mouse aim keeps its usual placement. The setting starts off.

For [Garuda](heroes.md#garuda), Group aim can turn **Wings of Judgment** slightly to hit another hero. It keeps the predicted hits and health damage on your priority target. Try **Practice → Targets → Strafe → Pair** with both aim settings on. Hold the skill still to see the number of heroes in the spread. Gold marks your priority target and green marks the other hits. Protection and knockout warnings keep their own colors.

Hold or queue Devara’s **Thunderblaze (Q)** to see its full damage area. The arrow ends at her landing point, up to 3.52 map units away. The blue outline extends another 3.5 units ahead. During the 0.2s dash, each enemy can take magic damage once. **Hit in** counts down to the first predicted contact with the selected target. **Dash only** means no visible enemy is in the predicted path. With **Lead moving targets** on, tap to catch a runner or drag to set the direction yourself.

Against a visible Kaizer, **Strike**, **Thunderblaze** and **Cloudchaser** check both steps of **Blade Tempest**. **Kaizer dashes clear** means the attack would miss. With **Lead moving targets** on, bring your thumb back to the center to try a different angle. **Kaizer interrupts Strike** means his launch can stop Gao before the hit.

With **Group aim on tap** on, Thunderblaze can turn slightly to catch another visible hero. A lock keeps the focus on one hero. A portrait pick or movement-directed dash keeps your chosen heading. The assist skips turns that would take you deeper into tower range or change which side of a wall you land on.

At **6 Resolve**, queue a free second dash during the first. Its preview starts at the first landing and accounts for a shield the first hit could trigger. Watch for **Crosses tower range** even if only the turn between dashes is inside the ring.

For [Devara](heroes.md#devara), try **Q → E**. Hold Divine Judgment during Thunderblaze to aim from the dash landing. A small blue ring marks where the orb will start. A soldier can slow the orb and still walk out of the blast. The dotted paths show where visible units are expected to be when it explodes. The guide stays visible while the orb is queued. **Kaizer dashes clear** means his dash takes him outside the blast. Drag to adjust the angle or return to the center of the button to try automatic aim. Lu Bu can slow the orb before takeoff and still dodge the blast. If he jumps first, the orb continues until it meets another unit or reaches full range. **Landing** marks a hit at his destination. **Hit in** includes the queue delay. If several heroes are in the circle, check their health bars for predicted damage.

Hold **R**, drag **Millennium Echo** on touch or steer during the flight. The dashed blue ring shows lightning range and the smaller dashed ring marks the next likely target. The gold circle shows where the landing blast will hit if you stop steering now. Watch the smaller ring as an enemy dashes. The next bolt can catch them before they leave the landing area. **Return in** means you’re over a wall. The gold line leads back to the last open ground. The count includes visible enemies in the landing area. With **Lead moving targets** on, it uses their expected positions at landing.

The next bolt and landing guides follow Kaizer’s **Blade Tempest** even with Lead off. Against Devara, aim **Flash** to check whether you’ll escape the next bolt or land inside the blast. **Clears Echo** means your current route takes a hit that the blink avoids. A nearby ally can draw the next bolt instead.

For [Sun Bin](heroes.md#sun-bin), Lead checks whether a hero, soldier or monster will catch the projectile. Time Bomb can aim past a blocker. With Group aim on, Time Lapse looks for a field that hits several heroes while keeping the selected hero inside. If nobody is in the normal search range, either setting lets a tap reach a visible hero with the outer edge of the field. Flash during the throw moves the launch point and preserves the direction.

**Bomb in** names the first visible carrier. **Field in** counts down to the opening pulse of Time Lapse. The circle marks where the field opens, even if the throw reaches its limit without hitting anyone. **Takeoff dodge** means Lu Bu can evade the shot. **Landing** means the bomb or opening pulse can catch him at his destination. Check the skill button’s accessible description for each visible hero’s predicted damage.

For [Xiao Qiao’s Blossoming Fan](heroes.md#xiao-qiao), Lead checks the outward and return passes separately. Even with Lead off, the guide follows an enemy already moving through Blade Tempest, Valiant Charge, Thunderblaze or Wukong’s staff lunge. With Group aim on, a tap tries to keep both hits on your target while catching other heroes. Soldiers crossing the path can reduce later hits. Keep moving while you aim to see where the throw will start. The dashed return path bends toward you and accounts for the speed boost from the first unblocked hit. Change direction or Flash after launch to redirect the return.

For [Angela’s Scorching Barrage](heroes.md#angela), Group aim tries a different focus distance or a small turn when another hero blocks part of the volley. It prioritizes the number of fireballs that reach the selected hero. With Lead on, each fireball stops at the first hero expected to cross its path. The badge shows how many fireballs should land and how much HP the hero could lose. To set the focus yourself, drag toward the point where the five paths should meet.

When you queue one of Angela’s spells, the guide stays visible until the spell fires or you cancel. During a short silence the guide follows any steps you take before casting. You can walk as **Scorching Barrage** forms without moving its firing lanes. **Chaos Cinders** holds you still for 0.2 seconds. Tap Barrage during that time to fire it as soon as the orb launches. The damage badge estimates the selected spell on its own. Other attacks can change the outcome.

If a queued ground marker or a predicted dash hit overlaps the lower half of **Cancel**, the label moves to the top of the button. Tap anywhere in the same circle to cancel.

When an enemy uses **Blade Tempest**, **Thunderblaze**, Arthur’s **Charge** or Wukong’s staff lunge, the rings for **Shock and Awe**, **Hurricane Hammer**, **Afterglow**, **Blowfish Grenade**, **Honeysweet Breeze**, **Arrows of Gold** and **Frigid Prison** check where the enemy will be at impact. **Dash path** marks the predicted hit position. **Kaizer dashes clear** means he’ll be outside the circle by the time the attack lands. Drag to keep the circle where you place it.

Angela’s hit counts follow **Blade Tempest**, **Valiant Charge**, **Thunderblaze** and Wukong’s staff lunge even with **Lead moving targets** off. A direct **Chaos Cinders** stun can stop a dash. A splash leaves the target free to complete it. Turn Lead on to let a tap aim ahead, or drag to keep your chosen direction.

Hold **Blazing Brilliance** and steer to see where the first damaging pulse will land. The beam can turn before that first hit. A quick flick during the queue can move Angela without turning the beam. Keep steering through release to sweep the beam across a target. The hit count checks where each visible target will be on each pulse, so a dash can carry a hero into the beam after the first hit.

For [Angela’s Chaos Cinders](heroes.md#angela), Group aim checks both sides of a blocker for a clear stun. When two angles give the same result on your target, it favors the one that catches more hits on other visible heroes. With Lead on, the preview accounts for a minion walking into the shot. A runner can escape the orb and still be inside the opening vortex. In that case a tap can aim ahead for splash damage and a slow. Only a direct hit can stun. It estimates hits and HP loss as runners slow down or stop under the stun. A runner who turns back into the vortex can take extra hits. A drag or portrait selection keeps the direction you choose.

With Lead on, [Cai Yan’s healing circles](heroes.md#cai-yan) use recent movement to estimate who will be in range at each pulse. Even with Lead off, the preview follows an ally already in **Thunderblaze**, **Charge**, Wukong’s staff lunge or **Blade Tempest**. It also tracks **Burst Ram**, **Cloudchaser**, **Starburn** and Dian Wei’s leap. When Wukong vaults over a visible target, the contact point and the airborne steps count separately. Hymn and Tune check the first pulse, one tick after a queued cast. Tune’s gold label includes the bonus to both defenses, even when earlier healing fills the recipient’s HP bar. Sun Bin’s **Time Flux** checks the ally’s position on release.

When aiming **Blade Tempest**, watch the diamond on an enemy already dashing. The damage estimate checks both slashes and whether another enemy will be close enough to cost you the isolation bonus. With **Lead moving targets** on, a tap can aim ahead if both direct slashes would miss. Drag to set your own heading.

For [Kaizer’s Vortex Brand](heroes.md#kaizer), Group aim tries to keep the 80% opening slow on your chosen hero by throwing past blockers. If a direct hit would miss, it can bounce through nearby visible units. With low health priority and no hero in the usual search range, it can look for a bounce to a hero up to 16 units away. Nearest priority keeps a closer soldier selected. Lead accounts for a runner or a soldier crossing the throw, even with a hero locked. A coral diamond warns when the runner could escape your current aim. Drag or select a portrait to choose the direction yourself.

While **Earworm**, **Time Bomb** or **Time Lapse** is queued, the aiming line and damage preview stay visible. If you keep moving, a line from your hero shows where the throw will start. Changing direction updates the forecast. The short Time Bomb and Time Lapse captions show the countdown and the carrier. The skill button’s accessible description also announces a predicted dash hit. **Dash path** shows where the throw will meet an enemy already moving through a dash. **Dashes clear** means the throw will miss that enemy.

For [Cai Yan’s Earworm](heroes.md#cai-yan), Group aim keeps a clear shot at your chosen hero. If an enemy blocks the line, it tries either edge of the shot and other visible units that could carry the note to that hero. When you prioritize low health and no hero is in the usual search range, it can also find a hero up to 16 units away through a bounce. Aiming manually still shows the predicted sequence. With Lead on, a tap accounts for soldiers crossing the line during the throw. The numbers update as the note travels. Gold marks the next expected hit.

Hold **Soul Impact** or **Oak Bolt** while moving. If you release during a short silence, the line stays visible while the cast waits. Turn the joystick to change your predicted firing position. Against an enemy already dashing, the gold ring marks where the shot should meet them.

Try **Practice → Targets → Pair** with [Daji](heroes.md#daji). Hold Soul Impact to see how soon the wave will reach each hero and how much HP they stand to lose. Group aim turns the wave to catch both when possible. With [Consort Yu](heroes.md#consort-yu), try **Line**. Oak Bolt looks for extra hits while keeping at least the same power on your chosen hero. When two paths hit the same number of heroes, it favors the clearer shot. Each label shows the percentage of the bolt’s power left at that target and the estimated HP loss.

Both guides work with Group aim off. They follow your drag and update during the windup, including when you aim Flash. With Lead off, the guides assume visible targets stay in place. With Lead on, they check each visible unit’s projected position as the shot passes. A soldier crossing in front can reduce Oak Bolt’s power. A soldier stepping into the back of the bolt after it hits your target cannot weaken that earlier hit. Hidden enemies and sudden turns can change the result.

Try **Practice → Targets → Strafe → Triangle** with both Lead and Group aim on. In Step mode, advance six steps, then hold the first skill. The dotted lines show where the heroes are expected to meet the shot. Drag away to take over and return to the center for tap aim. Release and advance 39 steps, then check **Damage → By target**.

Try **Frigid Prison** with two enemies close together. The gold ring marks the first target chosen under your targeting preference. Green rings show other heroes inside the circle. For **Afterglow** and **Shock and Awe**, gold instead marks everyone in the stronger center. If the first target already takes center damage, group aim keeps that bonus. Rings stay under each hero. Their colors reflect projected hits when Lead is on.

For **Wuyan**, dash toward **Practice → Targets → Pair** with **Storm and Stress**, then hold **Shock and Awe** during the dash. The circles show where the hammer will land, even if a wall shortens the dash. **Slam** counts down to impact, including time spent waiting to cast. A short drag still places the center 2.5 units ahead. The center deals 50% extra damage.

Try **Hurricane Hammer** against **Practice → Targets → Line**. Hold the ultimate to preview the first pulse, then release and aim **Storm and Stress** along the line. The teal circle follows the next pulse, even partway through a dash. Walking or aiming Flash also moves the preview. Turn on **Lead** to account for visible enemies moving before impact.

**Hammer** counts down to the next hit. Each HP label covers just that pulse. **Edge** deals 50% more damage than **Inner**. The eight pulses land 0.4 seconds apart. The browser estimates the stronger band as the last half unit of the 3.5-unit radius.

A range such as **−760–1160 HP** means petrification could trigger Ice Armor before the hit. The health bar shades the lower loss. **KO possible** means that shield could save the target. The game rolls for petrification only on impact.

For **Liu Shan**, hold **Robo Smash** and steer. The box shows where the fists will meet after the 0.3-second windup. It follows your movement until the hit. Hold **Flash** during the windup to turn the box from the landing point. With **Lead** on, trails show visible enemies crossing the edges. Each hero’s label shows the expected stun and HP loss or the protection that stops them. If a spin pulse also lands before or with the claw, **2 hits** shows the combined HP loss. A hero outside the rotor can still take the claw hit alone. The forecast drops each hit as it lands.

With **Lead moving targets** on, tap **Robo Smash** to aim ahead of a visible runner. The turn accounts for your own steps during the windup and can catch a runner with the corner of the box. It keeps a stopped target in reach when both positions fit. A hero lock allows Lead and prevents group turns. Drag to choose the heading yourself, or tap a portrait to aim at that hero’s current position.

Hold **Take It for a Spin** to preview the first hit. The six pulses start after 0.6 seconds and land half a second apart. The first, third and fifth can slow enemies. Each hero’s label shows the next pulse’s estimated HP loss and any slow that would apply.

Steer or aim Flash to see where the next pulse will reach. With **Lead** on, the guide follows visible runners. The HP estimate includes an earlier **Robo Smash** or **Overcharge** slam. On the same tick, the claw and slam land before the rotor, so a single Shroud can block both the opening strike and a simultaneous pulse. The damage ring clears after the sixth hit while the animation finishes.

For **Xiao Qiao**, hold **Honeysweet Breeze** to see which heroes the whirlwind can launch and how much HP they could lose. The countdown includes time spent waiting to cast. With **Lead** on, the guide follows visible movement through all six checks, including enemies who enter after the whirlwind opens. Drag to place the circle yourself. After release, the countdown follows the next predicted hit and each hero’s label clears after contact. **Lu Bu dodges** means his takeoff will prevent the hit. You can still aim at his landing circle if he will touch down before the whirlwind ends.

Try **Pair** in Practice with **Group** on to launch two heroes with one tap. **Shielded** can still mean a launch. **Resist** means the target can take damage but stay on the ground. The estimate accounts for a fan already in flight and meteors already falling on that hero.

For **Garuda**, hold **Arrows of Gold** to see how much HP the next pulse could take from each visible hero. The **Arrows** countdown includes time spent waiting to cast. A separate timer on a hero means their next pulse lands later. The slow appears next to the countdown when every marked hero can be slowed.

Try **Practice → Targets → Pair** with Group aim on. A tap can slow both heroes up to five times. Each hero’s label updates after a pulse, even when a shield absorbs the damage. Turn on Lead to see when a moving hero could enter the circle after the first strike.

Over a wave, **Pulse · KO** marks a minion the next hit of **Arrows of Gold** should finish. **Storm · KO** does the same for **Winter Is Here**. The guide checks one half-second repeat window at a time. A separate countdown marks a later hit. Nearby minions can also show **Burst · KO** if Wang’s shield will finish them before the storm begins.

Hold **Afterglow**, **Blowfish Grenade**, **Shattered Ice** or **Frigid Prison** over a wave. Rings mark visible minions expected to take damage, and the shaded part of each health bar shows the expected HP loss by impact. **KO** marks a finishing hit. The skill button’s accessible description gives the total minions hit and predicted KOs. The estimate follows moving soldiers and can change if another attack lands first.

For **Hou Yi**, hold **Afterglow** to see **Center** or **Rim** and the estimated HP loss on each visible hero. The rim deals half the base damage and applies half the center slow. The countdown includes any queue delay. The rings follow your movement while you wait to cast, then stay at the chosen point. Getting interrupted during the draw cancels the shot. Once the field appears, it can still hit.

Try **Practice → Targets → Pair** with Group aim on. A tap can catch Arthur in the center and Angela on the rim. Hold and drag away to see both estimates clear. In Step mode, release a tap and advance eight steps to see the field, then 15 more to see the damage. Turn on Lead and select **Strafe** to follow a moving target up to the last step before the hit.

For **Luban No.7**, hold **Blowfish Grenade** to check who will lose HP and who will be revealed. **Sight 2s** means the landing area stays visible for two seconds, even on a miss. **Stops Strafe** warns that throwing now will cancel the remaining rounds of Suppressive Fire. Let the last round fire first to keep all three.

With Group aim on, try **Practice → Targets → Pair**. A tap can reveal both heroes. Drag the circle away to clear the estimates. In Step mode the grenade leaves Luban’s hand after three steps and hits 15 steps later. An earlier Air Support bomb can use up some of a shield or trigger Shroud before the grenade arrives. With **Lead moving targets** on, the grenade preview also accounts for a shell slowing a fleeing hero and for a slow wearing off during flight.

Hold any of [Wang Zhaojun’s skills](heroes.md#wang-zhaojun) to see estimated HP loss on visible enemy heroes, even with Group aim off. The countdown includes any wait to cast. You can keep steering while silenced. The circles show where you expect to cast when the silence ends. After you cast, the timer follows the spell through impact. **Freeze 1.9s** is how long the target would stay frozen after impact. **Resist** means the target can ignore the freeze. **Cleanse** means Mana Shield would clear it. Try **Practice → Targets → Line** and drag **Winter Is Here** away from the nearest hero. The label changes from **Burst + 1st** to **Burst** if the hero stays inside your shield burst but leaves the storm. After the shield breaks, the estimate shows the next storm hit for each hero.

**Storm** counts down to the earliest predicted hit. Watch for a separate time on heroes who enter later. **Pulse** shows the HP loss on the next hit, and **Last pulse** means the marked heroes can take only one more hit from this storm. Leaving the circle can prevent the hit. With Lead on, the estimate follows visible movement and accounts for the slow from your shield burst.

The assist also works with **Shattered Ice**, **Winter Is Here**, **Honeysweet Breeze**, **Blowfish Grenade** and **Arrows of Gold**. Wuyan’s hammer keeps its fixed distance. Leaps and dashes keep their normal controls. This browser option uses the [spell shapes and timings](assets.md#combat-action-timings) from the supplied APK.

For close combat, Group aim can turn **Impaling Thrust**, **Souleater**, **Robo Smash**, **Moonslash** and **Roaring Sun · Sweep**. Gold marks your priority hero and green marks other heroes in the attack. Ying’s Sweep uses the landing point during her return. The assist leaves her dash and early spin unchanged.

Ying’s previews track a visible enemy already moving with **Thunderblaze**, **Charge** or a staff lunge. **Starburn** can launch an enemy before their next step. With **Lead moving targets** on, a tap on **Moonslash** or **Sweep** can turn toward an enemy entering range if nobody is already in reach. Drag to choose your own direction.

Hold **Impaling Thrust** to see where the blade will land if you keep steering. With **Lead moving targets** on, a tap can catch a hero running through Lu Bu and still cover them if they stop. Drag to set the direction yourself. The countdown and estimated HP loss account for the windup and any shield still active at contact. The preview follows a queued cast and stays visible through the swing. After release, steering or Flash shifts the center but keeps the direction and contact time. Hidden heroes can still be hit.

Against a leaping Lu Bu, **Lu Bu dodges** means your strike would arrive while he’s in the air. Aim for his landing circle and look for **Landing** to time a hit as he touches down. **Lu Bu interrupts Smash** warns that his knock-up will stop a queued Robo Smash before it starts.

While aiming **Strike**, **Thunderblaze**, **Burst Ram**, **Magma Slam** or **Tremor Smash**, watch the projected hit as a hero dashes across your path. Even with **Lead moving targets** off, each attack follows the part of the dash that finishes before contact.

The previews for **Robo Smash**, **Impaling Thrust**, Liu Shan’s spin and Lu Bu’s arena sweep follow both steps of **Blade Tempest**, Devara’s **Thunderblaze**, Arthur’s charge and Wukong’s staff lunge even with **Lead moving targets** off. With Lead on, a tap on Smash or Thrust can pick up a visible hero dashing into range during the windup if there’s no target in range at release. Drag to keep your own heading.

Against a visible Wukong on **Nimbus Cloud**, the previews for **Impaling Thrust**, **Robo Smash** and Liu Shan’s spin follow the flight even with **Lead moving targets** off. Check the diamond to see where Wukong will be at impact. An earlier hit can interrupt the flight and change that position.

Hold **Souleater** to see the shield from up to three visible enemies, including soldiers and jungle monsters. This works with Group aim on or off. A target inside the half-unit gap in front of Lu Bu gives no shield. When you queue Souleater, keep steering to see how the shield changes at release. The count excludes visible enemies your pending Thrust or sweep would defeat. A hidden opponent can still be caught on release. Try it in [Practice → Targets → Arc](setup.md#mid-lane-targets).

If you lock a hero before holding Daji’s second skill or the ultimate of Consort Yu, Arthur or Dian Wei, losing that lock cancels a stationary release. **Target lost · Aim again** appears even if the enemy returns immediately. Swipe to choose a new target or lift to cancel without spending mana or starting cooldown. A manually aimed leap follows its own mark. The browser applies this safeguard in both indicator modes.

**Out of range** and **Target immune** mean you still have the lock. Keep holding to wait for the same hero to come within reach or lose immunity. Releasing during either warning cancels the cast.

**Precise Skill Indicator** changes Daji’s second skill and Consort Yu’s ultimate. A tap still follows your targeting preference. A portrait selection takes priority over a drag.

| Indicator | What a drag does |
| --- | --- |
| Fan-shaped | Selects the enemy closest to the center line inside the 90° fan and within casting range. |
| Precise | Selects the enemy nearest the crosshair inside the highlighted strip. Release on a distant enemy to approach and cast. |

The crosshair marks where you aimed. The gold ring shows which enemy will receive the skill. **Target lost · Aim again** means the mark expired. Lift to cancel or swipe to select a new target. A replacement enemy cannot take the cast while you hold still. During a short stun the queued skill keeps the same enemy. It cancels if that enemy dies, disappears or leaves the aimed region, even briefly.

Hold Kaizer’s **Vortex Brand** to see up to four numbered hits. Release during a short silence to keep the bounce order and catch countdown visible while the throw waits. If a hero dashes across the blade, the first ring moves to the predicted hit. The gold ring marks the first target. Dashed links show the next bounces. Each label estimates HP lost after shields and defenses. **Lead aim** uses visible movement to predict where the blade will meet each runner. A hidden unit can change the order.

**Catch in** follows your current steering through the throw, bounces and return. A sidestep before the blade leaves Kaizer’s hand can change the first hit. This works with Lead aim off. Blocking the first hit prevents the return. A block later in the chain sends the blade back early.

The **Catch** countdown above Kaizer and on the skill’s accessible description updates as you turn. Catching the blade heals missing HP and refunds 30% of the original cooldown. If you see **Out of reach**, turn toward the blade before its 1.5-second return window closes. The preview shows the hit count and leaves out the rewards until a catch is possible.

Hold Kaizer’s **Blade Tempest** to check both cuts. The solid blue outline shows the opening slash. The dashed gold outline shows the second cut, which can launch a hero even if their shield absorbs the damage. Arrows follow both steps around terrain. The small circle marks Kaizer’s landing.

When you queue **Blade Tempest** during a silence, steer with your other thumb. A blue circle marks where the dash will start if you keep moving. The two outlines and the tower warning follow that starting point. You can move again after landing while the second cut can still hit.

Try **Practice → Targets → Line**. Each badge estimates the HP that enemy will lose. A soldier caught in the first cut can reduce the damage to a hero. If that soldier dies, the hero can take the full single-target bonus on the next cut. **Launch in** includes any wait for a queued cast. **Lead moving targets** uses visible movement to estimate who will be in each cut. You still control the dash direction.

Hold **Vaulting Shot** on a visible hero within 7.5 units. With precise aim, selecting a hero farther away can start a walk into range. Mana and cooldown are spent at takeoff. **Stun in 0.3s** marks first contact. The caption shows how many bolts Consort Yu will fire and the target’s estimated HP after the volley. **No stun** means the target can resist the control and still take damage. **Shroud · No bolts** means the leap would be blocked. A queued cast includes the wait in the timer and uses attack speed at takeoff.

Keep the target inside the fan or precise strip while you steer through a silence. **Aim lock breaks** means the queued shot would lose its target, even if the target moves back inside before takeoff. The range ring, aiming strip or fan, return marker and tower warning follow your projected takeoff point. The preview follows enemies using **Blade Tempest**, **Valiant Charge**, **Thunderblaze** or Wukong’s staff lunge. If they resist the stun, watch the bolt count and estimated HP as they keep moving.

For **Nimbus Cloud**, the dotted line follows Wukong’s visible flight even with **Lead moving targets** off. **Out of range at release** means a queued leap cannot start. **Lock breaks before contact** means the leap starts and spends its cooldown, but Wukong gets too far away before the stun. **No bolts before landing** means he can finish the flight before any bolt reaches him. The HP estimate stops at the fountain return.

With **Lead moving targets** on, the dotted line follows the target’s visible stride to the projected contact point. The forecast assumes they keep that heading, accounting for the stun and slow. A dash, a new shield or a turn can change the result.

Consort Yu requires a hero. Daji can also select a minion or monster. When **Move to cast** appears, releasing queues a pursuit. Your hero casts on the first step that brings the marked target into range, even if the target keeps running. The skill costs mana and goes on cooldown when it fires. Tap **Cancel**, steer, attack, select another skill, right-click or press Escape to cancel. The order also ends if you lose sight of the target, it dies or it leaves lock range.

If you queue a skill during a short stun, then steer or give a new movement order, the skill won’t take over your route when the stun ends. It can still fire if the marked target comes into reach. Movement skills keep the direction you released.

The dashed line and small circle show the walk and where the hero plans to cast. The time estimates the walk to that point if the target stays put. **In tower range · ~2.0s** means a two-second walk would end inside tower range. The estimate excludes projectile flight and any movement caused by the skill. **No path in lock range** means the game could not find a walk that keeps the target close enough. Move around the wall or aim at a different target.

During the approach, the game checks the original target even when your hero can’t move. If the target disappears, becomes immune or leaves lock range, the queued indicator clears and **Cast canceled** shows the reason when space is available. No mana or cooldown is spent. You must choose the target again to retry.

The 12.1.1.10 settings list ten heroes for this option. Two are in the browser roster. The browser uses `aimCenter_new` mesh dimensions for the 6.435-unit strip and 0.645-unit cursor radius, and the 16-unit lock range as a pursuit limit. The exact runtime scaling and pursuit rules remain unverified. Enable **Follow skill aim** to move the view along the indicator.

Hold **Q** or **E** with Lu Bu, or drag the corresponding skill on touch. The browser widens the supplied JD_B2_180 mesh to match the 200° sweep and uses the APK line guide for Souleater. Both turn with the aim direction. During an Impaling Thrust windup, aim Flash to see the same swing at the predicted landing, including any adjustment for walls. Liu Shan’s Robo Smash uses the APK line guide to show its rectangular damage area. The artwork assignment is an estimate. The action record supplies the dimensions and offset for the preview, target highlights and strike.

When you drag Arthur’s or Dian Wei’s ultimate, the gold ring marks the enemy selected for the jump. Release without moving to keep the last marked enemy, even if another unit crosses the landing point before the next frame. A final swipe can pick a different enemy. Return to the center of the wheel for normal tap targeting. If the marked enemy dies, disappears or leaves reach before launch, the cast cancels without spending mana or starting the cooldown.

The small cyan ring marks where your hero should land. **Hit in** includes the queue delay and shows the selected hero’s estimated HP after impact. Health bars also show the expected loss for other visible heroes in the strike. Arthur’s estimate covers the sword and first seal burn. Dian Wei’s includes the Rage he gains by removing control effects.

With **Lead moving targets** on, Arthur’s circle follows the runner’s projected position. Dian Wei commits to the rectangle when he launches. A coral diamond and **Likely miss** mean the runner should clear that rectangle. A turn or stop can change the result. Try each ultimate against **Practice → Targets → Strafe → Solo** and compare the estimate with the damage report.

Both ultimates account for Wukong’s visible Nimbus flight even with **Lead moving targets** off. The preview checks his position when a queued leap starts and again at impact. It also counts him if he flies into a strike aimed at someone else.

Arthur and Dian Wei can start their ultimate when the target is within six units. Arthur needs an enemy hero. Dian Wei can also target soldiers and monsters. If the marked enemy leaves range before a queued leap starts, you keep your mana and cooldown.

Against Kaizer, Arthur’s **Might of Excalibur** follows both steps of **Blade Tempest** and the dash from Kaizer’s next empowered attack. The launch from the second cut can interrupt Arthur in midair. Dian Wei’s **Leap of Fury** keeps its direction after release, so Kaizer can cross into the strike or dash clear. Both previews follow **Thunderblaze**, **Valiant Charge** and Wukong’s staff lunge. Queue either attack or **Vaulting Shot** on a specific enemy to keep the landing warning visible until the cast begins.

Circular spells and cones appear beneath the characters. Arthur’s ultimate follows the targeted enemy, while Dian Wei’s marks the point where his leap stops. Wang Zhaojun’s shield burst stays centered on her when she moves the storm. For Wuyan and Hou Yi the inner circle follows the outer one.

The [APK checks](assets.md#check-against-the-apk) cover the `Circle_01A` LOD3 and LOD4 prefabs, `Sector_90A`, `Sector_120A` and `Sector_180` in 12.1.1.10. The exporter projects their UVs, vertex alpha and original emitter sizes once. The detached ASTC sheet is a visual match to `YH_B2_02`. Both renderers scale the outer rim to the hit radius. WebGL uses depth-tested planes and Canvas draws the same projections before the characters. The browser sets the ground height and relative opacity.

### Long-range shots

For Hou Yi’s **Burning Sun Arrow** or Luban No.7’s **Shark Cannon**, hold the minimap with one finger to look ahead and drag the skill wheel with another to aim. Either finger can touch down first. Move the minimap finger to scout without steering the shot. Lift the skill finger to fire. Lifting the map finger first returns the camera and keeps your aim.

**Settings → Skills → Minimap Aiming** offers two responses for these shots. The APK’s English help and [regional aiming notes](https://www.hiwifi.com/news/shouyou/198541.html) describe the two-finger gesture.

- **New Version** is the browser default. Small adjustments turn the shot by about a third of your thumb’s change in direction. A 15° turn restores direct steering. If you drag into Cancel, fine steering stays on while the hold meter is gold. Lifting then fires along the preview line. Returning to the center buffer or completing the Cancel hold resets fine steering.
- **Old Version** follows the skill thumb directly. Single-finger aim and mouse controls also use direct steering.

The browser estimates this curve. The APK supplies the labels and recommended skills. Neither mode locks onto a target.

With a mouse, hold **R** for Hou Yi or **E** for Luban. Point at the field or minimap. Your shot stays aimed at that spot as you move. Press-to-cast and click-to-cast also work on the minimap. Right-click to cancel.

If a shot is queued, keep steering to adjust where you fire from. The guide stays on the field and minimap until the cast begins. A swipe keeps its direction. A tap can turn toward a new target as you move. With **Lead moving targets** on, the preview uses the last visible steps of each runner.

The field and minimap show the same path to the map boundary or first visible interception. The minimap line turns red on a predicted hit. A yellow ring highlights the target portrait. A white circle on the minimap and a blue circle on the field show the blast radius. The preview accounts for Shark Cannon’s close knockback. Moving targets can dodge and hidden heroes can intercept the shot.

When the line meets a visible hero, **Hit in** shows the estimated time until contact, including any wait for a queued cast. The shot can hit a closer hero if their immunity ends while the projectile is passing them, even with **Lead moving targets** off. Read the HP value as health left after the hit. **KO** means the projected hit would defeat the hero. A protection such as Shroud can replace that result. Hou Yi also sees the expected stun duration against a surviving target. The shaded part of the health bar shows projected HP loss in the field and the inset. The guide follows visible dashes and vaults, even with walking prediction off. If a hero dashes clear, look down the line for the next interceptor. Losing sight removes that hero from the estimate.

Against a visible Lu Bu, **Takeoff dodge** means the shot will pass through his starting position while he’s airborne. Check the line behind him for another target. **Landing** means the shot can catch him at his destination. These cues work with **Lead moving targets** off. If you see **Lu Bu interrupts launch**, move outside his landing circle or wait for the knockup to end before firing.

If the first hero finishes Recall before impact, the guide follows the shot to the next visible hero in its path. If the line is clear, **Recall before impact** appears and the blast circle disappears. A shot arriving on the return tick can still hit.

For either skill, a marked allied Air Support shell or Blowfish Grenade can interrupt Recall, break a shield, trigger Shroud or defeat the first hero in line. On the same tick, Shark Cannon hits first, then the shell or grenade, then Burning Sun Arrow. The skill button’s accessible description names the predicted target and any earlier shell or grenade included in the estimate.

With **Lead moving targets** on, the field, minimap and inset use the first visible hero expected to cross the shot. A dotted line marks the estimated position at impact. The preview stays up during the draw and updates if you aim Flash. The health bars of other visible heroes caught in the blast also show expected damage. Only the first hero hit by the arrow can be stunned.

Once Wukong takes **Nimbus Cloud**, both skills follow his visible flight even with **Lead moving targets** off. An earlier shell or grenade can interrupt the flight. On the landing tick, a shot can still catch Wukong before he reaches home.

A tap tries to hit the selected hero directly. If another hero intercepts the shot, the blast can still reach your target. Turn on **Group aim on tap** as well to look for extra heroes in the blast. Drag on the field or minimap to choose the direction yourself. A turn, a stop after knockback or a hidden interceptor can change the result.

**Long-range aim view** opens a second live view when a visible enemy is near the shot line outside your main view. On touch screens, the view leaves space for effect timers even as they expire. It can move to make room for a team vote while **Cancel** stays in place. Pan to bring the enemy on screen and the inset closes. It also closes when you lose sight, aim more than five units off target or stop aiming. The browser estimates the five-unit margin and 16-unit viewing window. The inset uses the same fog, actors and camera lens as the field. Toggle it in **Settings → Skills**. See the [regional inset update](https://www.taptap.cn/moment/719665013786150083) and [browser checks](testing.md).

**Incoming shot warnings** are on by default under **Settings → Battle**. When your team sees an enemy Burning Sun Arrow or Shark Cannon that could hit you within 0.9 seconds, a red path and countdown show which shot will land first. Sidestep the path for **Arrow** or **Cannon**. If a teammate will intercept the shot close enough to hurt you, the label adds **splash**. Move outside the red circle. Your team only needs sight of the projectile. The shooter can stay hidden.

**Entering** means you’re heading into the red path or splash circle. The dotted line and diamond mark where your current direction would take you when the shot lands. Turn or release the stick to check another route. The warning follows your walk or Nimbus Cloud ride and clears if you’ll miss the blast. Flash checks the landing separately. A sidestep on the impact tick is too late.

A teammate who finishes Recall before the shot reaches them can leave you exposed. If the shot arrives on the same tick as Recall, the hit resolves first. Invulnerability must last until the projectile has passed. The countdown can appear while you’re still protected if the shot will hit as protection ends.

The setting also shows [tower and crystal shot timers](map.md#tower-attacks-and-warnings). In **Practice**, walk northeast from Mid Lane with Arthur. Once the tower targets you, follow the teal chevrons back toward the river or drag Flash to check the landing. During a staff lunge, Valiant Charge, Thunderblaze or Blade Tempest, **Tower fires in** counts down to the first shot along your path. Watch for **Tower shot incoming** even after you leave the ring. Once a bolt is in flight, its arrival time follows your dash and the direction you hold after landing. This includes Burst Ram, Cloudchaser, Starburn’s return and Leap of Fury. With Wukong, **Furious Advance** can carry you into tower range on the vault or the first boosted steps afterward. The countdown can start before contact if a teammate has vision of the tower.

The same setting warns you when your path crosses a visible enemy Angela’s beam. **Beam · Entering** counts down to the first predicted hit. Once inside, **Beam** counts the pulses your route would take, including any hits after you leave and come back. The red strip follows Angela’s current aim. Follow the white chevrons to walk out through a side or an end. They disappear if you cannot walk clear in time. Watch for Angela turning the beam.

**Moonslash ×2** means both cuts will hit if you stay on course. The red strip stays where Ying aimed. Only the first cut launches you. If you block it with Shroud, watch for the second countdown and follow the teal arrow to walk clear. A late block can protect you from both cuts.

When Ying casts **Starburn**, the warning follows the next hit. **Starburn** marks the outward launch, **Stab ×4** counts the strikes left at the tip, and **Return** marks the second launch. A single Shroud can block the opening and still leave you exposed to all four stabs. A Spin cancels the return.

**Spin** leaves a 3.5-unit circle at the end of the dash. **Sweep** leaves a 120° arc with 5.5 units of reach. The outline stays where Ying cast the skill. **Burn ×4** means four more fire pulses will hit on your current path. Each pulse deals magic damage. Shroud blocks the weapon strike and briefly protects you from fire, but fire alone won’t trigger it.

A teal arrow points to a way out before the next hit. An amber arrow helps you avoid some of the remaining hits. Follow the direction of the chevrons. The marker can slide along that line to clear heroes, health bars and touch controls. If there’s no room for the marker, watch the countdown. In a crowd, the countdown can move beside or above a hero to stay readable. The hit count and time remaining move together. **Burn ×14 → 3** means you’re on course for 14 burns and should take only three if you follow the arrow now. The estimate includes time spent airborne and the loss of out-of-combat speed after a hit.

**Entering** means stopping now avoids Starburn, but your current path crosses it. **Moving clear** means you’ll avoid the remaining hits if you keep walking. The countdown accounts for time in the air and the shorter launch with Resistance Boots. Try the [Starburn drill](setup.md#enemy-cast) in Step mode to see when you can block again.

When a visible enemy releases **Burst Ram**, **Thunderblaze** or **Cloudchaser** toward you, the red outline shows where the dash can still hit. Amber marks the area at the predicted hit. The countdown follows your movement. **Entering** means you can avoid the hit by stopping now. **Moving clear** means you’ll dodge if you keep going. Follow the teal chevrons to walk clear, or aim Flash to check the landing. Watch for Cloudchaser’s wider slash even after Ying stops moving. Once the dash hits or you block it, that cast cannot hit you again.

As Gao, hold **Split (Q)** to see the 3.5-unit circle. **×2** marks the visible target expected to take both hits. Its HP estimate combines the cut and the shadow. **Stun in** means an unused Sling mark should trigger. The estimate includes daggers already on the way when choosing the shadow’s target. If you queue Split during Strike, the circle moves to the expected landing and the estimate accounts for shields spent on the way.

The cut starts 186 ms after you cast. From 250 to 400 ms, the shadow looks for the surviving hero with the least HP. The shadow turns to chase the chosen target. **Shadow in** updates as the distance changes. If several non-heroes are the only candidates, **Random shadow** means you’ll see the target once the game picks one. Hidden enemies can change the outcome.

Gao Changgong’s **Split ×2** means both the opening cut and the shadow are likely to hit if you stay in the circle. The timer counts down to the first hit. Teal chevrons show a route out before both attacks. Amber chevrons show a chance to avoid just the shadow.

**Leave Split** counts down to the moment the shadow picks a target. Walk or Flash out before then. **Split locked** counts down to the shadow’s hit instead. Flashing inside the circle can change whether protection lasts until impact, even before the lock. After selection, Flash can change the arrival time, but the shadow keeps following you. Wukong can still use **Protective Shroud** to block it, and Consort Yu can use **Protecting Winds**. The shadow favors the hero with the least HP left in the circle. The warning accounts for shields, the opening cut and a Sling mark due to burst before the lock. Check again if another hero enters or leaves.

Gao Changgong’s **Strike** starts with a retreat. His dash begins 450 ms after the cast. The red strip extends 3.25 units past his landing and stays dangerous there until 700 ms after the cast. You can Flash behind him once he passes. If you have already taken or blocked the hit, that cast cannot hit you again.

Hold or queue **Strike (R)** as Gao to check your landing and tower exposure. In open ground you retreat 1.25 units, then dash 5 units past your starting point. The dash takes 90 ms. The blue strip shows how far the hit can reach beyond the landing. Walls can shorten the route.

With **Lead moving targets** on, a Strike tap can turn to catch a crossing hero. If a direct cast would still hit a hero who stops, the turn keeps that hit. Both the retreat and the dash are checked for walls and enemy tower range.

Try **Practice → Targets → Arc** with **Group aim on tap** on. Hold Strike still to see the gold ring on your target and a green ring on a second hero. A lock keeps the focus on your target. Dragging, picking a portrait or steering a movement-directed dash keeps your chosen direction. A queued tap updates its aim until release.

**Hit in** counts down to contact. **Stun in** means the target has an unused Sling mark that should still be active when you hit. The HP label estimates Strike’s damage alone. The health bar also accounts for a mark that will detonate first. **Dash only** means the guide expects no visible target to be hit.

As Gao Changgong, hold **Sling** to see where the dagger will stop. The gold ring marks the first visible hero in its path. The label counts down to impact and estimates the HP lost on contact. The three-second detonation is separate. Against **Valiant Charge**, **Thunderblaze** or Wukong’s staff lunge, check the marker at the predicted contact point. **Dash dodge** means the dagger would miss. A hidden hero can intercept the throw.

During **Strike**, hold **Sling (E)** to aim from the landing point. A dashed line connects Gao to the blue ring where he’ll throw the dagger. Drag to choose a direction or tap to let Gao aim when he lands. Release during the final half second to queue the throw. The timer includes the remaining dash. If Strike defeats the first hero in line, look for the gold ring on the next one. The damage label counts the dagger hit after Strike has spent any shields.

**Lead Aim** uses visible movement to adjust a tap that would miss. Drag to choose the direction yourself. During the 100 ms windup, Flash can shift the launch point while the dagger keeps its direction. After release, Flash leaves the dagger on its original path.

**Sling** reaches 9.5 units along its path. The dagger passes through minions and stops at the first hero it can target, even if that hero blocks the hit. If a teammate is shielding you, check the Flash preview before crossing in front of them. **In Sling** means the dagger can hit you at the landing. **Clears Sling** means you escape it.

When **Sling** marks you, Gao’s next basic attack, Split or Strike can stun you and heal him once. The status panel shows how much the dagger is slowing you and how much damage it would deal at your current HP before defenses. The dagger still detonates after three seconds. Its damage increases with your missing health. **Purify** removes the mark. **Protecting Winds** can guard the detonation. Wukong can block the initial throw with **Shroud**, but once the dagger is attached, Shroud cannot stop the detonation.

Hold **Furious Advance** as Wukong to see which unit you’ll hit first. The blue strip shows where the dash can hit. The arrow points to your landing. **Dash only** means no visible unit is expected to start a vault. **Lead Aim** accounts for visible movement before each hit check. A turn or a hidden blocker can change your landing. The damage label covers the dash alone. **Execute** applies to minions and non-boss monsters below 15% HP when you reach them.

A diamond marks where **Furious Advance** will meet a visible hero already dashing. If Arthur’s charge, Devara’s **Thunderblaze** or a staff lunge takes them out of the strip, watch for **Dash only**. With **Lead moving targets** on, a tap can turn ahead of them to reach the first contact.

After you block a skill with **Protective Shroud**, the same status icon shows your remaining speed bonus. The vault timer also changes to a speed percentage as you land. Hold either icon to check how long the bonus lasts.

If you queue **Furious Advance** while silenced, steering changes where the dash starts. Watch the landing arrow as you move. A visible Kaizer can enter or leave the dash path during **Blade Tempest**, changing whether Wukong vaults. **Launch before cast** means the knock-up can cancel the queue. **Dash interrupted** means it stops you before contact. **Vault interrupted** means the dash still hits, but the launch cuts the jump short. Check the shorter landing before following up.

Wukong’s **Furious Advance** travels up to 4 map units. The leading edge can catch you up to 5.9 units ahead. A soldier between you and Wukong can intercept the dash. The warning stops at the first visible blocker and updates as units move. Aim **Flash** to compare the time to contact here and at the landing spot. **Protective Shroud** and **Protecting Winds** can prevent the damage, but Wukong still vaults on contact. In Practice, **Then attack** shows whether his staff can reach you after the dash.

Wukong’s **Golden Cudgel** follows him until release. The ring then stays in place. **Entering** means your current path crosses the ring while it can still hit you. **Moving clear** means you should escape if you keep going. The countdown updates when you turn. Entering late can still get you hit until 0.27 seconds after the cast. Each target can be hit once. **Protective Shroud** blocks the slam and all three marks. If the slam spends Shroud first, check the warning again for an incoming spin. **Protecting Winds** can stop the damage and launch while leaving the marks. **Cudgel marks** means only the marks can still reach you. **Cudgel launch** means your control immunity will end too soon.

Hold Arthur’s **Valiant Charge** to check whether he’ll dash on release. **No dash** means an enemy inside the gold circle will keep Arthur in place, even if you drag away from it. A minion, monster or exposed building can do this too. With no enemy in range, tap to prepare the strike or drag to dash first. A hero lock or the movement stick with movement aiming enabled can supply the direction on a tap.

If you queue one of Arthur’s skills while silenced, keep an eye on the range guide as you steer. You can walk into **No dash** range, bring an enemy into **Whirling Strike** or lose your **Might of Excalibur** target before release. A stun delays those steps. A held direction resumes when the stun or dash ends.

After either release, use **Attack** within 3 seconds. The arrow shows where Arthur will stop and the gold ring marks the target. The strike takes 0.3 seconds to connect. If you queue the skill during **Might of Excalibur**, the preview checks the landing point. **Lead moving targets** uses recent visible steps to estimate who will be in range when Arthur can act.

With **Attack timing meter** on, **Strike · 0.3s** shows the windup against an enemy hero. After Arthur starts the swing, the badge counts down to contact. **No silence** means the enemy has control immunity. A regular shield can absorb the damage and still let the silence through. If the strike breaks Angela’s beam shield, she can lose control immunity on that same hit.

With **Lead moving targets** on, a diamond estimates where the hero will be when the sword falls. **Leaving range** warns that a queued attack could lose its target before Arthur starts. **Miss** means the hero could escape the sword after Arthur commits to his landing. If the sword is expected to miss, its **Reflect** and tower warnings disappear. When it connects, **Reflect** uses the gap between Arthur’s landing and the target at impact. A turn or sudden change in speed can change either prediction.

Even with **Lead moving targets** off, Arthur’s dash, sword and Whirl previews track **Burst Ram**, **Cloudchaser**, **Starburn**, **Leap of Fury** and Wukong’s vault. When they charge toward each other, Arthur can change where Wukong takes off. Lian Po can also gain Spirit by hitting visible units before the sword connects.

Against a visible Wukong on Nimbus, the dash and strike guides follow his flight even with **Lead moving targets** off. If Whirling Strike knocks him off the cloud before the sword lands, the preview checks sword reach from his landing spot.

If **Whirling Strike** is already active, **Whirl + Strike** estimates the HP your target will lose from both attacks through sword contact. The shaded part of the health bar includes shield damage. Once you attack, the timers count down separately. A spin on the same tick hits first, so it can break a shield or trigger Shroud before the sword lands. If Whirl defeats the target during the dash, the landing circle shows where Arthur should stop.

If you queue **Whirling Strike** while Arthur is silenced, you can catch an enemy dashing into the circle. The preview follows **Thunderblaze**, **Charge**, **Blade Tempest** and Wukong’s staff lunge, including when you queue the spin during **Might of Excalibur**. If the launch stops a dash, check the new contact point.

As Arthur, hold **Whirling Strike** to see which visible enemies are in the opening circle. The damage badge shows the first hit only. If you queue the skill during a charge or leap, the circle moves to your expected landing. The health bar includes the earlier strike. **Lead Aim** uses visible movement to estimate who will be inside when you land.

While the shields orbit, each nearby enemy hero has a separate countdown. **Shroud** or **Immune** means the next contact is likely to be blocked. **Mark** means Holy Mark can still deal magic damage through physical immunity. Aim **Flash** to see the circle at your landing. A new target can take a hit sooner than one you just struck, even when both are inside the same circle.

Arthur’s **Whirling Strike** follows him for 5 seconds. The red ring shows where his shields can hit you next, including during a charge or leap. They check for enemies within 3.5 units every 0.1 seconds. Your first hit can come as soon as you enter. After that, you have 0.9 seconds before the same cast can hit you again, even if you leave and return.

**Whirl ×5 · 0.9s** predicts five hits on your current path, with the next one in 0.9 seconds. **Entering** warns that you’re about to cross into range. Turn away to see whether the warning clears, or aim **Flash** to check the landing. If you’re already inside, follow the exit arrow when it appears. **Protective Shroud** blocks one hit. **Protecting Winds** stops the physical damage. **Whirl mark** warns that Holy Mark can still deal magic damage through Winds.

Against a visible Kaizer, **Blade Tempest** marks the opening slash with a solid outline and **Tempest launch** marks the second cut with a dashed one. Each cut can hit you once. Amber arrows lead out of the launch when you can’t dodge both cuts. The second cut can still catch you for 0.1 seconds after the dash ends. When you aim Flash, **Here** marks the risk if you stay. The landing label checks where you’ll arrive.

Kaizer’s **Invincible Warrior** has two ranges. **Armor blast** counts down to the hit 1 second after the cast. Leave the 5-unit ring before it lands. **Armor burn** marks the next pulse within 3 units. It repeats every 0.5 seconds for 8 seconds. Both deal magic damage through Shroud and Protecting Winds. **Entering** warns that your route will cross into range on a hit. The warning updates when you turn and follows Kaizer through a dash already underway. Aim **Flash** to check your landing or follow the exit arrow when there’s time to walk out.

Against a visible Dian Wei, **Leap of Fury** marks a rectangle ahead of his landing. **Outburst** marks a circle around him until the stomp lands. The circle then stays in place. Both attacks can catch you for 0.2 seconds after the first check. Aim Flash to test the destination even after the axe lands. Each attack can hit you only once. Wukong can block either attack. Consort Yu can avoid the stomp with Protecting Winds, but the leap still deals true damage.

**Cleave** is the enhanced basic attack after **Holding On to Sanity**. The axe hits after 100 ms and can catch new enemies for 300 ms. Each enemy can take one hit. The circle stays in place when Dian Wei finishes charging. Hold Attack as Dian Wei to see which bystanders can still be hit. With **Lead moving targets** on, a diamond marks where a runner can first enter the circle. Even with Lead off, the guide tracks visible dashes, vaults and Nimbus Cloud. The tower and Reflect warnings also check the target’s position when the weapon lands. If Lian Po hits a wave with **Burst Ram** before your strike, the Spirit he gains can reduce both your damage and the amount reflected back at you. Reflect and tower warnings use the first hit on each enemy, including late arrivals. When facing him, use Protecting Winds to guard it. Wukong’s Shroud only blocks skills.

While aiming Flash, a red outline also marks a dangerous landing even when your current position is safe. Turn until the landing clears the attack.

**Bomb blast** warns that a visible carrier is likely to die on impact. You can be hit even outside the throw’s path. Aim Flash beyond the red circle and check for **Clears blast**.

For **Vortex Brand**, **Earworm**, **Time Bomb**, **Sling**, **Soul Impact** and **Oak Bolt**, the red outline shows everywhere the visible shot can still hit. The pale line marks its leading edge. If you see teal chevrons, walk in that direction to clear the side or the far end. Amber chevrons mean you can avoid one of two crossing shots. When the guide finds no walking escape, only the timer appears.

For these throws and the opening of **Time Lapse**, the timer follows your current direction. A dotted line ends at the predicted hit. **Entering** means stopping avoids that shot. Turn or release the stick to check your new route. Flash compares the landing with the path you’re on. Oak Bolt loses damage for each earlier hit, even if you enter the path behind that target.

The warning starts when your team sees the projectile. An enemy winding up a shot can still turn it with Flash. At point-blank range the first visible frame may already be the hit. In **Practice → Enemy cast**, try Skill 1 against Sun Bin, Daji or Consort Yu, or Skill 2 against Gao Changgong or Cai Yan. Turn on **Fix aim here** to practice moving toward the edge during the windup.

Against Daji, the **Protective Shroud** countdown follows each heart in flight. Walking toward the heart brings the hit forward. Turning away buys time. If the first heart charms you, the next one can reach you sooner than it would on the run.

When an ally dashes into **Burning Sun Arrow** or **Shark Cannon**, the blast can still catch you. Hold **Flash** and move the landing ring until the warning clears. During Wukong’s **Furious Advance**, check again as he vaults. A teammate who clears the arrow can leave you in its path.

The warnings for **Time Bomb**, **Time Lapse**, **Soul Impact**, **Oak Bolt**, **Sling**, **Earworm** and **Vortex Brand** follow heroes already dashing with **Thunderblaze**, **Charge** or a staff lunge. An ally crossing the shot can catch a bomb or trigger an early blast. During **Furious Advance**, check whether the warning clears as you approach a blocker or only after you vault past it.

Sun Bin’s **Time Bomb** reaches 11 units. A soldier, monster or hero can catch it. Before it hits, **Clears bomb** means Flash gets you out of its path. Once it sticks, **Bomb follows** means Flash carries the three-second fuse with you. The dashed circle shows the blast at your destination. Turn away from teammates marked **Blast**. Purify and death set it off early.

If another unit carries the bomb, keep more than 3 units away. **In bomb blast** warns that the landing is too close to the carrier. **Clears blast** means the destination is outside the predicted blast. In the last 0.9 seconds, the warning follows your steering. Turn back toward the carrier and it can reappear. The fuse stays dangerous even when Sun Bin leaves sight. Lu Bu can carry the blast through the air without taking damage himself.

Sun Bin’s **Time Lapse** opens a field on the first unit it hits. If it misses, the field opens at the end of the throw. The dashed circle shows where the first hit can silence you. When you aim Flash, the circle moves to show where the field would open after you blink. **Lapse splash** means you would miss the projectile but still be inside that circle. Look for **Clears Time Lapse** before releasing.

The field stays in place for five seconds. **Lapse blast** counts down to the second hit. Shroud can block the opening silence and still leave you inside the field. Near the end of the countdown, **Moving clear** means you’ll escape if you keep walking. **Entering** means your path leads back into the 5-unit circle. Stop outside or turn away. Aiming Flash checks the landing instead. To practice, choose Sun Bin’s Skill 3 in **Enemy cast**. The field reaches up to 16 units from him on open ground.

For Garuda’s **Feather**, **Volley** and **Burst** and Luban’s **Strafe**, the dotted line ends where the next hit would catch you. The hit count changes as you steer. **Entering** means stopping now avoids every hit in that group. If turning only reduces the count, watch for the next arrow or round.

Garuda’s **Feather** warning appears once the shot is visible. Soldiers and heroes cannot shield you from it. Move across the strip or aim Flash until you see **Clears feather**. The attack deals magic damage and bypasses Protecting Winds and Shroud. During **Nimbus Cloud**, **Entering** means cancelling now can avoid the feather. Once that word disappears, a remaining countdown means the shot can hit even if you stop. A shield can absorb the damage and still leave the flight interrupted. To practice, select Garuda’s Skill 2 in **Enemy cast** and enable **Then attack**.

**Volley ×4** means four arrows already in flight will hit if you keep your current heading. The countdown is for the first one. The count follows visible lane troops and checks which allies survive each hit. It also follows a teammate’s last observed steps, even with **Lead moving targets** off. A turn, stop or loss of Sprint speed after a hit can change how many arrows get through. If the first arrow defeats a soldier, later arrows can still reach you, even within the same Burst wave. If a teammate finishes Recall before the first hit, the arrows can reach you. On the same tick the arrow hits first and interrupts Recall, even through a shield. An invulnerable teammate can intercept that wave and still return.

The count also follows **Blade Tempest** and Lu Bu’s leap. A teammate can dash into the path of one arrow and leave before the next. Lu Bu can intercept arrows again once he lands.

On **Nimbus Cloud**, **Entering** means your ride will cross the arrows and cancelling now avoids them. The diamond marks the predicted hit. **Hit in** shows when the flight will break. The warning checks the remaining arrows at your landing spot, including a return to the last open ground if you’re hit over a wall. A teammate riding across the path can also take an arrow for you.

An ally dashing into a Volley or Burst arrow can take the hit for you. Luban’s rounds pierce, so watch the **Strafe** count as you dash. The warning follows Thunderblaze, Charge and Wukong’s staff lunge. If your melee hit puts you in combat, the next round can catch you as Sprint slows.

When Sprint or Divine Wind is active, the warning accounts for the speed you lose after the first damaging arrow. An ordinary shield can absorb that damage and still slow your escape. In **Practice → Enemy cast**, select Garuda’s ultimate and turn on **Use Burst** (B). Choose a [Burst delay](setup.md#enemy-cast) of 1, 3 or 5 seconds to change how many arrows scatter. **Clears arrows** checks visible shots already in flight. More can launch after you land.

When Garuda starts Burst, **Fear** counts down the half-second before Dread hits. The red ring follows Garuda. Dread deals magic damage before the arrows launch. Control immunity can prevent the fear while the damage still lands. **Entering** means your current path takes you inside its 5-unit radius when Fear hits. **Moving clear** means you’ll make it out in time if you keep walking. Aim Flash to check the landing. **Clears fear** means the blink will avoid a hit on your current path. Watch for the next rays after the ring disappears. Shroud can block Dread, but a volley arrow can spend it first. The warning follows your dash. An earlier arrow can also bring Nimbus down or slow a sprint enough to keep you inside the ring. If Liu Shan’s **Robo Smash** stops your dash, the warning checks whether Fear will reach you there.

Luban No.7’s **Suppressive Fire** fires three rounds down one fixed lane. **Strafe ×3** counts down to the next hit and shows how many rounds could still reach you. An amber arrow means you can avoid some of them. Even if the first hits, keep walking across the lane to avoid the others. Interrupting Luban cancels the remaining launches. A round already in flight keeps going. The warning follows both steps of Kaizer’s **Blade Tempest** and checks where Lu Bu lands after his jump. If the first round hits, the next two predictions use your movement speed in combat.

On **Nimbus Cloud**, the Strafe count follows your flight. A hit can bring you down even if your shield absorbs all the damage. The count then follows the remaining rounds at your landing spot. The **Hit in** timer waits for a round that has already left the gun.

While aiming Flash, **In Strafe** means at least one round can still hit your destination. Look for **Clears Strafe**. Consort Yu’s **Protecting Winds** blocks these physical attacks. Its prompt waits until a round leaves the gun. Wukong’s **Shroud** only blocks spells. To practice the burst, choose Luban’s Skill 2 in **Enemy cast** and turn on **Then attack**. Stay within 10 units until he starts firing.

For **Vortex Brand** and **Earworm**, the dashed circle shows where the next bounce can pick you. The dotted line ends at your expected position when the projectile chooses a target. **Entering** means you can stop or turn away before that choice. Once you see **locked**, the timer follows your movement until impact. Running away can delay the hit. Running toward it can bring it forward. Aim Flash to check how the landing changes the timing.

Kaizer’s **Vortex Brand** reaches 8 units on the first throw, or 8.25 while armored. **Brand bounce** shows how long you have to leave the dashed circle before the blade picks its next target. The circle shrinks if another unit is closer. **Out of bounce** applies to that choice only.

**Brand locked** means the blade will follow you beyond the 4-unit bounce range, even through Flash. The timer now counts down to impact. Protective Shroud or Protecting Winds can still block the hit. The blade can strike up to four different targets. You can safely cross its path on the way back to Kaizer.

Cai Yan’s **Earworm** can hit a unit up to 11 units away. **Bounce risk** counts down to the moment the note chooses its next target. Step outside the dashed circle before the timer ends. A closer unit can draw the bounce, so the circle may shrink. **Out of bounce** applies to the next choice only.

**Earworm locked** counts down to impact. Once chosen, the note follows you even if you Flash beyond the 6-unit selection range. **Still targeted** warns that it can reach your landing. **Outlasts note** means the remaining chain time runs out before the note reaches that spot. **Repeat locked** marks a second hit with a quarter of the usual damage and stun duration.

**Fan ×2** warns that Xiao Qiao’s Blossoming Fan can hit you on both passes. The timer counts down to the next hit. **Fan out** and **Fan return** identify a single incoming pass. The return path updates as Xiao Qiao moves and disappears if you lose sight of her. A dotted line ends at your expected position when the fan hits. Both passes follow Thunderblaze, Charge, Blade Tempest and Wukong’s staff lunge. A teammate crossing the fan’s path can reduce the damage that reaches you. **Entering** means your current direction takes you into a pass that would miss you standing still. Release the stick or turn to check a different path. Teal chevrons suggest how to dodge both hits. Amber chevrons help you avoid one.

The warning checks your movement before each sweep, even with **Lead moving targets** off. It accounts for speed changes after the first hit and for an interrupted Nimbus ride. Aim Flash to compare your route with the landing spot. **Clears fan** means the landing avoids a hit you would otherwise take. Xiao Qiao can still redirect the return by moving.

**Meteor 1/4** means Xiao Qiao’s first meteor is falling toward you. The red ring and timer count down to the hit. Leaving the circle can stop future selections, but the falling meteor follows you. To practice blocking it, play Wukong against Xiao Qiao, open **Practice → Enemy cast** and select **Meteor Storm**. Tap **Protective Shroud** when it reads **Block**. A successful block keeps the next meteor at **1/4**.

**Fireballs ×5** means five visible shots from Scorching Barrage would reach you. Each red line leads to a predicted contact. The timer counts down to the first one. The count can drop between hits because the outer fireballs travel farther. A visible ally dashing across the path can intercept a shot. If the first shots would defeat that ally, the warning counts later shots that can reach you. Follow the chevrons for a route that avoids at least one hit, even if you cannot dodge all five.

Watch Kaizer when Angela fires **Chaos Cinders**. Either step of **Blade Tempest** can put him in front of the orb. A direct stun can stop his dash. A glancing hit lets him keep going, so check the later pulses before using **Flash**.

**Cinders stun** counts down to a direct stun. A minion can intercept the orb and take the stun, but the vortex still drifts forward. **Vortex** counts the remaining hits if you stay put or finish a dash already in progress. The solid red circle marks the next pulse and the dashed circle marks the last one. The chevrons account for where the orb will land if you step aside. A brief stun can prevent movement until a later pulse.

If Wuyan dashes across your aim, check the updated hit marker before releasing **Thrust**, **Souleater** or **Robo Smash**. When playing Wuyan, watch the tower timer through the dash. Running away can delay a bolt, and steering back into range can draw a new shot.

**Hammer** counts the pulses along your current route. **Entering** counts down to the first contact if you’re walking into the spin. Turning away can clear the warning. **Mech spin** also follows your route. A slow can leave you in range for another pulse, and **Robo Smash** can stop a dash. A blocked hit won’t slow you. **Hammer edge** warns that the next contact would deal 50% extra damage. The rings move with the caster. During Wuyan’s dash, a red circle shows where the next threatening pulse will land. Follow the chevrons to reduce the damage. The guide updates as you change direction.

With Wukong’s **Protective Shroud** active, **After Shroud** counts down to the first spin pulse that can get through. The count includes the blocked pulse. A blocked final pulse needs no escape arrow. Robo Smash and the Overcharge slam can spend the same block before a pulse arrives. A hit exactly 0.2 seconds after the block gets through. Flash checks the attacks again at the landing point.

**Vaulting Shot** counts down to Consort Yu’s first contact. Use Protective Shroud before the timer ends to block the stun and the entire volley. Purify can prevent the stun, but the bolts still follow you. **Still targeted** means Flash won’t break the lock at that destination. After contact, **Vault bolts ×3** means three shots are expected to hit. The timer follows your current direction, including the time you spend stunned before you can walk again. Turning toward the bolts can shorten the countdown. On **Nimbus Cloud**, the timer follows your flight and excludes bolts expected to expire before contact. An interruption can change the count. Shroud can’t stop these bolts.

**Excalibur follows** means Arthur’s leap is tracking you. If you aim Flash and see **Still targeted**, the seal will land at your destination. Breaking sight before impact can leave the seal at your last visible position. Stay clear of that circle to avoid the launch and burn.

Once Arthur lands, **Seal** counts down to your next burn and shows how many pulses can still hit you. Each hero can take up to five. Blocking the landing with Protective Shroud uses one of those five visits. Leaving and returning keeps your timer. Aim Flash for **Clears Excalibur seal** or follow the chevrons to walk out.

Watch for **Seal · Moving clear** if your current route takes you out before the next burn. The warnings for **Seal**, **Winter** and **Arrows of Gold** follow both steps of Kaizer’s **Blade Tempest**, Devara’s **Thunderblaze**, Arthur’s charge and Wukong’s staff dash. A second dash can take you back into danger.

**Winter** and **Arrows of Gold** warn you up to 0.9 seconds before you walk into a pulse. **Entering** marks where the spell will catch you if you keep steering that way. Turn away to cancel the warning. **Moving clear** means you’ll leave before the next pulse. A slow or stun can change that route.

Inside the ring, the timer counts down to your next contact. The pulse count shows how many hits are still possible if you stay. Follow the chevrons even if you cannot avoid the first hit. Stepping out and back in keeps your own timer. If you aim Flash into the spell from outside, the landing label shows when the first pulse will reach you. The guide disappears after your last possible hit, even while snow or feathers are fading.

With Wukong’s **Protective Shroud**, a pulse can use your block before a grenade lands. The grenade warning accounts for your route through the ring and the brief immunity after a successful block.

**Impact** moves with the enemy using Frigid Charge or Winter, even through Flash. The red ring marks the freeze radius. Use the exit arrow if you can walk clear in time. Aim Flash to check whether the landing clears the ring. The slow can linger after you cross the edge, but the freeze only hits enemies inside at detonation. The pale frost left behind is safe. [Try the equipment drill in Practice.](setup.md#enemy-cast)

A bright arc around a ground attack counts down to impact. While you stand inside, the label shows the next hit. **Prison**, **Breeze**, **Lu Bu** and **Judgment** warn of a freeze, launch or knockback. **Grenade** and **Air Support** mark Luban’s shells. **Time Lapse** counts down to Sun Bin’s delayed blast. Its escape guide appears near the end of the countdown.

**Thrust** marks Lu Bu’s 200° attack arc. Both ends of the bright line move toward the middle as the hit approaches. Step behind Lu Bu or beyond 5.25 units before the timer ends. If he moves or uses Flash, the arc follows him and keeps its original heading. **Moving clear** means your current path avoids the hit if he stays there. In **Practice → Enemy cast → Impaling Thrust**, move a little closer during the one-second lead-in to try dodging.

**Lu Bu · Launch** counts down to the landing 1.5s after cast. Watch for **Entering** as you walk toward the circle. Once he lands, **Sweep · True damage** follows his visible position for the next 0.6s. Lu Bu can move or Flash before the sweep hits. If you’re still airborne when it hits, aiming Flash shows **Flash locked**. Try both phases in **Practice → Enemy cast → Tremble, Mortals**.

**Arena rim** warns when Flash crosses Lu Bu’s stationary boundary. It checks every 0.1s and can damage and slow you once per cast. **Sweep clear · Rim hit** means Flash avoids the sweep but still crosses the rim. **Rim + Sweep** shows the time until the first of both hits.

For **Afterglow** and **Slam** (Shock and Awe), the dashed inner circle marks the stronger hit. Teal chevrons point out of the attack. Amber chevrons and **Leave center** mean you can still reach the weaker outer band. The timer stays visible when you have too little time to walk clear. A stun, slow or attack can change the time available for walking.

**Slam · Center → Rim** means walking in your current direction will avoid Shock and Awe’s 50% center bonus. The outer hit still hurts. Move beyond 4 units from the center for a full dodge. In **Practice → Enemy cast**, try walking toward Wuyan during the countdown and turning away when the ring appears.

**Judgment · Knockback** warns that Devara’s orb will hit and push you. A nearby hero or soldier can slow the orb and bring the blast forward from 0.5s to 0.3s after cast. The warning follows both steps of **Blade Tempest**, as well as **Valiant Charge**, **Thunderblaze** and Wukong’s staff lunge. An ally crossing the orb’s path can trigger the earlier blast. Aim Flash during flight to check the landing. Once the circle appears, **Moving clear** means you’ll dodge if you keep walking. **Damage** means control immunity prevents the push, but the magic hit still lands.

When Devara fires a basic attack, **Still targeted** means the released bolt will follow your Flash. If she aimed at an ally, **In lightning wave** warns that the magic wave can reach your landing. **In Echo chain** means a physical lightning bounce can reach you there, even after the main bolt lands. Each bounce checks for the nearest enemy within 5 units and skips anyone already hit by the chain. Flashing sideways can clear the wave and still leave you close enough for a bounce.

Watch Kaizer during **Blade Tempest**. If the bolt follows him, the first bounce can start later or from a different spot. If he crosses the wave and falls before the bounce, the lightning can pick another target. The Flash warning updates as he moves.

During Wukong’s **Furious Advance**, a blocker can turn the dash into a vault. Check the ground warning again as you take off. If a vault carries you beyond the freeze before it lands, the warning changes to **Moving clear**.

Against Wang Zhaojun’s **Frigid Prison**, **Entering** means your current path takes you into the freeze. Turn away or stop outside the ring. **Moving clear** means you’ll leave before impact if you keep steering. **Freeze** counts down to the hit. **Damage** means you’ll still take the magic hit, but control immunity or Mana Shield is expected to prevent the freeze. **In Prison** shows when Flash would put you in danger.

In **Practice → Enemy cast**, pick **Frigid Prison** and select **Fix aim here**. Walk out before the circle appears, then turn back. You have 0.9 seconds from the first visible ring to impact. Wukong’s **Block** prompt follows the predicted hit and clears when you steer away. Consort Yu’s **Resist** prompt appears only when her brief control immunity would cover impact.

Against Xiao Qiao’s **Honeysweet Breeze**, **Entering** counts down to the first moment the whirlwind can catch you on your current path. The circle stays dangerous for six checks. In **Practice → Enemy cast**, choose **Honeysweet Breeze** and fix the aim. Stay outside the 2.4-unit circle through the last check, 0.73 seconds after casting. The flower lingers after the danger ends. During Kaizer’s **Blade Tempest** or the empowered attack that follows, check the timer as you cross the edge. A dash into the last check can still get you launched. During Lu Bu’s leap the warning checks his landing point, even if he is still outside the circle.

**In Breeze** warns when Flash would take you into a remaining check. Shroud or invulnerability blocks the hit for that cast. Becoming untargetable lets you skip checks, but you can still be launched if you become targetable while the circle is active.

Against Luban’s **Grenade** and **Air Support**, **Entering** means you will walk into a hit if you keep moving in this direction. **Moving clear** means you should be outside when it lands. Watch the dotted line as you turn. Air Support picks a new target for each bomb. Once a circle appears, the landing point stays fixed.

On **Nimbus Cloud**, the dotted line follows your flight. **Entering** and **Moving clear** use your position at impact, including the next pulse of **Winter Is Here** or **Arrows of Gold**. Moving the stick cancels the ride. Flash checks its landing point against the route you would have flown.

Hold **Flash** to check a new landing. **In Grenade** or **In Air Support** shows the time left if only the destination is dangerous. One Shroud can block the first blast and still leave you exposed to the next. Physical immunity alone leaves you vulnerable to the slow and the grenade’s reveal.

During **Blade Tempest** and its empowered follow-up, the warning checks your position when each blast lands. **Rim → Center** means the dash will take you into the stronger part of Afterglow. The warning also follows your route through Blowfish Grenade, Air Support, Frigid Prison and Slam.

During **Thunderblaze**, Arthur’s charge or Wukong’s staff dash, check **Entering** and **Moving clear** again if a stun or a lost target cuts the dash short. If you keep holding the stick, the prediction includes the steps you can take after recovery.

Against **Afterglow**, the dotted line follows your movement stick or keys to your estimated position when the shot hits. **Entering rim** warns that your current route will take you into the field. **Center → Rim** means you can halve the damage and slow by holding that direction. **Rim → Clear** means you can walk out before impact. Check again after a turn, a slow or an attack. Holding Flash switches the marker to the landing point and shows a countdown even if you start outside the circle. A landing on the rim still takes a hit.

Hold **Flash** to check the destination against those nine attacks, **Winter** and **Arrows of Gold**. The walking arrows for those attacks disappear while you aim. Red marks an exposed landing. **In Prison +1** means Prison would hit first and one more spell covers the same spot. Amber **Outer hit** means you leave the stronger center but would still take a hit. Teal **Clears Prison** means Flash would put you outside Prison.

On **Nimbus Cloud**, **Hit in** on the flight bar warns when you will cross a visible melee strike, including a swing aimed at a nearby minion. A shield can save your HP while the hit interrupts the flight. When Ying’s first spear hit brings you down, later passes check your landing spot.

Hold **Flash** during a visible melee windup. **Clears melee** means the new position avoids the swing. **In melee reach** shows when it would connect. You can land inside a swing aimed at a minion or another hero. A miss can still become a hit if the attacker moves. The browser uses the attack timings and contact areas from the 12.1.1.10 exports, including the projected end of a lunge. Robo Smash and the Overcharge slam use their own hit areas. A shield that blocks the slam can still leave you exposed to a later spin pulse.

Ying can walk between spear strikes. **In Peacemaker ×2** means two passes can still hit your Flash landing if she keeps moving in the same direction. The countdown is for the first of those hits. **Devastation** uses the same rule. Passing through a strike you already took won’t trigger it twice.

Against Ying’s third Spear Will attack, **In Wildfire** counts down to the wave reaching your Flash landing. **Clears Wildfire** means the wave would hit you where you stand and miss after Flash. The preview follows Ying’s visible steps until she releases the wave. Once it leaves her spear, moving or stunning her won’t change its path. The wave can hit you only once.

With **Incoming shot warnings** on, Flash also checks visible arrows, cannon shots, waves, fans, fireballs, vortices, beams and spins. **In arrow path · 0.3s** gives the time until the first expected hit at the landing. **Arrow splash** means a teammate would intercept the shot close enough for the blast to reach you. Arrows and cannon shots use a 0.9-second forecast. The guide follows Kaizer through both steps of Blade Tempest and his empowered dash, including when he intercepts a shot meant for you. The Flash button matches the landing ring. If another visible attack or a tower threatens the landing, its warning takes priority over a teal escape label.

The preview checks the landing you can actually reach across terrain. It accounts for Flash canceling Recall, temporary protection and visible ground effects even when their caster is hidden. It assumes you stay put after landing. A teammate can move out of a shot’s path or an enemy can turn a beam. Shots already tracking you can still hit.

During [river fights](map.md#overlord-tyrant-and-tempest-dragon), the bright arc counts down to the next threatening hit. **Sweep** checks the whole circle twice and can hit you once. You can still get hit if you step inside after the first check. **Roar ×5** means five Tyrant pulses can still hit you. **Entering** warns that your current direction will take you into the attack. The dotted line marks the first expected hit. Turn away to check a safer route.

While aiming **Blade Tempest**, Wukong’s **Furious Advance**, **Thunderblaze**, Arthur’s free **Charge** dash or Lu Bu’s leap, look for a second ring. **On cast · Roar ×5 · 0.4s** marks the first hit you’d take if you released now. **Clears Roar** means the move would dodge every remaining pulse. This preview is available for immediate casts. You can turn the aim before releasing.

Once you commit, the warning follows the dash and any movement you’re holding for after you land. It also follows Wukong’s enhanced staff attack and Arthur’s charged strike. Lu Bu can take a hit during windup or on landing. The count skips pulses while he’s airborne. On **Nimbus Cloud**, the first hit can ground you in the path of the remaining pulses, even through a shield.

When you pan away, **Your hero** points back to you and shows the next threat. A tower or crystal bolt already in flight takes priority. Teal chevrons point to a walking exit. Amber chevrons mean you can dodge some of the remaining pulses. **Gust** warns of the Fire Falcon’s push near Farm Lane. A new slow, stun or change of direction can affect the route.

Aim Flash across a warning to check the landing. **In dragon slam** means you would still be inside. Walk toward the edge before using Flash and check for a bank that can shorten the blink. **Clears dragon slam** applies to that attack alone. You choose the direction.

The browser uses the APK’s aiming strips, lane arrow and danger circle. The countdown, warning distance and suggested exit are browser estimates.

For Luban’s [Air Support](https://hub-game.com/hok/en/heroes/luban-no-7), aim **R** on the field or minimap, or drag the third skill on touch. The field and map show the first and final scouting areas. The five-unit vision circle moves from 1.5 to 22.5 units ahead over 14 seconds. The allied minimap shows the remaining route and Luban’s status strip counts down the time.

While aiming, the dashed circle shows where the first scan will search. After launch it moves to the next scan. Green rings mark visible candidates, including soldiers and monsters. **Scan 2/19 · 2 eligible** means the second scan could pick either of two visible enemies. A hero marked on the previous scan sits out this one, even if the bomb misses. Splash damage alone never excludes a target. The skill button also names the heroes. Turn on **Lead moving targets** to estimate where moving enemies will be when the scan runs. A shell that lands before the scan can slow a runner enough to keep them in the circle. The guide accounts for Shroud, control immunity and slows that wear off during the run. A sudden turn or a newly revealed enemy can change the choices.

For a visible Wukong riding **Nimbus Cloud**, the scan count uses his position at scan time. The bomb and **Blowfish Grenade** previews check his position at impact. The rider can leave the blast before it lands or fly into a circle marked for someone else. Turn on **Lead moving targets** to see his projected path.

Once a shell has a landing point, **Bomb · −415 HP · 25% slow** estimates what will happen to a visible hero inside the blast. The number depends on equipment and defenses. **No damage · 25% slow** means physical immunity stops the damage while the slow still applies. **Shroud** blocks both. The scan count stays visible for the next drop. Aiming another skill gives its preview priority.

Try **Practice → Targets → Triangle** against Arthur. Hold Air Support still to see Arthur in range, then release. The first scan marks Arthur. The second can mark Hou Yi or Angela while Arthur waits. For a longer preview on touch, turn off **Settings → Skills → Hold to show skill details**.

Hold the **Air Support** status icon or hover over it to see the time to the next scan, the remaining scan count and the slow for the active flight. At ranks 1, 2 and 3, a bomb slows enemies by 25%, 37.5% and 50% respectively for one second before resistance. The aircraft checks for one target every 0.75 seconds and refreshes vision every 0.25 seconds. A bomb hits the marked spot 0.67 seconds later, even if the target moves. The last search is at 13.5 seconds. Scouting ends at 14 seconds, so the final bomb can still be in the air when the status icon disappears.

### Skill direction and touch controls

Press **F4** and use the arrow keys, or open **Pause → Skills**, to see what the next press does. Spin, Sweep, Burst and Stop cost no extra mana. Burst shows the arrows left and their damage when the volley began. Devara’s free cast spends 6 Resolve and leaves the original cooldown running. The **Ranks** button still compares the underlying skill.

**Settings → Skills → Dash direction** controls the default heading of directional moves. **Enemy target** assists toward a visible enemy. **Movement** follows the stick or movement keys when you tap. With no movement input, normal targeting applies. Manual aim and portrait selection take priority.

When you lift both thumbs together, a held dash or Flash set to **Movement** keeps the last stick direction. This also works with movement keys. If you let go of the stick and wait for the preview to change, the new preview applies. A fresh tap after releasing the stick uses normal targeting. A queued dash keeps your heading at release even if you turn while stunned.

**No target on tap** controls Lu Bu’s and Lian Po’s placement ultimates when no enemy is available. **Cancel cast** preserves mana and cooldown. **Farthest point** jumps along the movement direction or, at rest, the hero’s facing. A manual placement overrides this setting. The APK describes this rule under `SkillNoTargetUse`. Applying it to these two ground-targeted jumps and defaulting to **Farthest point** are browser choices. A queued jump checks for targets again when it fires. If the field is still empty, it uses the direction you held at release.

Hold or queue Lian Po’s **Burst Ram** to see the area that can launch enemies. The arrow points to the landing. The blue outline follows the dash around terrain and includes the short reach behind you. **Dash only** means no visible target is predicted to be hit. An enemy can still step into the box just after you stop. A tap directly on top of an enemy uses your facing direction.

Try **Practice → Targets → Arc** with **Group aim on tap** enabled. Hold Burst Ram still to see your priority hero in gold and an extra launch in mint. A tap can turn slightly to catch both. **Lead moving targets** can help catch a crossing runner while keeping a hit if they stop. The assist checks the actual dash path against walls, towers and the enemy fountain. Drag, tap a portrait or use movement-directed dashes to choose your own heading. A hero lock allows Lead and disables group turns.

On landscape touchscreens, the Recall timer and live scan count can shift sideways to keep nearby heroes visible. When heroes crowd together, overlapping status labels can shrink to icons with short duration bars. If your health bar covers an enemy’s level, their HP strip can shorten and the level can move to the right. The smallest strip can slide up to half a badge width to keep the last sliver of HP visible. With **Tap enemy health bars** enabled, tap the new badge or the original bar area to target them. The badge stays on the right for a second tap to unlock while space and status effects allow. An obscured teammate’s bar can shrink and rise slightly to show their level and HP.

When you hold or queue **Magma Slam** during Lian Po’s **Burst Ram**, all three rings center on the expected landing, including a slide along a wall. **Ram resets** means a visible enemy should be inside when the slam starts. A hidden enemy can still trigger the reset. **No visible reset** means the preview found none.

The slam hits one second later. Its center stays fixed even if you dash back. The labels round the damage ratios to **≈2×** in the center, **≈1.5×** in the middle and **1×** at the edge. At rank one with no bonus attack, that means 649, 487 and 325 damage before defenses. With **Lead moving targets** enabled, a trail shows where a visible runner could be if they keep going. Canceling a queued slam clears its rings.

Against Lian Po, **Magma ≈1.5× → 1×** means following the amber arrow can reduce the hit. A mint arrow points outside the blast. Walk as soon as the warning appears, since the slam slows you before it hits. Hold **Flash** to compare your current ring with the landing. **Clears Magma Slam** means the destination is beyond the outer ring. You can rehearse this in **Practice** by choosing Lian Po as the opponent and selecting **Magma Slam** under **Enemy cast**.

Against a visible Kaizer, check **Dash path** before releasing **Burst Ram**. A launch can stop **Blade Tempest** early, changing where **Magma Slam** or **Tremor Smash** will hit. **Lu Bu dodges** means the attack would reach him during his untargetable leap.

Queue **Tremor Smash** during **Burst Ram** to aim the jump from the end of the dash. Both rings stay visible until the jump starts or you cancel. A queued tap can still pick a different visible target when Ram ends. If Lu Bu takes off before a queued **Burst Ram** or **Tremor Smash** fires, an automatic tap skips him while he’s untargetable.

During Tremor Smash, the rings show where the **next** hit should land. Move the stick or use the movement keys when **Steer** appears. Holding Flash after landing previews the next hit from the new position. Another Burst Ram can carry the strike partway along its path. The countdown keeps running through both moves. The labels estimate HP lost after shields and show **Launch** on the final hit when the target can be knocked up. With **Lead moving targets** on, a trail assumes the target keeps its last visible pace.

Against Lian Po, the countdown marks the next hit. An amber **Move now** arrow helps you get a head start through the first two slows. Leave the solid ring before **Launch 3/3** even if you have physical damage immunity. The dashed outer ring shows how far Lian Po can still steer at his current speed. **Turn risk** means he could still reach your position or Flash landing. **Keep moving** means you can leave the current hit area but may still be in steering range.

The APK’s blue aim circle marks the expected endpoint for Arthur’s directed rush, Lian Po’s ram, Wuyan’s dash, Devara’s lightning dash, Gao’s strike, Wukong’s vault, Kaizer’s two-step dash and both of Ying’s directional rushes. For Ying’s ultimate it marks the outward tip before her return. For Wukong a gold ring marks the first visible unit in his path. Hidden units can still intercept him after release. The marker updates for visible dashes and can change if a cast is interrupted.

If the teammate taking tower fire is about to leave range, finish Recall or fall to a shot, **Tower fires at you in** warns you of the switch. You can still have time to retreat while the beam points at your teammate. A hit can stop Recall even if a shield absorbs all the damage.

**Last minion** warns that your cover is about to disappear and a tower or crystal can target you next. The countdown marks when the defense can fire. While it still targets the minion, a dashed amber ring shows the boundary to cross. The ring turns solid green if your cover holds and red if the defense locks onto you. A minion walking toward a bolt can get hit sooner, and one running away can keep you covered through another shot. The forecast includes visible arrows and shells already fired by minions and ranged basic attacks released by enemy heroes. It checks Shadow Path protection where a Vanguard will be hit. Once a bolt is heading for you, **Tower shot incoming** stays visible even if you leave the ring.

During **Blade Tempest**, the tower and crystal countdowns follow both steps of Kaizer’s dash. Escaping before the next shot can clear the countdown. An incoming bolt still follows you.

With **Incoming shot warnings** on, a red ring marks a dash or leap into enemy tower, crystal or spring range. Amber marks a crossing when the move starts and ends outside the firing circle. Teal means the landing is outside the ranges you’re leaving. These colors describe the path. Cover, target priority and the defense’s cooldown determine whether it fires.

The warning checks the landing after a wall shortens or redirects the move. It includes Gao’s and Dian Wei’s backward steps and Wukong’s visible vault contact. For Ying and Consort Yu, check the return point too. Lu Bu is untargetable in flight, so his warning checks the landing. Lian Po can steer after his first slam. A target moving after release or a hidden interception can change the result.

Enable [Movement collision warning](https://crypto-monsters.jp/otom-lingbao/en/guide/controls-settings/) in **Settings → Skills** to see the APK’s red danger marker at a blocked destination. The blue indicator stays at the predicted landing. **Short landing · 344/405** means you would travel 344 range points out of the intended 405. **Landing shifted** means terrain has redirected you without reducing that distance. The option starts off. The browser compares the two endpoints within 0.1 map units, so a successful wall crossing leaves the warning clear. The check covers the nine directional moves above, Flash, Lu Bu’s ultimate and Lian Po’s first slam. Visible enemies that trigger Wukong’s vault take priority. The marker and tolerance are browser choices. Run `node --test tests/dash.test.js` and `node tests/collision.cjs` to compare previews and casts.

**Settings → Skills → Touch skill aim** adjusts the wheel for skills and common spells. Quick reaches full distance with a shorter swipe. Normal retains the initial drag distance. Precise uses a larger wheel for fine placement, as described in the [aim sensitivity guide](https://min.news/en/game/26a9e10c3cbc56cb9a28912343415fad.html). The browser uses 0.78, 1.1 and 1.55 button widths respectively. The wheel and cancel target mirror the quarter sprites from the APK guide atlas.
**Skill wheel position** uses the [two positions](https://jingyan.baidu.com/article/922554469f2359c41648f4f1.html) in both APK settings forms. New profiles start [fixed on the button](https://game.xiaomi.com/viewpoint/1214894602_1687859452384_134). Earlier browser profiles keep **Finger position**, which centers the wheel where you first touch. A hero can inherit the global position while using a custom radius, or vice versa. A large wheel can extend beyond the screen.

In the lobby or pause menu, open **Settings → Skills → Try touch aiming**. Choose Skill 1, Skill 2 or Cancel drag to replay a demonstration. Cancel drag uses your current wheel size, buffer, cancel zone and protection delay. With protection on, the gold ring fills while you hold. Release when the cue turns red and reads **Release to cancel**. Lifting early casts the skill in a match. Drag the pictured skill with a finger or mouse to practice. This panel measures the gesture without casting, spending mana or advancing the match. It uses three 60 fps bootcamp clips and the `TranslationalControl` hand from 12.1.1.10. The browser adapts the hand path and control spacing to the panel, and shows a still frame with reduced motion. The detached atlas streams are visual matches.

In lobby or pause Settings, use **Skill settings for** to choose the global default or an individual hero. Select **Custom** and move the slider to preview the wheel. Its radius ranges from 65% to 175% of the skill button width, a browser tuning choice. A larger wheel gives finer control over placement. Choose **Use global** to remove a hero’s override. Lobby edits wait for Save. Pause edits apply to the next gesture.

Enable **Drag past wheel to cancel** to replace the Cancel target with a dashed outer ring. The space between the two rings casts at full range. Dragging to a visible enemy portrait still takes priority. The outer ring at 135% of the aiming radius is a browser choice. Mouse and keyboard aim are independent of these settings.

**Cancel protection** applies to all heroes. With protection off, release over Cancel or beyond the dashed ring to cancel immediately. With protection on, wait for the gold meter to fill and the prompt to [turn red](https://www.doyo.cn/news/181967.html). Lift when it says **Release to cancel**. A second meter on the skill wheel stays visible if your thumb covers Cancel. Releasing while the meter is gold casts the skill. Leaving the zone resets the timer.

If your phone rounds your finger position on release, the game preserves a smart tap, manual aim or Cancel choice for a shift under 0.75 CSS pixels. Dragging back into the tap buffer restores smart targeting.

The [game update](https://www.taptap.cn/moment/227582337129382773) describes adjusting the delay. The 0–200 ms range and the 99 ms shortcut come from the APK’s `SkillCancleTimeSlider`. Its serialized position may differ from the live game's default. Browser profiles start with protection off.

Drag out from a skill button to preview its direction or area using the APK indicator textures. Drag distance sets placement for area skills. Keyboard casts use the cursor's world position. Release over Cancel or press Escape while dragging to discard the cast. Line and dash indicators approximate the path, especially when blocked by terrain or for very long range attacks.

## Skill buttons and cooldowns

Check **Pause → Skills → Ranks** before upgrading if you are low on mana. Angela’s Chaos Cinders costs 60 MP at rank 1 and 110 MP at rank 6. A queued cast checks the current cost again before firing. If you upgrade while waiting and can no longer afford it, the cast cancels and reports how much MP you still need. Free follow-ups stay free. A cooldown already in progress keeps the duration it started with.

A press briefly shrinks the icon and rank ring. The touch target, upgrade button and key label stay in place. The gold flash marks the start of a cooldown. A bright rim and brief sparks appear once the cooldown ends and you have enough mana. **Reduced motion** disables the press animation and both effects. **Low** graphics skips the end effect.

| Button | What it means |
| --- | --- |
| Number and moving pointer | Time until the skill is ready. [Skill Cooldown Decimals](#battle-information) shows tenths during the last five seconds. |
| **MP** | The cooldown has ended. You still need more mana to cast. |
| **Queued** | Your cast is waiting for a lock or movement to end. The original timer keeps running. |
| **Spin**, **Stop** or **Burst** with a countdown | Time until the free follow-up opens. You can hold to aim now. |
| Cyan outer ring | Time left to scatter Garuda’s arrows, stop Angela’s beam or recast Ying’s Starburn. The ring resets when Spin changes to Sweep. |
| Blue cooldown ring | Progress since the original cast. A refund advances it immediately. A free recast hides it until the follow-up ends. |
| Lock and level | Gain the indicated level to unlock the skill, then spend a point. |

Hold a skill to see the remaining cooldown or how much more mana you need. **Need 1 more MP** also covers a shortfall of less than one point. The cue updates as you regenerate mana. You can check the same amount in the skill details or under **Pause → Skills**. Free follow-ups keep their usual controls at zero mana.

Ying’s Spin and Angela’s Stop open 0.5 seconds after the original cast. Garuda’s Burst opens after 1 second. On touch, you can keep holding through that countdown without opening skill details. Lifting early leaves the follow-up available to try again. If the follow-up expires while you aim, lift and press again to start a new ultimate, even with cooldowns off in Practice.

Burst shows how many arrows you can still scatter. The browser spreads 90 shots over the volley in the exported action timing. The final arrow fires at 5.30 seconds and closes Burst, just before the 5.35-second animation ends.

If you release too soon, **Cast blocked** shows the remaining wait or missing mana. A failed cast won’t fire later. Try again once the skill is available. If you see **Release to queue** during a short stun or recovery, lifting will reserve the cast.

To check [roaming item range and recipients](equipment.md#roaming-and-support), hover over the ready item or hold it on touch. Slide away to cancel a touch, or release on the button to cast.

The common spell, Recovery and active items use the same moving pointer and cooldown effects. The common spell follows **Skill Cooldown Decimals**. Recovery and items show whole seconds. For Starburst, the counter shows the charges left. If both charges are spent, the timer waits for both the next charge and the shared team cooldown. Switching or selling an item clears its effects.

Hold **Starburst** to preview the HP and mana each partner can receive. An ally leaping away might receive just one pulse. While linked, watch the ally portrait for a warning and check the effect details or **Link forecast** in the pause menu. The effect timer counts all pulses left on the clock. The estimate stops at the first step beyond 12 units, even if Starburn brings your partner back. Moving closer before the link breaks can save it.

Recall shows channel progress. During Teleport, press **Cancel** to interrupt the channel. Pausing freezes the timers. When a countdown reaches zero, stuns, silence, targeting rules and resource costs still apply.

See [skill art and timing](assets.md#skill-buttons-and-hold-timing) for the APK measurements and [clock checks](testing.md#clock-and-movement-checks) for browser tests.
