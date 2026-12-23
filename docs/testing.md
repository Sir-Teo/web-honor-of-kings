# Testing and performance

[Play](../README.md) · [Guides](README.md) · [Tests by feature](checks.md)

[Development preview](#development-preview) · [Simulation](#simulation) · [Browser checks](#browser-checks) · [Match loading](#match-loading) · [Clock and movement](#clock-and-movement-checks) · [Performance](#live-performance) · [Rendering](#rendering-diagnostics)

## Development preview

From the project root, run `node tools/dev.mjs` with Node.js 22 or newer. It listens on this computer only. Use `DEV_PORT` to change the port. The default preview has its own settings and history because its port differs from the [ordinary server](../README.md).

| Start here | What opens |
| --- | --- |
| [Lobby](http://127.0.0.1:4181/) | Regular menus and hero selection |
| [Angela vs Arthur](http://127.0.0.1:4181/?hero=Angela&opponent=Arthur) | A fresh practice match without going through the lobby |
| [Repeat a skill](http://127.0.0.1:4181/?hero=142&opponent=166&player=max,unlimited&enemy=guard) | Max-level Angela with no cooldowns against invincible Arthur |

Set `hero` and `opponent` to a full name or numeric ID. Names ignore case. Omit `opponent` to face the first other hero on the roster. An unknown hero shows a list of names and IDs. For either `player` or `enemy`, combine `max` (level 15), `gold` (+10,000), `guard` (invincibility) and `unlimited` (no cooldowns) with commas. Press **7** or tap **Practice controls** to inspect the setup.

When you save CSS, the preview swaps the changed stylesheet in place, keeping the match and open panels. Changes to game code, HTML or assets in `web/` reload the current URL. Direct practice starts over with the settings from the link. Restart the server after editing the server code itself.

To check live updates, run `node tests/dev-preview.cjs` with the [browser prerequisites](#browser-checks). Each check starts a temporary server and simulates edits outside the checkout.

## Simulation

Run commands from the project root. The Node suite checks simulations, assets, guide links and roster coverage. Use the [feature index](checks.md) to find tests for a hero or mechanic.

| During development | Command |
| --- | --- |
| Watch the vision tests and their JavaScript imports | `node tools/test.mjs --watch vision` |
| Check several related areas by filename | `node tools/test.mjs terrain camera` |
| Run one exact file | `node tools/test.mjs tests/vision.test.js` |
| Run the whole suite in batches | `node tools/test.mjs` |
| Verify every file in a fresh process | `node --test tests/*.test.js` |

The fast runner shares imports across groups of files and separates long matches and tests with known global fixtures. Files in a group can share module state. Use `--isolated` with any selection to investigate a failure and run the fully isolated suite before shipping. A filter matches part of a filename unless it ends in `.test.js`. Each filter must match at least one file. Overlaps run once.

Watch mode reruns affected files or batches. Restart it after adding tests or editing assets read directly from disk. Stop with **Ctrl+C**.

Run `node --test tests/server.test.js` to check that canceling a map download stops the file read. The test uses a temporary local port and exercises compressed and uncompressed responses.

To measure combat and bot decisions without drawing frames, run `time node tests/bot-matches.mjs`. The suite plays seven drafts through crystal destruction. Compare the duration, score and winner of each match before comparing CPU time. Use the same Node version and machine for both runs.

Run `node tools/benchmark.mjs` to time simulation, replay capture, playback and animation separately. It warms up with one full 5v5 match, then reports the median and range of three runs. Each run repeats the draft, seeks through 8,000 replay frames and samples 5,000 running poses for each of the ten heroes. Tick count, score and winner must match the warm-up. Use the [live tests](#live-performance) to measure browser frame rates and input timing.

Use `node --test tests/attack-range.test.js tests/vision.test.js` to check how bots, towers and minions select enemies. The two teams reuse lists of opponents in spawn order. A bot checks the full roster when it can target an assigned camp or a live side objective. The tests cover those transitions, ties, movement, deaths and mid-tick summons. Bots share a snapshot of living observers when measuring movement at the end of a tick. Attacks still check live visibility, including brush and stealth.

Run `node --test tests/dialog.test.js tests/settings.test.js tests/loadouts.test.js tests/touch-layout.test.js` to check rapid panel changes, profile isolation, saved loadouts and recovery from incomplete skill swaps.

Run `node --test tests/navigation.test.js tests/navmesh.test.js` to check routes and movement against the supplied map. Each spatial bucket remembers its last exact coordinates and the triangle found there, including a miss. A boundary test alternates points a millionth of a map unit to either side of a jungle wall.

Use `node --test tests/luban.test.js tests/wukong.test.js tests/shield-expiry.test.js` for attack chains, empowered strikes and damage at shield expiry. Use the [action timing check](assets.md#combat-action-timings) to compare the exported records with the supplied APK.

Run `node --test tests/consort-yu.test.js tests/vault-shot.test.js tests/oak-motion.test.js` for attack-speed tiers, projectile contact, expiration and reverse playback. `node tests/oak-motion.cjs` checks all three skills on desktop and mobile layouts, including the fallback renderer and reduced motion.

For a CPU profile, run `mkdir -p .work` and then `node --cpu-prof --cpu-prof-dir=.work tests/bot-matches.mjs`. Load the resulting `.cpuprofile` in the browser’s performance tools.

## Browser checks

For the browser suites, install Chrome and make the Playwright package available to Node. If necessary, install it locally with `npm install --no-save --package-lock=false playwright`. Start `node server.js` in another terminal. The following checks use the default port 4180.

Run `CAPTURE=1 node tests/skill-forms.cjs` to save screenshots of the follow-up skills under `.work/`. With Playwright’s WebKit browser installed, prepend `WEBKIT=1` to check the same transitions in WebKit.

To run compatible scripts in WebKit, install the Playwright browser with `npx playwright install webkit`. The default launcher in [launch-browser.cjs](../tests/launch-browser.cjs) honors `WEBKIT=1`. Checks that call `launchChrome` directly always use Chrome. Try `WEBKIT=1 node tests/settings.cjs`, `WEBKIT=1 node tests/score-signals.cjs` or `WEBKIT=1 node tests/hero-report.cjs`. Set `WEBKIT_EXECUTABLE_PATH` to use a specific installed launcher. Scripts using Chrome’s DevTools protocol for multitouch require Chrome.

[Lobby and draft](#lobby-and-draft) · [Loading and recovery](#loading-and-recovery) · [HUD and equipment](#hud-and-equipment) · [Attacks and targeting](#attacks-and-targeting) · [Skills and touch controls](#skills-and-touch-controls) · [Map and camera](#map-and-camera) · [Rendering and movement](#rendering-and-movement)

### Lobby and draft

| Check | Command |
| --- | --- |
| Deferred lobby screens, early panel shortcuts, cancellation and recovery | `node tests/lobby-loading.cjs` |
| Hero gallery, favorites, search and preferred heroes | `node tests/gallery.cjs`, `node tests/wanted.cjs` |
| Lobby and menu animation | `node tests/lobby.cjs`, `node tests/lobby-motion.cjs` |
| Settings, cancel, key bindings, volume and saved changes | `node tests/settings.cjs`, `node tests/key-editor.cjs` |
| Swapping lanes in Hero Selection and Draft | `node tests/player-swap.cjs`, `node tests/draft-trades.cjs` |
| Loadout layout for every hero, keyboard editing and saved builds | `node tests/loadouts.cjs` |
| Sound playback, shared combat clips, replay seeks, pause and saved mute | `node tests/audio.cjs`, `node tests/combat-audio.cjs`, `node tests/replay-audio.cjs` |
| Lobby, preferences, all 21 heroes, purchases, replay and exit | `node tests/browser.cjs` |

### Loading and recovery

| Check | Command |
| --- | --- |
| Cancel an active terrain download, retry a failed asset and preserve the draft | `node tests/field-lifecycle.cjs`, `node tests/loading-retry.cjs` |
| Change a hero, practice opponent or spell during loading and retry an interrupted battle download | `node tests/draft-entry.cjs` |
| Switch apps during loading | `node tests/interrupt-loading.cjs` |
| Cancel a 3D replay load, reopen, seek, resize and switch views | `node tests/field-replay.cjs` |
| Recover WebGL and browse the shop offline | `node tests/graphics-recovery.cjs` |
| Pause and resume, hidden models and HUD text | `node tests/frame-budget.cjs` |
| Fullscreen and wake locks during live reports, pause and resume | `node tests/display.cjs` |

### HUD and equipment

| Check | Command |
| --- | --- |
| Score and gear gestures, second-finger releases, cancellation and saved options | `node tests/score-input.cjs` |
| Score layout, live preview, equipment, movement and detailed reports | `node tests/score-hud.cjs`, `node tests/live-score.cjs`, `node tests/live-report.cjs` |
| Team messages and revival timers | `node --test tests/score-signals.test.js`, `node tests/score-signals.cjs` |
| Equipment load order, item details and purchases | `node tests/equipment-shop.cjs`, `node tests/purchase-confirmation.cjs` |
| Teammate portraits, camera selection, elimination and revival | `node tests/allies.cjs`, `node tests/watch-camera.cjs`, `node tests/sanctuary.cjs` |
| Target stats, teammate timers, shields, monster HP, labels, FPS and saved options | `node tests/battle-info.cjs` |
| Mobile messages, crowded health bars, hero visibility and mouse targeting | `node tests/mobile-bars.cjs`, `node tests/unit-bars.cjs`, `node tests/hero-visibility.cjs`, `node tests/bar-targeting.cjs` |
| Tower and crystal geometry, visible power changes and targeting | `node --test tests/structure-light.test.js`, `node tests/structure-light.cjs` |
| Tower warnings, simultaneous Disrupt timers and camp reset labels | `node tests/tower-aim.cjs`, `node tests/disrupt.cjs`, `node tests/jungle-hud.cjs` |
| Death recaps and Tempest Dragon objectives | `node tests/recap.cjs`, `node tests/storm.cjs` |

### Attacks and targeting

| Check | Command |
| --- | --- |
| Cursor changes, locks and respawns between draws | `node tests/attack-targets.cjs` |
| Buffered attacks, last hits and releases during delayed frames | `node tests/attack-buffer.cjs`, `node tests/attack-batch.cjs` |
| Interrupted attacks, Luban’s charge countdown and recovery | `node tests/attack-release.cjs` |
| Attack button regions, reduced motion, tower eligibility and animation | `node tests/attack-buttons.cjs`, `node tests/attack-hints.cjs` |
| Last-hit forecasts, queued attacks and gold | `node tests/last-hit.cjs`, `node tests/burst-farm.cjs` |
| Portrait attacks, line placement, target changes and visibility checks per draw | `node tests/portrait-attack.cjs` |
| Portrait locks, disappearing targets, mid-drag arrivals and retargeting | `node tests/portraits.cjs`, `node tests/click-cast.cjs` |
| Target priority, ties, settings migration and live changes | `node --test tests/priority.test.js`, `node tests/priority.cjs` |
| Precise attacks, two-finger movement and cancellation | `node tests/precision.cjs` |
| First-hit order, skill handoff, canceled drags, fan rendering, asset reuse and saved controls | `node tests/precision-modes.cjs` |
| Cursor and line pixels, mask gaps, depth, zoom, draw calls and cleanup | `node tests/precision-art.cjs` |

The [attack timing](controls.md#attack-timing) check in `tests/attack-batch.cjs` starts with a 1 HP Mid Lane warrior and 220 ms of recovery. A tap on tick one misses the buffer. A tap on tick six secures the solo last hit for 46 gold and 65 XP. The cursor test uses two heroes and checks the selected target against the bars drawn on screen.

### Skills and touch controls

| Check | Command |
| --- | --- |
| Per-hero upgrade settings, countdown, pause, held inputs and cancellations | `node tests/skill-learning.cjs` |
| Touch layout, simultaneous steering and casting, safe areas and rotation | `node tests/touch-layout.cjs` |
| All 21 button pairs, keyboard swaps, copy, reset and live skill positions | `node tests/touch-swap.cjs` |
| Steering through map commands, second-finger taps, skill aim, changing browser height and rotation | `node tests/battle-multitouch.cjs`, `node tests/viewport-gestures.cjs` |
| One-second holds, dragging, joystick multitouch and tooltip layout for every hero | `node tests/hold-skill.cjs`, `node tests/joystick-taps.cjs`, `node tests/inspect-skills.cjs` |
| Manual and automatic rank changes, cooldowns and reduced motion | `node tests/skill-order.cjs`, `node tests/level-up.cjs`, `node tests/rank-rings.cjs` |
| Attack, skill, upgrade and portrait spacing across seven viewport sizes | `node tests/skill-anchors.cjs` |
| Target changes between frames, short stuns, visibility and respawn | `node --test tests/skill-modes.test.js` and `node tests/skill-modes.cjs` |
| Queued skills, release timing and cancellation | `node tests/skill-buffer.cjs`, `node tests/skill-modes.cjs` |
| Practice combos, step icons and completion | `node tests/skill-combos.cjs` |
| Cooldown completion, delayed sparks, rapid reuse, overlap and reduced motion | `node --test tests/skill-ready.test.js` and `node tests/skill-ready.cjs` |
| Follow-up icons, cyan timers, costs, damage and team reports | `node tests/skill-forms.cjs`, `node tests/skill-sweep.cjs` |
| Press timing, final release and cancellation delay | `node tests/touch-cast.cjs`, `node tests/skill-cursor.cjs`, `node tests/wheel-cancel.cjs` |
| Touch aiming lessons and the practice Cancel target | `node tests/gesture-guide.cjs` |
| Xiao Qiao’s combo, returning fan, hostile whirlwind, reduced motion and meteor impacts | `node tests/xiao-qiao.cjs`, `node tests/fan-motion.cjs`, `node tests/meteor-storm.cjs` |
| Sun Bin’s countdown on heroes and camps, Time Flux and Time Lapse | `node tests/sun-clock.cjs`, `node tests/sun-bin.cjs` |
| Wukong’s seven-second staff preview and combat glow | `node tests/staff-preview.cjs`, `node tests/staff-power.cjs` |
| Ying’s Spin and Sweep transitions and landing aim | `node tests/ying-aim.cjs` |

### Map and camera

| Check | Command |
| --- | --- |
| Fog intensity, minimap, brush and detection | `node tests/vision-range.cjs` |
| Ground coverage, camera picking and nine painted landmarks at two zoom levels | `node tests/battle-projection.cjs` |
| Two-finger minimap aiming, release order and projectile contact in Chrome | `node tests/minimap-aim.cjs` |
| Desktop map casting, distant view, fog and interception | `node tests/map-shot.cjs`, `node tests/aim-inset.cjs`, `node tests/global-aim.cjs` |
| Jungle map, camp navigation, practice reset and walking orders | `node tests/camp-guide.cjs` |
| Long-shot camera follow, impact markers and replay seeking | `node tests/map-flights.cjs` |
| Touch camera shift, wheel, confirmation and multitouch | `node tests/camera-controls.cjs` |
| Camera slider, saved speeds and keyboard adjustment | `node tests/camera-sensitivity.cjs` |
| Mouse, touch, desktop free camera and edge scrolling | `node tests/camera.cjs`, `node tests/free-camera.cjs` |
| First-frame skill follow, two-finger reversals and cancellation in Chrome | `node tests/camera-aim.cjs` |
| Wheel timing across frame rates and map boundaries | `node --test tests/camera.test.js` |

### Rendering and movement

| Check | Command |
| --- | --- |
| Keyboard, mouse and touch in one match | `node tests/desktop.cjs` |
| Movement and animation between simulation ticks | `node tests/frame-motion.cjs` |
| Battlefield resolution under sustained load, recovery, rotation and held touch input | `node --test tests/mobile-resolution.test.js` and `node tests/mobile-resolution.cjs` |
| Visible terrain pixels, triangle counts, zoom and secondary views on all three quality settings | `node tests/terrain-culling.cjs` |
| Hero visibility and shadows | `node tests/lighting.cjs` |
| Canvas combat, model retry, portraits and fog | `node tests/canvas-match.cjs` |
| WebGL projectile trail pixels and draw calls | `node tests/effect-passes.cjs` |
| Canvas particle colors, texture crops and visible bounds | `node tests/canvas-particles.cjs` |
| Five seconds of movement on each input layout | `node tests/real-time.cjs` |

## Clock and movement checks

Compare the [movement rules](battle.md#clock-and-movement) at fixed timestamps before measuring real time.

| What to verify | Command |
| --- | --- |
| Gold, objective deadlines, fractional cooldowns and drift through 40 minutes | `node --test tests/match-clock.test.js tests/pace.test.js` |
| Held movement on release, interrupted draws, dashes and high-refresh frames | `node --test tests/landing-step.test.js tests/frame-motion.test.js` |
| Hou Yi and Daji using a keyboard or stick across three layouts | `node tests/release-step.cjs` |
| Input paths, right-click routes and Stop during stalls | `node --test tests/movement-input.test.js` and `node tests/movement-batch.cjs` |
| Common spell, Recovery, item swaps, Starburst charges, cooldown cues and fixed touch targets | `node tests/utility-effects.cjs` |
| Combat timers, mana warnings, queues, hold deadlines and unchanged controls across six idle draws | `node tests/combat-hud.cjs` |
| Last blocked tick and first available tick for Recall, item cooldowns and Starburst charges | `node --test tests/recovery.test.js tests/active-items.test.js tests/roaming.test.js` |
| Delayed casts, cooldowns, Recovery and the 0:30 income tick | `node tests/cast-batch.cjs` |
| Buying boots while walking, upgrades and purchases during respawn | `node tests/purchase-batch.cjs` |
| Short taps, a 550 ms stall, pause and resume, passive income and Xiao Qiao’s speed | `node tests/pace.cjs` |

For a delayed cast, a 900 ms frame processes eight of 27 steps. A cast 600 ms later catches up the remaining 19 plus 18 more. At 400 movement speed, uninterrupted travel should cover six map units. Xiao Qiao with default Arcana moves at 4.015 units per second, 4.345 with Boots of Speed and 5.266 during Meteor Storm.

Run `node tools/pace.mjs` to compare both teams in a repeatable bot match through 10:00 or crystal defeat. The report includes purchases in wealth. A bot controls the player slot during this diagnostic. Pass the hero ID to repeat a specific opening. For example, `node tools/pace.mjs 166` uses Arthur and the default Arcana pages. It reports when each jungler first gains Azure, Crimson and their ultimate. It measures wealth at the ultimate unlock and at the first three minute marks. Add `--no-arcana` to disable Arcana for both teams and isolate its effect on the same draft.

## Match loading

Run `node tools/benchmark-loading.cjs` with the [browser prerequisites](#browser-checks) and the local server running. Chrome counts the scripts requested from Play until the roster appears. The benchmark starts and leaves five seeded matches and measures the time from confirmation to the score display. After each exit it collects garbage and checks for retained matches using weak references. Heap and backing storage are separate Chrome measurements. Neither includes all browser or GPU memory.

Use `MOBILE=1 node tools/benchmark-loading.cjs` to emulate an 844 × 390 touch screen with 40 Mbps downloads and 4 ms latency. The first HUD time adds the wait for the hero preview to the wait after confirmation. Request and encoded body totals include the lobby. Pass a local URL as the first argument to compare two builds.

Run `node --test tests/motion-data.test.js tests/terrain-data.test.js tests/server.test.js` to compare every sample in the 604 actor clips and three effect clips, verify all terrain bytes and exercise HTTP caching, compression, cancellation and static hosting.

The WebGL client requests `scene.bin` in a [lossless transfer format](rendering.md#geometry-and-terrain). The local server reuses up to 16 MiB of compressed responses and checks file versions before reuse. Restart the server for a cold measurement. For a repeat visit, keep the server running and open a fresh browser profile to separate the server cache from the browser cache.

With the local server running, use `node tests/motion-transfer.cjs` in Chrome on an idle machine. It starts six fresh sessions with the same draft at 844 × 390, 40 Mbps down and 4 ms latency. It measures the time from confirming a hero to the first match clock. The default run measures animation bytes. Use `TERRAIN=1 node tests/motion-transfer.cjs` to compare the original and packed terrain instead. Each run requires identical resource paths and a smaller transfer. Compare the median load times on the same device.

## Live performance

To measure startup, use a fresh browser profile and record requests up to the appearance of `#play`. `main.js` starts the lobby. Hero selection, history, equipment and settings load on first use. The touch editor and its effects wait until you open **Customize touch layout**, even when starting a match with a saved layout. Measure the first visit to each screen separately. When testing shortcuts or counting elements, wait for the destination, such as `.roster`, after choosing a mode. `tests/lobby-loading.cjs` delays the actual modules and checks that an abandoned load cannot replace another screen.

Run timing checks on an otherwise idle device. Emulated touch viewports measure the host browser. Check an actual phone separately for mobile performance. The live test compares the match clock with wall time and compares distance traveled with movement speed inside and outside the fountain. A frame count is specific to that browser, device and refresh rate.

With the [browser prerequisites](#browser-checks), run `node tools/benchmark-fight.cjs` to measure two seeded fights on both WebGL and Canvas. The script brings ten heroes and a minion wave together, raises their health and lets bots play all ten positions. After 50 warm-up frames it times 240 game callbacks with a fixed 60 Hz clock. Compare the hero IDs, minion count, simulated time and player HP before comparing timings. The report measures JavaScript callback time and WebGL draw calls. GPU completion and display refresh are outside that measurement.

Use `MOBILE=1 node tools/benchmark-fight.cjs` for an 844 × 390 touch viewport with a 3× device pixel ratio. Chrome applies a 4× CPU slowdown once the match HUD appears. The game still receives fixed 60 Hz timestamps. The report counts actual browser frame intervals over 25 ms separately and records WebGL drawing buffer pixels at the end. These results describe the host browser under load. Measuring phone GPU performance, heat and battery use requires a physical device.

Run `node tests/canvas-cadence.cjs` to check Canvas pose timing with a 60 Hz display and a 30 Hz match clock. It counts pose builds across the main view, shadow pass and aiming inset, including a simulated slowdown, attack contacts and recovery.

Run `node tests/live-pace.cjs` for an eight-second walk up Mid after leaving the fountain boost. With default Arcana, Luban No.7 should travel 32.56 units at 407 movement speed. The test allows two ticks of error in elapsed time and distance. It keeps bots and replay recording active. Chromium uses a held touch on the stick. With `WEBKIT=1` the script simulates touch with a mouse drag. Comparing to the Android client requires matching builds, routes and timestamps.

For a controlled HUD comparison, run `BATTLE_INFO=off node tests/real-time.cjs` and then `BATTLE_INFO=on node tests/real-time.cjs` on the same idle device. Both runs keep a visible enemy beside the player and update its HP every tick. Compare `frames / wall` and the difference between `sim` and `wall`. The normal command keeps all nine bots free to move.

To stress the [skill-ready effect](assets.md#skill-buttons-and-hold-timing), run `SKILL_CUES=1 BATTLE_INFO=on node tests/real-time.cjs`. The test puts all three skills on a short cooldown together every 1.5 seconds. `overlapFrames` counts sampled frames with three visible effects. Compare movement distance, elapsed time and frame count with the same command without `SKILL_CUES`.

## Rendering diagnostics

The renderer collects the fountain, living allies and active scouts once per frame. Fog and battlefield markers use those same circles. Targeting and input check the live observers because units can move or die between draws. Run `node --test tests/vision.test.js` to compare both paths at sight boundaries, in brush and after a scout expires.

The [ground projection check](rendering.md#geometry-and-terrain) paints a blue surface with red markers at nine points under the cursor. It samples screenshots across the viewport and checks every marker. A correct computed CSS matrix alone can miss a straight band in the fog or a skewed range circle.

A WebGL match updates complete skeletons for visible actors on every draw. Hidden groups stay in the scene for reuse. To inspect performance, record the same hero, camera path and graphics settings in the browser profiler. Compare scripting time, layout count and frame duration. Check an actual fight as well as the walk from spawn.

When changing the HUD, verify that held skills, changing cooldowns and death timers still update. Stable labels should keep their existing text nodes. When changing loading or teardown, test leaving before terrain arrives and while actor files are pending. Only the active match should own a ground layer and graphics context listeners.
