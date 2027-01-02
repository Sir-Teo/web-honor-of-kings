# Testing and performance

[Play](../README.md) · [Guides](README.md) · [Tests by feature](checks.md)

[Development preview](#development-preview) · [Simulation](#simulation) · [Browser checks](#browser-checks) · [Match loading](#match-loading) · [Clock and movement](#clock-and-movement-checks) · [Performance](#live-performance) · [Rendering](#rendering-diagnostics)

## Development preview

From the project root, run `node tools/dev.mjs` with Node.js 22 or newer. It listens on this computer only. Use `DEV_PORT` to change the port. The default preview has its own settings and history because its port differs from the [game server](../README.md#run-locally).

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
| Run each test file in a fresh process | `node tools/test.mjs --isolated` |

The fast runner shares imports across groups of files and separates long matches and tests with known global fixtures. Files in a group can share module state. Use `--isolated` with any selection to investigate a failure and run the fully isolated suite before shipping. A filter matches part of a filename unless it ends in `.test.js`. Each filter must match at least one file. Overlaps run once.

Watch mode reruns affected files or batches. Restart it after adding tests or editing assets read directly from disk. Stop with **Ctrl+C**.

Run `node --test tests/server.test.js` to check that canceling a map download stops the file read. The test uses a temporary local port and exercises compressed and uncompressed responses.

To measure combat and bot decisions without drawing frames, run `time node tests/bot-matches.mjs`. The suite plays seven drafts through crystal destruction. The player slot receives bot movement and attack decisions while retaining the usual player upgrade delay and input rules. Compare the duration, score and winner of each match before comparing CPU time. Use the same Node version and machine for both runs.

Run `node tools/balance.mjs --pairs=12 --seed=12345` to compare map sides across 24 Standard matches. Each pair uses the lobby shuffle, then swaps the same two lineups between blue and red. Both sides use the same role order at spawn. All ten heroes use bot targeting, skill upgrades, active items and team orders. Both games start from the same combat seed. Add `--no-arcana` to remove Arcana from both sides. The defaults are six pairs and a starting seed of 12345.

The first lineup starts on blue, then red. A pair of blue wins or a pair of red wins counts toward **sameSideWinsBoth**. A blue win followed by a red win, or the reverse, counts toward **sameLineupWinsBoth**. Games still live at 25 minutes have no winner and their pair stays out of both counts. **blueGoldLeadAt4** averages blue wealth minus red wealth, including purchases, across games that reached 4:00. The number of those games appears under **openings**. The sample helps investigate balance. A small win difference alone cannot establish an advantage. Run `node --test tests/balance.test.js` to verify the swap, bot control and counting rules.

Run `node tools/benchmark.mjs` to time simulation, replay capture, playback and animation separately. It warms up with one full 5v5 match, then reports the median and range of three runs. Each run repeats the draft, seeks through 8,000 replay frames and samples 5,000 running poses for each of the ten heroes. Tick count, score and winner must match the warm-up. Use the [live tests](#live-performance) to measure browser frame rates and input timing.

Use `node --test tests/attack-range.test.js tests/vision.test.js` to check how bots, towers and minions select enemies. The two teams reuse lists of opponents in spawn order. A bot checks the full roster when it can target an assigned camp or a live side objective. The tests cover those transitions, ties, movement, deaths and mid-tick summons. Bots share a snapshot of living observers when measuring movement at the end of a tick. Attacks still check live visibility, including brush and stealth.

Run `node --test tests/dialog.test.js tests/settings.test.js tests/loadouts.test.js tests/touch-layout.test.js` to check rapid panel changes, profile isolation, saved loadouts and recovery from incomplete skill swaps.

Run `node --test tests/map-route.test.js` for travel estimates and opening badges across the roster. Run `node tests/map-route.cjs` for touch and mouse route editing, tower avoidance, drag cancellation, undo, stop and signals. Run `node tests/arena-routes.mjs --avoid` to check each step between landmarks outside enemy range on both teams at 20, 30 and 60 Hz. It also compares arrival times against the map preview.

Run `node --test tests/navigation.test.js tests/navmesh.test.js` to check routes and movement against the supplied map. Each spatial bucket remembers its last exact coordinates and the triangle found there, including a miss. A boundary test alternates points a millionth of a map unit to either side of a jungle wall.

Use `node --test tests/luban.test.js tests/wukong.test.js tests/shield-expiry.test.js` for attack chains, empowered strikes and damage at shield expiry. Use the [action timing check](assets.md#combat-action-timings) to compare the exported records with the supplied APK.

Run `node --test tests/consort-yu.test.js tests/vault-shot.test.js tests/oak-motion.test.js` for attack-speed tiers, projectile contact, expiration and reverse playback. `node tests/oak-motion.cjs` checks all three skills on desktop and mobile layouts, including the fallback renderer and reduced motion.

For a CPU profile, run `mkdir -p .work` and then `node --cpu-prof --cpu-prof-dir=.work tests/bot-matches.mjs`. Load the resulting `.cpuprofile` in the browser’s performance tools.

## Browser checks

Browser checks need Chrome and the Playwright package. If Playwright is missing, install it locally with `npm install --no-save --package-lock=false playwright`. The game and Node tests run without it.

1. Start the [game server](../README.md#run-locally) with `node server.js` and leave it running on port 4180.
2. In a second terminal, run `node tests/browser.cjs` from the repository root.
3. Choose a [feature check](checks.md) or use the scenarios below. For mobile controls, start with `node tests/combat-capture.cjs` and `node tests/scouting-capture.cjs`.

To save screenshots of follow-up skills under `.work/`, run `CAPTURE=1 node tests/skill-forms.cjs`.

For an existing Chromium installation, set `CHROME_EXECUTABLE_PATH` to the browser executable. Use `CANVAS=1 node tests/browser.cjs` for the Canvas fallback.

**WebKit** is optional. Install it with `npx playwright install webkit`. Run `WEBKIT=1 node tests/scouting-capture.cjs` to check camera gestures, or `WEBKIT=1 node tests/combat-capture.cjs` to check attacks. Set `WEBKIT_EXECUTABLE_PATH` to use a specific installed launcher.

- The [default launcher](../tests/launch-browser.cjs) honors `WEBKIT=1`. Scripts that call `launchChrome` directly, including `tests/touch-layout.cjs`, always use Chrome.
- The [touch helper](../tests/send-touch.cjs) uses Chrome’s DevTools protocol in Chrome and simulates pointer events in WebKit. On a phone, check that [held controls](controls.md#multitouch-and-rotation) stay under your fingers when browser toolbars move and release cleanly on rotation.

[Lobby and draft](#lobby-and-draft) · [Loading and recovery](#loading-and-recovery) · [HUD and equipment](#hud-and-equipment) · [Attacks and targeting](#attacks-and-targeting) · [Skills and touch controls](#skills-and-touch-controls) · [Map and camera](#map-and-camera) · [Rendering and movement](#rendering-and-movement)

### Lobby and draft

| Check | Command |
| --- | --- |
| Deferred lobby screens, early panel shortcuts, cancellation and recovery | `node tests/lobby-loading.cjs` |
| Hero gallery, favorites, search and preferred heroes | `node tests/gallery.cjs`, `node tests/wanted.cjs` |
| Switch team vision, check brush, stealth and scouting, then revisit the last sighting | `node tests/watch-vision.cjs` |
| Watch 5v5, focus and pan, pause and step, speed, scoreboard, rotation and draft restoration | `node tests/watch-match.cjs` |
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
| Hold a camp download, fail a boss texture and verify targeting and recovery during play | `node tests/monster-loading.cjs` |
| Switch apps while loading or playing, resume with fingers still down | `node tests/interrupt-loading.cjs`, `node tests/interrupted-touch.cjs` (Chrome) |
| Switch replay vision, rewind across a brief reveal and follow a last sighting in Map and 3D | `node --test tests/vision-recording.test.js` and `node tests/replay-vision.cjs` |
| Watch crystal and surrender endings, pause, rewind and check missing clips and reduced motion | `node tests/replay-ending.cjs` |
| Follow an objective call, check guard and Smite changes, rewind and inspect the last hit | `node --test tests/rally-recording.test.js tests/signal-recording.test.js`, `node tests/rally-replay.cjs` |
| Cancel a 3D replay load, reopen, seek, resize and switch views | `node tests/field-replay.cjs` |
| Recover WebGL and browse the shop offline | `node tests/graphics-recovery.cjs` |
| Pause and resume, hidden models and HUD text | `node tests/frame-budget.cjs` |
| Fullscreen and wake locks during live reports, pause and resume | `node tests/display.cjs` |

### HUD and equipment

| Check | Command |
| --- | --- |
| Score and gear gestures, delayed releases at the 200 ms threshold, second-finger taps and saved options | `node tests/score-input.cjs` |
| Score and gear positions during keyboard and touch changes, three-digit counts, live preview with side cutouts, equipment, movement and team report layout | `node tests/score-hud.cjs`, `node tests/live-score.cjs`, `node tests/live-report.cjs` |
| Starspring bot positioning, safe approaches, retreating allies, dashes, visible pursuers and the recipient’s view | `node --test tests/bot-starburst.test.js` and `node tests/bot-starburst.cjs` |
| Roaming suggestions, Shadow warnings, lost sight, link value, shared calls and reaction delays | `node --test tests/roam-aid.test.js`, `node tests/roam-aid.cjs` and `node tools/roam-impact.mjs --details` |
| Heal and Rescue suggestions, lost tower locks, ranged hits through dashes and shield expiry, Volley timing during Sprint, skill interception and splash, ally portraits and bot decisions | `node --test tests/team-aid.test.js tests/skill-threats.test.js tests/bot-common.test.js` and `node tests/team-aid.cjs` |
| Immunity countdowns, replay seeks, physical immunity, automatic follow-ups and bot timing | `node --test tests/immunity.test.js` and `node tests/immunity.cjs` |
| Defensive item estimates, equipment signals, roaming charges and shared cooldowns | `node --test tests/item-reports.test.js` and `node tests/item-reports.cjs` |
| Lane, brush and jungle warnings | `node --test tests/scout-reports.test.js`, `node tests/scout-reports.cjs` |
| Team messages, visible cast reports and revival timers | `node --test tests/score-signals.test.js`, `node tests/score-signals.cjs`, `node tests/cast-report.cjs` |
| Check that touch signal images start loading before the buttons appear and recover after a failed chat icon request. Hold a hero clip and the terrain to check the other nine lineup cards. | `CANVAS=1 node tests/lineup.cjs`, `node tests/lineup.cjs` |
| Reuse of the loaded quick-buy and touch signal images, saved builds, held prices after component credit, buying while steering and aiming, two fingers on separate offers during a tablet toolbar change, and taps spanning auto-buy | `node tests/quick-buy.cjs`, `node tests/quick-input.cjs`, `node tests/quick-options.cjs` |
| Equipment load order, item details and purchases | `node tests/equipment-shop.cjs`, `CANVAS=1 node tests/equipment-shop.cjs`, `node tests/purchase-confirmation.cjs` |
| Follow a live auto-buy countdown through Presets and a replacement, change builds before the next tick, and cross the full inventory and upgrade thresholds without moving the catalog | `node --test tests/loadouts.test.js`, `node tests/live-shop.cjs`, `node tests/shop-replace.cjs` |
| Stat changes from upgrades, free switches, roaming transfers and full inventory trades | `node --test tests/gear-change.test.js`, `node tests/gear-change.cjs`, `WEBGL=1 node tests/gear-change.cjs` and `node tests/shop-replace.cjs` |
| Tower protection, changing attacker counts, the full penalty percentage in narrow landscape views and pixel comparisons of cached tower effects across resolution changes | `node tests/tower-protection.cjs` |
| Spectator camera and respawn controls during a duel and a crowded fight, with painted health bars and damage labels | `node tests/watch-bars.cjs` |
| Touch controls during defeat, automatic and manual spectating and team reports across rotations and screen cutouts | `node tests/respawn-hud.cjs` |
| Teammate health strips, healing targets, camera selection while steering, elimination and revival | `node --test tests/allies.test.js tests/healing.test.js`, `node tests/ally-coverage.cjs`, `node tests/healing.cjs`, `node tests/allies.cjs`, `node tests/watch-camera.cjs`, `node tests/sanctuary.cjs`, `node tests/revival-input.cjs` |
| Held movement and attacks, purchases during defeat and first-frame joystick recovery | `node tests/revival-input.cjs` |
| Target stats, teammate timers, shields, monster HP, labels, FPS and saved options | `node tests/battle-info.cjs` |
| Tap overlapping enemy bars at 320 × 568, rotate to 568 × 320 to switch between portrait, level, HP and precision locks, then rotate back and tap the level beside a portrait and both stacked bars through Reflect expiry | `node tests/duel-bars.cjs`, `WEBGL=1 node tests/duel-bars.cjs` (frame-stepped WebGL) |
| Delay a health bar tap across a target swap, a death beside a skill button or a break in vision. Check the level badge, both floating joysticks, panning and the enemy that takes damage | `node tests/touch-bars.cjs` and `node --test tests/attack-settings.test.js tests/camera.test.js` |
| Lock an enemy inside a group, check the HP number above the stun badge, then slide to unlock while the stun expires. Check picker clearance in portrait and landscape. | `node --test tests/health.test.js tests/bar-contacts.test.js`, `CROWD=1 node tests/bar-picker.cjs` and `CROWD=1 WEBGL=1 node tests/bar-picker.cjs` |
| Hold overlapping enemy bars and slide between targets. Check attack timing, tower risk, lost targets, stable touch areas and hidden monster HP. The WebGL check spaces out software draws to keep the 350 ms input guard active. | `node tests/bar-picker.cjs`, `WEBGL=1 node tests/bar-picker.cjs`, `node tests/objective-bars.cjs` |
| Live effects appearing and expiring, drags between adjacent icons while steering, camera pans on unused space, keyboard selection in display order, compact votes beside Teleport and the spectator camera | `node --test tests/effect-slots.test.js`, `node tests/status-ui.cjs`, `node tests/mobile-messages.cjs` |
| Effect paging during pursuit, toolbar changes between taps, two-slot strips, simultaneous steering and aiming, interrupted holds, tooltip fit, screen cutouts and keyboard inspection | `node tests/effect-pages.cjs` |
| Surrender votes and tower warnings beside five enemy targets, both item offers and team reports, including short landscape screens with cutouts | `node tests/vote-hud.cjs` and `node tests/ally-vote.cjs` |
| Overlapping melee soldiers, white last-hit fill, desktop targeting and last-hit rewards on touch and keyboard | `node tests/wave-bars.cjs` (development server) |
| Mobile messages, reward text and gold amounts clear of skills and target portraits with browser toolbars and screen cutouts, health bars fixed above their own heroes through crossings, camera pans and moving ten-hero fights, target selection where bars overlap down to 320 × 260, locking and unlocking at the same point on each enemy’s level badge and HP strip beside quick-buy and portrait buttons during a stun and a level gain, staggered jumps and hero visibility | `node tests/mobile-bars.cjs`, `node tests/lu-bu-mirror.cjs`, `node tests/mobile-messages.cjs`, `node tests/unit-bars.cjs`, `node tests/hero-visibility.cjs`, `node tests/bar-targeting.cjs` |
| Scouting allied and enemy waves, slows, fear, hidden blockers and switching between Attack and Clear | `node --test tests/lane-pressure.test.js tests/march-preview.test.js`, `node tests/lane-pressure.cjs`, `node tests/siege-scout.cjs` |
| Defend assignments, tower and crystal highlights, remote travel timing, lethal shots and changes of responder | `node --test tests/defense-call.test.js tests/defense-travel.test.js tests/defending-allies.test.js`, `node tests/defense-call.cjs` |
| Legacy strikes at release, dashes across jump range, Last Hit and Smite | `node --test --test-name-pattern=Legacy tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Tapping and canceling Defend and Wait for me, replacing a held prompt and starting a skill during a warning | `node tests/live-calls.cjs`, `node tests/hold-wave.cjs` |
| Foot contact, defeat, body fade and Sanctuary in recorded matches | `node --test tests/hero-effects.test.js`, `node tests/hero-effects.cjs`, `node tests/revival-replay.cjs` |
| Tower impacts, collapse, wave slows and last-hit taps | `node --test tests/tower-fall.test.js`, `node tests/tower-armor.cjs`, `node tests/canvas-siege.cjs` |
| Tower and crystal geometry, visible power changes and targeting | `node --test tests/structure-light.test.js`, `node tests/structure-light.cjs` |
| Bot escapes around walls, between overlapping firing circles and behind the crystal | `node --test tests/tower-escape.test.js` |
| Movement skills entering or crossing enemy range, terrain collisions, returns, vaults and Hurricane Hammer shield timing | `node --test tests/movement-danger.test.js` and `node tests/tower-danger.cjs` |
| Check the opening lane shortcut, lesson cancellation and lethal lane shots at the next tower lock. | `node --test tests/battle-guide.test.js tests/tower-danger.test.js`, `node tests/battle-guide.cjs` |
| Race moving cover against a fortified tower in 600 combinations. Check crossfire, Shadow Path protection, the exit arrow and the transition from **Last minion** to **Tower shot incoming**. Check the dashed amber ring clears when cover holds or incoming shot warnings are off. Pan away to check the last-minion warning and its handoff to the incoming bolt. Check both screen edges with overlapping tower timers, a damage badge and target portraits. | `node --test tests/unit-bars.test.js`, `COVER_SWEEP=1 node --test tests/tower-danger.test.js`, `node tests/tower-cover.cjs`, `WEBGL=1 node tests/tower-cover.cjs` |
| Tower and crystal deadlines, visible hero and minion crossfire, frost and Dryad slows, Nimbus crossings, staff lunges, Valiant Charge, Thunderblaze and Blade Tempest, shield expiry, flight interruptions and bolt arrivals, wave changes during attack recovery for bots and players, overlapping firing circles and Flash landings | `node --test tests/tower-danger.test.js tests/siege-cover.test.js tests/defense-alert.test.js`, `node tests/tower-danger.cjs`, `TOWER_DASH=1 node tests/tower-danger.cjs`, `TOWER_VAULT=1 node tests/tower-danger.cjs`, `node tests/defense-leap.cjs`, `node tests/defense-alert.cjs`, `WEBGL=1 node tests/defense-alert.cjs`, `node tests/recall-warning.cjs` |
| Held and queued attacks against Wuyan’s dash, countdown clearance and the queued Cancel touch target | `node --test tests/strike-dashes.test.js tests/blast-tempest.test.js tests/sweep-tempest.test.js`, `node tests/strike-steering.cjs http://127.0.0.1:4180/ hammer` |
| Tower warnings, simultaneous Disrupt timers, camp resets, Lizard pursuit and Wukong’s execution line | `node tests/tower-aim.cjs`, `node tests/disrupt.cjs`, `node tests/jungle-hud.cjs` |
| Death recaps, shield absorption, immunity and Tempest Dragon objectives | `node --test tests/recap.test.js`, `node tests/recap.cjs`, `node tests/recap-replay.cjs`, `node tests/storm.cjs` |

### Attacks and targeting

| Check | Command |
| --- | --- |
| Cursor changes, locks and respawns between draws | `node tests/attack-targets.cjs` |
| Attack slides, precision taps and skill drags delivered to the field, including loss of capture on one finger while steering and aiming | `node tests/combat-capture.cjs` |
| Arrow Volley, Protecting Winds and Time Flux during a basic attack and a queued tap (touch and keyboard) | `node tests/instant-buff.cjs`, `WEBGL=1 node tests/instant-buff.cjs` |
| Buffered attacks, two-thumb target switching, last hits, rapid taps, delayed releases and canceled touches (Chrome) | `node tests/attack-buffer.cjs`, `node tests/attack-batch.cjs`, `node tests/attack-override.cjs`, `node --test tests/attack-input.test.js` |
| Attacking while retreating, interruptions, Luban’s charge countdown and remaining rounds | `node tests/attack-release.cjs` |
| Attack button regions, second-finger Tower taps during skill aim, reduced motion, tower eligibility and animation | `node tests/attack-buttons.cjs`, `node tests/attack-hints.cjs` |
| Last hits during Arthur’s Whirling Strike, seal burns, sword sweeps and charged attacks | `node --test tests/arthur-farm.test.js`, `ARTHUR=1 node tests/piercing-farm.cjs`, `ARTHUR=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Arrows intercepted during Wukong’s vault and Last Hit payout | `VAULT_BLOCK=1 node tests/piercing-farm.cjs` |
| Last hits through Furious Advance, Golden Cudgel and staff swings, execution timing and gold | `node --test tests/wukong-farm.test.js`, `WUKONG=1 node tests/piercing-farm.cjs`, `WUKONG=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last hits through Vortex Brand bounces and Blade Tempest cuts, marching soldiers, isolation, manual targeting and payouts | `node --test tests/kaizer-farm.test.js`, `BLADE_MARCH=1 node tests/piercing-farm.cjs`, `BLADE_BLOCK=1 node tests/piercing-farm.cjs`, `KAIZER=1 node tests/piercing-farm.cjs`, `KAIZER=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Arthur’s queued Whirl against Thunderblaze, moving targets and a Seal landing on a golem | `node --test tests/whirl-aim.test.js tests/arthur-farm.test.js tests/hunt-forecast.test.js`, `EXCALIBUR_DASH=1 node tests/arthur-steering.cjs`, `EXCALIBUR_DASH=1 node tests/hunt-forecast.cjs` |
| Excalibur in flight, loss of lock, landing hit, launch, Smite timing and lane payouts | `node --test tests/arthur-farm.test.js tests/hunt-forecast.test.js`, `EXCALIBUR=1 node tests/piercing-farm.cjs`, `EXCALIBUR=1 node tests/hunt-forecast.cjs` |
| Whirling Strike and Excalibur seal against moving soldiers and monsters, late entry, repeat hits, loading icons and Airborne bar spacing | `WHIRL_SEAL=1 node tests/piercing-farm.cjs`, `WHIRL_SEAL=1 node tests/hunt-forecast.cjs`, `node --test tests/arthur-farm.test.js tests/hunt-forecast.test.js` |
| Golden Cudgel against moving soldiers and monsters, late hits and Smite | `CUDGEL=1 node tests/piercing-farm.cjs`, `CUDGEL=1 node tests/hunt-forecast.cjs` |
| Furious Advance through moving blockers, execute threshold, boss exception, Last Hit and Smite | `VAULT=1 node tests/piercing-farm.cjs`, `VAULT=1 node tests/hunt-forecast.cjs`, `node --test tests/wukong-farm.test.js tests/hunt-forecast.test.js` |
| Divine Judgment against dashing targets, blast timing, damage and stun | `node --test tests/judgment-lead.test.js`, `node tests/heart-dodge.cjs` |
| Millennium Echo bolt priority, landing blast, Last Hit, Smite and Resist above the cast timer | `MILLENNIUM=1 node tests/piercing-farm.cjs`, `MILLENNIUM=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Thunderblaze in lane and jungle, tip range, camp HP at the screen edge, dash interruptions and simultaneous hits | `THUNDERBLAZE=1 node tests/piercing-farm.cjs`, `THUNDERBLAZE=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Burst Ram, front and rear contacts, same-tick damage order, Last Hit payouts and Smite | `BURST_RAM=1 node tests/piercing-farm.cjs`, `BURST_RAM=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Tremor Smash, moving soldiers, arrow timing, Resist beside the player and Smite after a launch | `TREMOR=1 node tests/piercing-farm.cjs`, `TREMOR=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Lian Po’s Magma Slam, wall collisions, damage rings, Burst Ram, Last Hit payout, Smite range and Resist placement | `MAGMA=1 node tests/piercing-farm.cjs`, `MAGMA=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Dian Wei’s Cleave, charged approach, late contacts, Last Hit payout and Smite timing | `CLEAVE=1 node tests/piercing-farm.cjs`, `CLEAVE=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Dian Wei’s Outburst and Leap of Fury, late hits, Last Hit rewards, Fury timer placement and Smite timing | `DIAN=1 node tests/piercing-farm.cjs`, `DIAN=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Lu Bu’s Thrust, landing and sweep, airborne soldier HP, Last Hit rewards, attack speed stack placement and Smite thresholds | `HALBERD=1 node tests/piercing-farm.cjs`, `HALBERD=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Wuyan’s Shock and Awe, Hurricane Hammer, dash timing, Last Hit rewards, camp bar spacing and Smite thresholds | `HAMMER=1 node tests/piercing-farm.cjs`, `HAMMER=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Liu Shan’s Robo Smash, Overcharge slam, spin pulses and tower HP placement beside the active effect | `MECH=1 node tests/piercing-farm.cjs`, `MECH=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Kaizer’s two Blade Tempest slashes, isolation changes, interruption, Smite timing and camp selection | `node --test tests/hunt-forecast.test.js tests/kaizer-farm.test.js`, `TEMPEST=1 node tests/hunt-forecast.cjs` |
| Invincible Warrior blast, burn, dash positions, Last Hit rewards, soldier visibility with hints on or off and Smite timing | `WARRIOR=1 node tests/piercing-farm.cjs`, `WARRIOR=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Wildfire after launch, stun label and HP spacing, swept hits, critical order and Smite timing | `WILDFIRE=1 node tests/piercing-farm.cjs`, `WILDFIRE=1 node tests/hunt-forecast.cjs`, `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js` |
| Roaring Sun’s Spin, Sweep and lingering fire in the Last Hit and Smite guides | `ROAR=1 node tests/piercing-farm.cjs`, `ROAR=1 node tests/hunt-forecast.cjs` |
| Starburn passes, stabs, Resist and Spear Will spacing, moving soldiers, Last Hit rewards and Smite timing on a chasing golem | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js`, `STAR=1 node tests/piercing-farm.cjs`, `STAR=1 node tests/hunt-forecast.cjs` |
| Cloudchaser trail, closing slash, interruptions, target switches, rewards and Smite timing | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js tests/cloud-aim.test.js`, `CLOUD=1 node tests/piercing-farm.cjs`, `CLOUD=1 node tests/hunt-forecast.cjs` |
| Both Moonslash cuts against soldiers and camps, Spear Will and health bar spacing, launch timing, target changes, gold and Smite | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js`, `MOON=1 node tests/piercing-farm.cjs`, `MOON=1 node tests/hunt-forecast.cjs` |
| Devara’s direct and enhanced punches, Last Hit selection, gold and Smite timing | `node --test tests/lane-impact.test.js tests/hunt-forecast.test.js`, `PUNCH=1 node tests/piercing-farm.cjs`, `PUNCH=1 node tests/hunt-forecast.cjs` |
| Devara’s strike formations, replay, reduced motion and attack previews | `node --test tests/wish-effects.test.js tests/devara-attacks.test.js tests/field-recording.test.js`, `node tests/divine.cjs`, `CANVAS=1 node tests/divine.cjs`, `node tests/thunder-rates.cjs` |
| Last Hit through Devara’s wave, widening Legacy sweep, moving bolt target and lightning bounces | `node --test tests/piercing-farm.test.js`, `THUNDER=1 node tests/piercing-farm.cjs` and `THUNDER=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last Hit for moving soldiers under Keen Feathers and Strafe, including selection, accessible label and payout | `PIERCING=1 node tests/piercing-farm.cjs` and `PIERCING=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last Hit as a soldier enters Oak Bolt, including damage loss through a moving wave | `node --test tests/piercing-farm.test.js`, `OAK=1 node tests/piercing-farm.cjs` and `OAK=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last Hit as a soldier enters Soul Impact, including white bars, helmet, accessible label and payout | `DAJI=1 node tests/piercing-farm.cjs` and `DAJI=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last Hit during Gao’s Strike, including interrupted dashes, late arrivals, target changes and gold | `STRIKE_SWEEP=1 node --test tests/piercing-farm.test.js`, `STRIKE=1 node tests/piercing-farm.cjs` and `STRIKE=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last Hit through Gao’s opening cut and shadow lock, including moving soldiers, manual targeting, the white bar and gold payout | `SPLIT_SWEEP=1 node --test tests/piercing-farm.test.js`, `SPLIT=1 node tests/piercing-farm.cjs` and `SPLIT=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last hits through Sling, moving waves, interception, burst timing and gold | `SLING=1 node tests/piercing-farm.cjs` and `SLING=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Last hits through allied basic attacks, Oak Bolt and Daji’s spells, target switches and shared gold | `node --test tests/piercing-farm.test.js`, `node tests/piercing-farm.cjs`, `WEBGL=1 node tests/piercing-farm.cjs` |
| Allied melee attacks, sweeps, changing isolation, and replacing a doomed queued last hit | `LANE_SWEEP=1 node --test tests/lane-swings.test.js`, `MELEE=1 node tests/piercing-farm.cjs`, `MELEE=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Race moving minions against tower bolts, troop attacks, ranged windups, icicles and paired shots in 2,496 combinations. Check the queued warning and restored payout with shots approaching from opposite sides. | `LANE_SWEEP=1 node --test tests/lane-reach.test.js`, `HOMING=1 node tests/last-hit-ready.cjs`, `HOMING=1 WEBGL=1 node tests/last-hit-ready.cjs` |
| Storm and Stress sliding across projectiles near a wave or camp, including level dial clearance | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js tests/crowd-bars.test.js`, `FIRE_SLIDE=1 node tests/hunt-forecast.cjs` |
| A carrier falls to a visible ranged attack, Volley, Earworm or a Time Bomb impact. Check the order when Volley and Time Bomb cross. | `BOMB_MIXED=1 node tests/hunt-forecast.cjs`, `BOMB_VOLLEY=1 node tests/hunt-forecast.cjs`, `BOMB_NOTE=1 node tests/hunt-forecast.cjs`, `BOMB_CATCH=1 node tests/hunt-forecast.cjs` |
| Nimbus Cloud crossing projectiles, interrupted rides and Smite timing | `FIRE_NIMBUS=1 node tests/hunt-forecast.cjs`, `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js` |
| Time Bomb tracking Arthur in flight, including the fuse above a crowded camp | `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js tests/crowd-bars.test.js`, `BOMB_SWORD=1 node tests/hunt-forecast.cjs` |
| Time Bomb carriers entering Smite range during Thunderblaze, Valiant Charge, Lu Bu’s flight and Leap of Fury | `BOMB_DASH=1 node tests/hunt-forecast.cjs`, `BOMB_LEAP=1 node tests/hunt-forecast.cjs`, `BOMB_FURY=1 node tests/hunt-forecast.cjs` |
| Compare Last Hit and Smite with the live burst when Sling, Soul Impact or Oak Bolt hits before, alongside or after the throw. | `node --test --test-name-pattern="flying Time Bomb intercepted" tests/hunt-forecast.test.js` |
| Check the Smite countdown against the actual explosion when a tower shot approaches or chases a moving Time Bomb carrier. | `node --test --test-name-pattern="moving bomb carrier" tests/hunt-forecast.test.js` |
| Check Kaizer’s isolation bonus across 768 wave crossings and 160 tower shots at moving bystanders, plus visible and concealed heroes and explicit target choice. | `LANE_SWEEP=1 node --test tests/lane-reach.test.js` |
| Check **Needs isolation** on the field and Last Hit button, including opposing tower shot directions, a change during recovery, muted hints and the eventual 73 gold payout. Check both Blade Tempest arcs in the draft, skill button and Dash badge. | `ISOLATION=1 node tests/last-hit-ready.cjs`, `ISOLATION=1 WEBGL=1 node tests/last-hit-ready.cjs` |
| Check 2,880 empowered strikes against marching soldiers, including the staff and sword landing arrows. | `LANE_SWEEP=1 node --test tests/lane-reach.test.js` |
| Lose a queued minion, then requeue and collect 73 gold. Use 114 for Liu Shan, 129 for Dian Wei, 167 for Wukong or 193 for Kaizer. | `BOOST=167 node tests/last-hit-ready.cjs`, `BOOST=167 WEBGL=1 node tests/last-hit-ready.cjs` |
| Ying’s moving spear passes, ice shield slows, target choice and Wildfire racing a tower shot. The full sweep includes 576 spear encounters. | `LANE_SWEEP=1 node --test tests/lane-reach.test.js` |
| Retreat during Peacemaker, release the stick and check the second pass pays the displayed 73 gold. | `FLURRY=1 node tests/last-hit-ready.cjs`, `FLURRY=1 WEBGL=1 node tests/last-hit-ready.cjs` |
| Ying’s spear hits two minions that need the same Frostbite bonus. Check the selected minion, label and payout. | `SPEAR=1 node tests/last-hit-ready.cjs` |
| Last Hit when Frostbite becomes ready in flight, including a sale and repurchase between ticks | `GEAR=1 node tests/last-hit-ready.cjs` |
| Arthur’s charged Last Hit, a fleeing soldier, the queued warning and the replacement payout | `CHARGE=1 node tests/last-hit-ready.cjs`, `CHARGE=1 WEBGL=1 node tests/last-hit-ready.cjs` |
| Moving minions, melee contact range, manual target selection and the Last Hit reward | `LANE_SWEEP=1 node --test tests/lane-reach.test.js`, `MOVING=1 node tests/last-hit-ready.cjs`, `MOVING=1 WEBGL=1 node tests/last-hit-ready.cjs` |
| Last-hit forecasts, queued attacks and gold | `node tests/last-hit.cjs`, `node tests/burst-farm.cjs` |
| Press L during a health bar tap or a slide over overlapping enemies. Check that lifting preserves the new lock and orders no attack. Compare portrait warnings when one hero stands outside tower range. | `node tests/touch-bars.cjs`, `node tests/bar-picker.cjs`, `node tests/tower-risk.cjs`, `WEBGL=1 node tests/tower-risk.cjs` |
| Portrait taps during steering, canceled drags, visibility changes, interrupted attacks, target lines and retargeting during toolbar changes | `node tests/portrait-attack.cjs` |
| Hold Cancel through a toolbar resize while steering. Check that both message lines clear the circle, a canceled skill costs no mana, and dragging back onto an enemy portrait still casts. Includes delayed cancellation. | `node tests/cancel-target.cjs` |
| Rounded skill releases near Cancel, the dashed ring and the smart tap buffer, including deliberate final flicks | `node tests/cast-lift.cjs` |
| Portrait locks, disappearing targets, retargeting and aiming through Teleport and Vanguard prompts | `node tests/portraits.cjs`, `node tests/portrait-attack.cjs`, `node tests/click-cast.cjs` |
| Target priority, ties, settings migration and live changes | `node --test tests/priority.test.js`, `node tests/priority.cjs` |
| Last Hit and Attack warnings for Arrow Volley, Frostscar, chained lightning and a defender crossing Strafe on Nimbus Cloud, including the accessible description, two taps on the moved level badge and actual tower focus | `node --test tests/tower-risk.test.js`, `CROSSING=1 node tests/tower-risk.cjs`, `CROSSING=1 WEBGL=1 node tests/tower-risk.cjs` |
| Precision release captions, queued attacks against Thunderblaze, Blade Tempest, Nimbus and Lu Bu’s takeoff, smart targeting and empty aim in a single tick, tower warnings while retreating, and a second finger using Last Hit on the same minion | `node tests/precision-loss.cjs`, `node --test tests/precision.test.js tests/tower-risk.test.js` |
| Live tap circles, precision lock feedback and returning to an off-center skill press in portrait and landscape | `node tests/aim-buffer.cjs` or `WEBGL=1 node tests/aim-buffer.cjs` |
| Precise attacks, cancellation and three-finger steering while aiming Afterglow away from the attack target | `node tests/precision.cjs` |
| Skill and attack presses in both orders, tap and lift timing, adaptive holds, canceled drags, fan rendering and saved controls | `node tests/precision-modes.cjs` |
| Cursor and line pixels, mask gaps, depth, zoom, draw calls and cleanup | `node tests/precision-art.cjs` |

The [attack timing](controls.md#attack-timing) check in `tests/attack-batch.cjs` starts with a 1 HP Mid Lane warrior and 220 ms of recovery. A tap on tick one misses the buffer. A tap on tick six secures the solo last hit for 46 gold and 65 XP. `tests/attack-override.cjs` checks that a player steering and holding Attack can tap Last Hit or Tower during recovery and damage only the requested target. It checks three simultaneous contacts in portrait and landscape using Chrome touch injection and simulated pointer events in WebKit. Both engines also run the keyboard cases. Last Hit fits between ticks and Tower stays down for a step. The touch cases cover all three precision casting methods and check both target rings, the saved lock and damage. The cursor test uses two heroes and checks the selected target against the bars drawn on screen.

The same attack test slides from Attack to Last Hit while steering. It repeats the slide with unchanged resize notifications and with the viewport shrinking a pixel per step. Both swings must hit the minion and keep the hero locked. When the toolbar moves Last Hit under a resting thumb, a 3 px nudge must keep the hero attack. Continuing to 9 px must switch to the minion.

### Skills and touch controls

| Check | Command |
| --- | --- |
| Touch comparisons, highlighted rank changes, Arthur’s burn limit, and Dian Wei’s cleansing, Rage and healing | `node --test tests/skill-tip.test.js tests/leap-preview.test.js`, `node tests/upgrade-preview.cjs`, `node tests/live-skill-ranks.cjs` |
| Per-hero upgrade settings, recommendation pixels across all three graphics tiers, reduced motion, assistive clicks, named hold progress for skill details and rank comparison, rounded lifts, releases at the upgrade deadline and toolbar changes while steering and aiming | `node tests/skill-learning.cjs`, `node tests/upgrade-input.cjs` |
| Score and effects layout on the first frame after resize, safe area shifts, health bar placement during separate lifts, idle layout measurements and taps released before the browser reports a shift | `node tests/safe-area-shift.cjs` |
| Touch layout, matching preview and battle controls after swapping buttons at 320 × 260, simultaneous steering and casting, safe areas and rotation | `node tests/touch-layout.cjs` |
| Steering from the top edge of the joystick as a tower warning clears and returns, signal and combat button hit tests with cutouts and the home indicator | `node tests/mobile-messages.cjs` |
| All 21 button pairs, keyboard swaps, copy, reset and live skill positions | `node tests/touch-swap.cjs` |
| Steering while comparing scores, scouting, signaling and summoning the Vanguard, safe area changes, second-finger taps, aiming through kills with four assists and Vanguard lane choices, Canvas resolution changes, repeated toolbar events and lifts across rotation | `node tests/battle-multitouch.cjs`, `node tests/viewport-gestures.cjs` |
| One-second holds, dragging, primary and secondary taps through toolbar changes, both finger orders on the joystick, overlapping spell presses across lives and tooltip layout for every hero, including clearance above the portrait utility row | `node tests/hold-skill.cjs`, `node tests/joystick-taps.cjs`, `node tests/inspect-skills.cjs` |
| Wang Zhaojun’s 2,880 movement routes, queued casts, late storm entries, shield and freeze timing, touch drags and ten pulses | `ICE_SWEEP=1 node --test tests/ice-forecast.test.js`, `node tests/ice-forecast.cjs`, `WEBGL=1 node tests/ice-forecast.cjs` |
| Wang Zhaojun’s freeze effects and cleansing, crystal placement, snowfall, individual icicle impacts, overlapping pulses, blocked hits and replay seeks | `node --test tests/winter-layers.test.js tests/skill-recording.test.js tests/zhaojun.test.js`, `node tests/winter-motion.cjs` and `node tests/zhaojun.cjs` |
| Slow trails during overlapping hits, concealment, cleansing, reduced motion and replay seeks | `node --test tests/slow-trail.test.js`, `node tests/slow-trail.cjs` and `CANVAS=1 node tests/slow-trail.cjs` |
| Manual and automatic rank changes, cooldowns and reduced motion | `node tests/skill-order.cjs`, `node tests/level-up.cjs`, `node tests/rank-rings.cjs` |
| Health bar position while steering through a stun, a level gain and silence on short screens, plus camera movement and overlapping leaps | `node --test tests/health.test.js`, `node tests/mobile-bars.cjs`, `node tests/lu-bu-mirror.cjs` |
| Attack, skill, upgrade and portrait spacing across seven viewport sizes | `node tests/skill-anchors.cjs` |
| Cai Yan’s passive, healing forecasts, cooldown, replay and hero preview | `node --test tests/song-passive.test.js` and `node tests/song-passive.cjs` and `node tests/song-frame.cjs` |
| Queued heals through dashes, Time Flux coverage and Hymn’s six pulses on the health bar | `node --test tests/healing.test.js tests/charge-timer.test.js` and `SONG_DASH=1 node tests/song-position.cjs` |
| Cai Yan’s movement between pulses, shared healing, defense and Tune target changes | `node --test tests/song-flow.test.js tests/song-position.test.js` and `node tests/song-position.cjs` |
| Earworm, Time Bomb and Time Lapse during a staff lunge, Charge or Thunderblaze | `node --test tests/support-throws.test.js` and `node tests/support-throws.cjs`. For two-finger steering, run `node tests/support-throws.cjs http://127.0.0.1:4180/ 1 steer`. Use slot 0 for Time Bomb and 2 for Time Lapse. |
| Earworm against moving targets, bounce order, remaining damage and Flash during the throw | `node --test tests/note-lead.test.js` and `node tests/note-lead.cjs` |
| Earworm prediction, blocks, minion interception, fog and group aim | `node --test tests/earworm-guide.test.js` and `node tests/earworm-guide.cjs` |
| Tremble, Mortals sweep countdown, rim crossings, Nimbus, joystick flicks and two-finger Flash | `node --test tests/arena-aim.test.js` and `node tests/arena-aim.cjs`, `WEBGL=1 node tests/arena-aim.cjs` |
| Impaling Thrust crossing, queued flicks through silence and stun, Flash and damage at contact | `THRUST_SWEEP=1 node --test tests/thrust-aim.test.js` and `node tests/thrust-aim.cjs` |
| Lu Bu’s portrait beside Silence, health bar and queue prompt while the idle model and leap animation load | `node --test tests/lu-bu.test.js tests/crowd-bars.test.js`, `SLOW_LEAP=1 node tests/strike-steering.cjs http://127.0.0.1:4180/ jump` |
| Ground attacks during Blade Tempest, Thunderblaze, Charge and Wukong’s staff lunge, manual misses, tap aim, queued markers beside Cancel, level dial taps and hit damage | `node --test tests/blast-tempest.test.js tests/skill-wheel.test.js`, `node tests/blast-tempest.cjs` |
| Melee group aim, held and queued Souleater shields, Robo Smash against Blade Tempest and Thunderblaze, staff and charge contacts, Lu Bu’s takeoff, landing and queue interruption, queued Sweep and the Arc drill | `node --test tests/strike-aim.test.js tests/strike-dashes.test.js`, `node tests/strike-aim.cjs`, `node tests/strike-steering.cjs` |
| Daji’s queued charm, Heartbreaker odds while steering, staff lunges, isolation steps and combo damage | `node --test tests/heart-aim.test.js`, `node tests/heart-aim.cjs`, `node tests/heart-steering.cjs` and `node tests/heart-steering.cjs http://127.0.0.1:4180/ staff` |
| Angela’s five fireballs, moving blockers, vortex damage and Smart Flash | `node --test tests/flame-lead.test.js tests/flame-flash.test.js` and `node tests/flame-lead.cjs` |
| Angela’s queued steering, Cinders into Barrage, split hits after a KO, Blade Tempest crossings, opening beam heading, pulse damage and Stop | `node --test tests/beam-preview.test.js tests/flame-lead.test.js`, `node tests/flame-steering.cjs`, `BEAM=1 node tests/flame-lead.cjs` |
| Soul Impact and Oak Bolt against moving heroes and crossing minions, including Smart Flash | `node --test tests/piercing-lead.test.js`, `node tests/piercing-lead.cjs` and `node tests/piercing-flash.cjs` |
| Ying’s spear recovery, overlapping terrain effects, shield and movement timers, Wildfire damage, Crimson and the final thrust | `node --test tests/ying-effects.test.js tests/spear-will.test.js tests/crimson.test.js` and `node tests/spear-will.cjs` |
| Hold and release Split, check both HP estimates, then follow the shadow through selection and impact | `SPLIT_SWEEP=1 node --test tests/split-aim.test.js`, `node tests/split-aim.cjs`, `WEBGL=1 node tests/split-aim.cjs` |
| Strike into Sling, queued direction, clipped landings, tower protection and shield spending | `SLING_COMBO=1 node --test tests/sling-aim.test.js`, `node tests/gao-aim.cjs`, `WEBGL=1 node tests/gao-aim.cjs` |
| Sling against Wukong’s staff lunge during aim, queue and flight | `node tests/ram-tempest.cjs http://127.0.0.1:4180/ sling` |
| Sling interception, tap aim, Flash, rear corners and direct damage | `node --test tests/sling-aim.test.js tests/piercing-danger.test.js` and `node tests/sling-aim.cjs` |
| Soul Impact and Oak Bolt group aim, damage estimates, Flash and Shroud | `node --test tests/piercing-aim.test.js` and `node tests/piercing-aim.cjs` |
| Group aim, visibility, bonus damage zones, manual override and bot predictions | `node --test tests/area-aim.test.js` and `node tests/area-aim.cjs` |
| Target changes between frames, short stuns, visibility and respawn | `node --test tests/skill-modes.test.js` and `node tests/skill-modes.cjs` |
| Quick taps, simultaneous stick and skill releases, last-moment turns and keyboard direction | `node tests/movement-cast.cjs` and `CANVAS=1 node tests/movement-cast.cjs` |
| Storm Awakening, allied shields, lightning range, cooldowns, Practice and replay seeks | `node --test tests/awakening.test.js`, `node tests/awakening.cjs` and `node tests/storm.cjs` |
| Tempest Dragon skinned glow, scrolling smoke, reduced motion and spell depth | `node tests/storm-surface.cjs` and `node tests/monster-motion.cjs` |
| Shadow Vanguard flight, bot lane choice, practice and controls | `node --test tests/shadow.test.js tests/vanguard-fire.test.js tests/river-practice.test.js`, `node tests/shadow.cjs` and `node tests/vanguard-guide.cjs` |
| Recovery forecasts, Healing Dew on touchscreens, pickup sharing and replay regrowth | `node --test tests/healing-forecast.test.js tests/dew.test.js tests/recovery.test.js`, `node tests/dew-mouse.cjs`, `node tests/dew-touch.cjs` and `node tests/dew-replay.cjs` |
| Vision Spirit touch controls, observer sight, held contact and replay camera | `node --test tests/vision-spirit.test.js tests/spirit-recording.test.js`, `node tests/vision-spirit.cjs`, `node tests/spirit-practice.cjs` and `node tests/spirit-replay.cjs` |
| Shadow Path recording and replay in both renderers | `node --test tests/vanguard-recording.test.js` and `node tests/vanguard-replay.cjs` |
| Quick chat, objective calls, sight changes and held scoreboard buttons | `node --test tests/battle-chat.test.js tests/objective-orders.test.js tests/objective-response.test.js`, `node tests/objective-orders.cjs` |
| Allied Smite calls, bot positioning, visibility and replay markers | `node --test tests/river-team.test.js tests/objective-response.test.js tests/bar-recording.test.js`, `node tests/river-team.cjs` and `node tests/bar-replay.cjs` |
| Execute and Smite Aura previews, Ice Armor, Spikemail returns, Destiny, Sanctuary, vision and cooldown refunds | `node --test tests/finish-preview.test.js` and `node tests/finish-preview.cjs` |
| Held Smite timing, direct and area damage from empowered attacks, allied Hunter pulses, Sling interception and detonation, pack movement, Primal Bond expiry and safe camp finishes | `node --test tests/hunt-forecast.test.js`, `node tests/hunt-forecast.cjs` and `SWING=1 node tests/hunt-forecast.cjs` |
| Gao’s Strike on stationary camps and river bosses, interruption, immunity, invasion damage, Smite release and tower HP beside the skill buttons | `STRIKE_SWEEP=1 node --test tests/hunt-forecast.test.js`, `STRIKE=1 node tests/hunt-forecast.cjs`, `STRIKE=1 WEBGL=1 node tests/hunt-forecast.cjs` |
| Gao’s opening cut and locked shadow, moving camps, crowded allied HP bars, Smite targeting and release in both phone orientations | `SPLIT_SWEEP=1 node --test tests/hunt-forecast.test.js`, `SPLIT=1 node tests/hunt-forecast.cjs`, `SPLIT=1 WEBGL=1 node tests/hunt-forecast.cjs` |
| Devara’s wave and Legacy bounces in the Smite guide, including the HP strip, KO warning, accessible countdown and release | `THUNDER=1 node tests/hunt-forecast.cjs` |
| Shark Cannon and Burning Sun Arrow splash, Recall between shots, hero interception, camp resets, Smite timing and Last Hit rewards | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js`, `SPLASH=1 node tests/hunt-forecast.cjs`, `SPLASH=1 node tests/piercing-farm.cjs` and `SPLASH=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Dashing heroes crossing Garuda’s arrows and Angela’s fireballs and Cinders | `SWEEP_BLOCK=1 node tests/piercing-farm.cjs` |
| Garuda’s released Volley and Burst arrows, interception, Last Hit rewards and Smite timing | `node --test tests/piercing-farm.test.js tests/hunt-forecast.test.js`, `VOLLEY=1 node tests/hunt-forecast.cjs`, `VOLLEY=1 node tests/piercing-farm.cjs` and `VOLLEY=1 WEBGL=1 node tests/piercing-farm.cjs` |
| Angela’s beam steering, channel interruption, Burning, Smite timing and Last Hit selection | `BEAM=1 node tests/hunt-forecast.cjs`, `BEAM=1 node tests/piercing-farm.cjs` and `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js tests/beam-danger.test.js tests/bot-beam.test.js` |
| Devara’s two Judgment blasts, interception, knockback, camp resets, Smite range and Last Hit targets | `JUDGMENT=1 node tests/hunt-forecast.cjs`, `JUDGMENT=1 node tests/piercing-farm.cjs` and `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js tests/judgment.test.js` |
| Cai Yan’s Earworm, intercepted shots, return visits, broken locks and camp resets in the Smite guide | `NOTE_DASH=1 node tests/hunt-forecast.cjs`, `NOTE=1 node tests/hunt-forecast.cjs` and `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js tests/cai-yan.test.js tests/note-lead.test.js` |
| Sun Bin’s Smite windows, intercepted bombs, early blasts, field collapse and separate HUD timers | `TIME=1 node tests/hunt-forecast.cjs` and `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js tests/sun-bin.test.js` |
| Xiao Qiao’s outward and returning fan, Breeze scans, and selected meteors in the Smite guide | `QIAO=1 node tests/hunt-forecast.cjs` and `node --test tests/hunt-forecast.test.js tests/piercing-farm.test.js` |
| Angela’s Fireballs, Burning and Cinders in the Smite guide, including the HP strip, KO warning, accessible countdown and release | `ANGELA=1 node tests/hunt-forecast.cjs` |
| Remaining Fireballs after a blocker falls or dashes clear, shields and the Smite window | `FIRE_GUARD=1 node tests/hunt-forecast.cjs`, `FIRE_DASH=1 node tests/hunt-forecast.cjs` |
| Daji’s released wave, charm and individual hearts in the held Smite guide, including timing, KO warnings and release | `DAJI=1 node tests/hunt-forecast.cjs` |
| Crowded teammate bars, enemy level placement and taps, Smite target swords, accessible target names, identical golem countdowns, swing timing, range warnings, boss notice overlap, lost locks and protected minions | `SPLASH=1 node tests/hunt-forecast.cjs`, `node tests/smite-lock.cjs`, `WEBGL=1 node tests/smite-lock.cjs` and `node --test tests/smite-aim.test.js tests/smite-hud.test.js tests/unit-bars.test.js tests/crowd-bars.test.js` |
| Smite during boss fights, including crossing targets, final swipes, lost vision, expired targets and Teleport protection | `node tests/smite-release.cjs` and `node --test tests/common.test.js` |
| Arthur and Dian Wei aim through crossings, lost targets, empty previews, final swipes and tap releases in Chrome | `node tests/leap-release.cjs` and `node --test tests/skill-buffer.test.js` |
| Mana costs at every skill rank, queued upgrades, low MP warnings, retries and the delayed ready effect | `node --test tests/skill-tip.test.js tests/rank-mana.test.js`, `node tests/skill-mana.cjs`, `WEBGL=1 node tests/skill-mana.cjs` |
| Free follow-up countdowns, last arrow, queued cast expiry, early cleanse and lifting after a cooldown reset | `node --test tests/recast.test.js tests/skill-form.test.js tests/skill-buffer.test.js`, `node tests/recast-input.cjs`, `WEBGL=1 node tests/recast-input.cjs` |
| Queued projectile aim, the first movement step and Chaos Cinders splash | `node --test tests/queued-lead.test.js` |
| Queued skills, release timing and cancellation | `node tests/skill-buffer.cjs`, `node tests/skill-modes.cjs`, `node tests/skill-wait.cjs`, `node tests/skill-interrupt.cjs` (also with `WEBGL=1`) |
| Enemy cast range, attack reach after a dash, timing, aim, repeat, interruptions and a Shroud block in Recent hits | `node --test tests/practice-cast.test.js`, `node tests/practice-cast.cjs` |
| Practice speed, single ticks, quick taps between draws, two-finger input and projectile release | `node --test tests/match-clock.test.js`, `node tests/practice-speed.cjs` |
| Recent practice hits, shields, immunity and damage filters | `node --test tests/practice.test.js tests/combat-text.test.js`, `node tests/practice-hits.cjs`, `node tests/combat-text.cjs` |
| Lead moving targets, patrols, coverage and predicted freeze damage | `node --test tests/lead-aim.test.js` and `node tests/lead-aim.cjs` |
| Practice target formations, group hits, placement restrictions and damage by target | `node --test tests/practice-targets.test.js` and `node tests/practice-targets.cjs` |
| Practice swaps, mirror spells, action damage, scoreboard totals and restarts | `node tests/change-hero.cjs`, `node tests/change-enemy.cjs`, `CANVAS=1 node tests/change-enemy.cjs` |
| Practice combos, step icons, completion, freeze countdown and hit timing review | `node tests/skill-combos.cjs` |
| Cooldown completion, delayed sparks, rapid reuse, overlap and reduced motion | `node --test tests/skill-ready.test.js` and `node tests/skill-ready.cjs` |
| Follow-up icons, cyan timers, costs, damage and team reports | `node tests/skill-forms.cjs`, `node tests/skill-sweep.cjs` |
| Press timing, Cancel placement, final release and cancellation delay | `node tests/touch-cast.cjs`, `node tests/skill-cursor.cjs`, `node tests/wheel-cancel.cjs` |
| Touch aiming lessons, timed Cancel cues for both zones and practice drags | `node tests/gesture-guide.cjs` |
| Honeysweet Breeze launch timing, late entries, queued placement and damage after Fan or Meteor Storm | `BREEZE_SWEEP=1 node --test tests/breeze-aim.test.js`, `node tests/breeze-aim.cjs`, `WEBGL=1 node tests/breeze-aim.cjs` |
| Honeysweet Breeze entry, a Blade Tempest dash into the last scan, all six launch checks, Flash and expiring protection | `BREEZE_ROUTES=1 node --test tests/breeze-danger.test.js`, `node tests/breeze-danger.cjs`, `WEBGL=1 node tests/breeze-danger.cjs` |
| Xiao Qiao’s combo, returning fan, hostile whirlwind, reduced motion and meteor impacts | `node tests/xiao-qiao.cjs`, `node tests/fan-motion.cjs`, `node tests/meteor-storm.cjs` |
| First meteor damage, four-hit counter, incoming warning, Shroud timing and steering through the first search | `node tests/meteor-guard.cjs` and `node tests/meteor-guard.cjs http://127.0.0.1:4180/ steer` |
| Excalibur tracking, Flash into brush, Shroud, seal timing and burn limits | `node --test tests/excalibur-danger.test.js`, `node tests/excalibur-danger.cjs` |
| Three overlapping Arc bars, tap and release locks on each strip or dial, Gao’s Strike tap, visible strides, group aim, queued turns, manual overrides, bot casts and tower safety on both legs | `GAO_SWEEP=1 node --test tests/gao-aim.test.js`, `STRIKE=1 node tests/ram-assist.cjs`, `STRIKE=1 WEBGL=1 node tests/ram-assist.cjs` |
| Strike retreat, moving contacts, Sling stun, queued aim and tower range | `GAO_SWEEP=1 node --test tests/gao-aim.test.js`, `node tests/gao-aim.cjs`, `WEBGL=1 node tests/gao-aim.cjs` |
| Battle Spirit between contacts, damage resistance and healing on decay | `node --test tests/lian-po.test.js tests/battle-spirit.test.js` |
| Shadow charge, detection boundary, paused refill, Storm timing, warning icon, replays and run animation | `python3 tools/skill_actions.py --check --apk HonorOfKings-12.1.1.10-EN.apk`, `node --test tests/shadow-warning.test.js tests/awakening.test.js tests/locomotion.test.js tests/field-recording.test.js`, `node tests/shadow-warning.cjs`, `node tests/shadow-replay.cjs`, `node tests/gao.cjs` |
| Split’s opening and homing effects, quality levels, fog and preview | `python3 tools/split_effects.py --apk HonorOfKings-12.1.1.10-EN.apk --check`, `node --test tests/gao.test.js`, `node tests/gao.cjs`, `node tests/double-vision.cjs`, `node tests/stage-effects.cjs` |
| Split selection after shielded or lethal cuts, partial escapes, Flash inside the ring as immunity expires, Flash after lock, Shroud and Sling | `node --test tests/gao-danger.test.js`, `node tests/split-danger.cjs`, `WEBGL=1 node tests/split-danger.cjs` |
| Blade Tempest held aim, staff lunges, isolation, armor changes, queued steering and Practice damage | `node --test tests/tempest-aim.test.js`, `node tests/advance-steering.cjs`, `node tests/tempest-aim.cjs`, `WEBGL=1 node tests/tempest-aim.cjs` |
| Furious Advance held aim, queued steering, Valiant Charge and Blade Tempest crossings, execution threshold and Practice damage | `node --test tests/advance-aim.test.js`, `node tests/advance-steering.cjs`, `ADVANCE=1 node tests/tempest-aim.cjs`, `ADVANCE=1 WEBGL=1 node tests/tempest-aim.cjs` |
| Furious Advance interception, Flash, defense prompts, walking and Practice | `node --test tests/advance-danger.test.js`, `ADVANCE=1 node tests/cudgel-danger.cjs`, `ADVANCE=1 WEBGL=1 node tests/cudgel-danger.cjs` |
| Golden Cudgel range, entry, reversal, late hits, marks, shared Shroud timing and Flash | `node --test tests/cudgel-danger.test.js`, `node tests/cudgel-danger.cjs`, `WEBGL=1 node tests/cudgel-danger.cjs` |
| Invincible Warrior blast and burn timing, walking across both rings, reversing direction, dash positions, Recall, Flash and Practice | `node --test tests/warrior-danger.test.js`, `WARRIOR=1 node tests/tempest-danger.cjs`, `WARRIOR=1 WEBGL=1 node tests/tempest-danger.cjs` |
| Blade Tempest slash and launch timing, late entries, walking exits, Flash and Shroud | `node --test tests/tempest-danger.test.js`, `node tests/tempest-danger.cjs`, `WEBGL=1 node tests/tempest-danger.cjs` |
| Lian Po’s queued Magma Slam, damage bands, reset, landing, cancel button and return dash | `MAGMA_SWEEP=1 node --test tests/magma-aim.test.js`, `node tests/magma-aim.cjs`, `WEBGL=1 node tests/magma-aim.cjs` |
| Escaping Magma Slam, damage tiers, immunity, Flash, bot reactions and practice range | `MAGMA_SWEEP=1 node --test tests/magma-danger.test.js`, `node tests/magma-danger.cjs`, `WEBGL=1 node tests/magma-danger.cjs` |
| Cloudchaser and Thunderblaze bot casts, movement order, group turns, protection, tower safety and rescue links | `node --test tests/bot-dash-aim.test.js` |
| Devara’s Thunderblaze hit timing, tap lead, group aim, shield blocks and queued tower warnings | `THUNDER_SWEEP=1 node --test tests/thunder-aim.test.js tests/thunder-assist.test.js tests/movement-danger.test.js`, `node tests/thunder-aim.cjs`, `WEBGL=1 node tests/thunder-aim.cjs` |
| Strike, Cloudchaser, Thunderblaze and Lian Po’s attacks against Blade Tempest, Charge and staff lunges, queued takeoff, Cancel placement and opening Walk during a duel | `node --test tests/lian-tempest.test.js tests/sweep-tempest.test.js tests/sweep-dashes.test.js`, `node tests/ram-tempest.cjs` |
| Burst Ram hit timing, wall slides, moving targets and queued releases | `RAM_SWEEP=1 node --test tests/ram-aim.test.js`, `node tests/ram-aim.cjs`, `WEBGL=1 node tests/ram-aim.cjs` |
| Incoming grenades and Air Support, Nimbus Cloud, movement near the edge, Shroud and Flash | `ORDNANCE_ROUTES=1 node --test tests/grenade-danger.test.js`, `node tests/grenade-danger.cjs`, `WEBGL=1 node tests/grenade-danger.cjs` |
| Luban’s grenade timing, aim on the move, Strafe interruption and Air Support shield interactions | `GRENADE_SWEEP=1 node --test tests/grenade-aim.test.js`, `node tests/grenade-aim.cjs`, `WEBGL=1 node tests/grenade-aim.cjs` |
| Wuyan’s Hurricane Hammer, steering, moving targets, dash interruption, Flash and edge damage | `HAMMER_SWEEP=1 node --test tests/hammer-aim.test.js`, `node tests/hammer-aim.cjs`, `WEBGL=1 node tests/hammer-aim.cjs` |
| Wuyan’s Shock and Awe, dash landings, interrupted casts, Ice Armor and moving targets | `SLAM_SWEEP=1 node --test tests/slam-aim.test.js`, `node tests/slam-aim.cjs`, `WEBGL=1 node tests/slam-aim.cjs` |
| Hou Yi’s Afterglow center and rim, moving targets, queued placement and damage through impact | `AFTERGLOW_SWEEP=1 node --test tests/afterglow-aim.test.js`, `node tests/afterglow-aim.cjs`, `WEBGL=1 node tests/afterglow-aim.cjs` |
| Incoming Afterglow, Blade Tempest entry into the center, entry on foot, protection timing and Flash landings | `AFTERGLOW_ROUTES=1 node --test tests/afterglow-danger.test.js`, `node tests/afterglow-danger.cjs`, `WEBGL=1 node tests/afterglow-danger.cjs` |
| Burst Ram tap assistance, visible movement, defense exposure and compact status icons | `RAM_SWEEP=1 node --test tests/ram-assist.test.js`, `node tests/ram-assist.cjs`, `WEBGL=1 node tests/ram-assist.cjs` |
| Queued Tremor Smash, terrain, steering, Flash, hit predictions and launch | `TREMOR_SWEEP=1 node --test tests/tremor-aim.test.js`, `node tests/tremor-aim.cjs`, `WEBGL=1 node tests/tremor-aim.cjs` |
| Enemy Tremor Smash warnings, early retreat through slows and Flash steering risk | `TREMOR_SWEEP=1 node --test tests/tremor-danger.test.js`, `node tests/tremor-danger.cjs`, `WEBGL=1 node tests/tremor-danger.cjs` |
| Burst Ram, Thunderblaze, Cloudchaser, Strike, Cleave, Leap of Fury and Outburst warnings, walking exits, Flash, Shroud and Sling detonation timing | `node --test tests/dash-danger.test.js tests/dian-danger.test.js tests/gao-danger.test.js`, `node tests/flash-danger.cjs`, `node tests/dash-danger.cjs`, `WEBGL=1 node tests/dash-danger.cjs` |
| Time Bomb, Sling, Soul Impact, Oak Bolt, Earworm and Vortex Brand warnings, unit interception, crossing shots, Shroud, Flash, Thunderblaze, Furious Advance and walking exits | `node --test tests/piercing-danger.test.js`, `node tests/piercing-danger.cjs` |
| Blossoming Fan against moving heroes and soldiers, staff lunges, two-thumb steering, curved returns and Smart Flash | `node --test tests/fan-lead.test.js` and `node tests/fan-lead.cjs` |
| Blossoming Fan, Thunderblaze escapes, crossing allies, steering, Flash, split hits and dodges | `node --test tests/fan-danger.test.js`, `node tests/fan-danger.cjs` |
| Scorching Barrage, split hits, moving blockers, shields, group targeting and sidesteps | `node --test tests/barrage-danger.test.js`, `node tests/barrage-danger.cjs`, `node tests/cinder-danger.cjs` |
| Chaos Cinders, moving pulses, Thunderblaze and Blade Tempest interceptions, assisted aim, tapping HP bars while stunned and escape routes | `node --test tests/cinder-danger.test.js`, `node tests/cinder-danger.cjs` |
| Arthur’s Whirl and charged attack together, including the damage report, Shroud, shield breaks and early stops | `node --test tests/charge-aim.test.js`, `CHARGE=combo node tests/tempest-aim.cjs`, `CHARGE=combo WEBGL=1 node tests/tempest-aim.cjs` |
| Arthur’s Valiant Charge range, queued release, free dash, moving targets and strike countdown | `node --test tests/charge-aim.test.js`, `CHARGE=1 node tests/tempest-aim.cjs`, `CHARGE=1 WEBGL=1 node tests/tempest-aim.cjs` |
| Arthur’s Whirl opening damage, queued casts, individual timers and Flash landing | `node --test tests/whirl-aim.test.js`, `WHIRL=1 node tests/tempest-aim.cjs`, `WHIRL=1 WEBGL=1 node tests/tempest-aim.cjs` |
| Whirling Strike crossings, reversals and repeat timing, Holy Mark, Practice, Shroud, Winds and Flash | `node --test tests/whirl-danger.test.js`, `WHIRL=1 node tests/tempest-danger.cjs`, `WHIRL=1 WEBGL=1 node tests/tempest-danger.cjs` |
| Hurricane Hammer and Take It for a Spin, crossing the rim, reversing, slows, interrupted dashes, Shroud and Flash | `node --test tests/spin-danger.test.js`, `node tests/spin-danger.cjs` |
| Flash against Echo bounces, moving relays and landings, cast timer and damage number spacing, arrow interception during Charge, splash, melee attacks, lunges, Robo Smash, slams and overlapping spin pulses | `node --test tests/flash-landing.test.js tests/shot-danger.test.js tests/skill-threats.test.js` and `node tests/flash-landing.cjs` |
| Wall collisions, distance readouts and blocked Flash attempts | `node --test tests/dash.test.js`, `node tests/collision.cjs` and `node tests/flash.cjs` |
| Flash landings, late cleave contacts, overlapping warnings, repeat hits and bot escapes | `node --test tests/flash-danger.test.js`, `node tests/flash-danger.cjs`, `WEBGL=1 node tests/flash-danger.cjs` |
| Shock and Awe center and rim, both Divine Judgment contact windows, Blade Tempest, staff, Valiant Charge and Thunderblaze interceptions, walking, spell protection and Flash | `node --test tests/ground-danger.test.js`, `node tests/flash-landing.cjs`, `BLAST_ROUTES=1 node --test tests/slam-judgment.test.js`, `node tests/ground-danger.cjs`, `WEBGL=1 node tests/ground-danger.cjs` |
| Impaling Thrust arc boundaries, walking behind Lu Bu, Flash on either hero, bot escapes and 1,440 routes | `THRUST_ROUTES=1 node --test tests/thrust-danger.test.js`, `node tests/ground-danger.cjs`, `WEBGL=1 node tests/ground-danger.cjs` |
| Wukong vaulting clear of a freeze, with an ally or enemy already in motion | `node --test tests/ground-danger.test.js tests/pulse-fields.test.js`, `node tests/ground-danger.cjs` |
| Ground attack countdowns during Thunderblaze, Arthur’s charge and Wukong’s staff dash, Lu Bu’s launch, moving sweep and arena crossings, Frigid Prison entry, Flash, control resistance, walls and interrupted casts | `LEAP_ROUTES=1 PRISON_SWEEP=1 node --test tests/ground-danger.test.js`, `node tests/ground-danger.cjs`, `WEBGL=1 node tests/ground-danger.cjs` |
| Winter Is Here, Arrows of Gold and Seal, walking, using Blade Tempest or flying into and out of pulses, Flash timing, overlapping fields, defensive skills and bot routes | `PULSE_SWEEP=1 node --test tests/pulse-fields.test.js`, `node tests/pulse-fields.cjs`, `node tests/excalibur-danger.cjs`, `WEBGL=1 node tests/pulse-fields.cjs` |
| Angela’s beam, approaching hits, re-entry, pulse damage, Thunderblaze, safe exits, Shroud and fixed Practice aim | `node --test tests/beam-danger.test.js tests/beam-preview.test.js tests/bot-beam.test.js`, `node tests/beam-danger.cjs` |
| Overlapping enemy health bars, status expiry during Nimbus, Recall meters and repeat taps on Canvas and WebGL | `node --test tests/crowd-bars.test.js`, `STATUS_BARS=1 node tests/thunder-preview.cjs` (development server) |
| Devara’s Legacy chain, wave labels, interrupted Nimbus flights and reflected HP during two-finger steering | `node --test tests/counter-spread.test.js`, `node tests/thunder-preview.cjs` (development server) |
| Kaizer’s isolation bonus, interrupted swings and landing rings while holding Attack | `SWING_LEAP=1 node tests/swing-preview.cjs` (development server) |
| Melee crossings, critical hits, Kaizer isolation, Wuyan’s hammer, Liu Shan’s Overcharge, Dian Wei’s late Cleave hits, Nimbus and tower fire | `MELEE_CROSSINGS=1 node --test tests/swing-preview.test.js tests/tower-risk.test.js`, `HAMMER_CROSSING=1 node tests/swing-preview.cjs`, `SLAM_CROSSING=1 node tests/swing-preview.cjs`, `CLEAVE_CROSSING=1 node tests/swing-preview.cjs` (development server) |
| Ying’s uncharged swing while steering, escaping locks, hidden targets and reflected HP | `YING_CROSSING=1 node tests/swing-preview.cjs` (development server) |
| Spear Will hit counts before and after release, hidden heroes, late entrants and Wildfire after stun | `node tests/spear-contacts.cjs` (development server) |
| Wukong and Kaizer dash landings, secondary hits, escapes and reflected HP | `DASH_CROSSING=staff node tests/swing-preview.cjs`, `DASH_CROSSING=sword node tests/swing-preview.cjs` (development server) |
| Melee area previews, reflection, hidden targets and Nimbus flights crossing Keen Feathers or Strafe | `node --test tests/swing-preview.test.js`, `node tests/swing-preview.cjs` (development server) |
| Melee windups, collateral hits, mixed damage, bot reactions and Practice follow-ups | `node --test tests/melee-threats.test.js`, `node tests/melee-threats.cjs` |
| Impact rings, Flash escapes, enemy equipment drills and replay seeking | `node --test tests/impact.test.js tests/practice-cast.test.js`, `node tests/impact.cjs`, `node tests/practice-cast.cjs` |
| Daybreak reach, Sunpool targets on Nimbus crossings and landing ticks, bot openings and replay seeking | `node --test tests/daybreak.test.js tests/sunpool-preview.test.js`, `node tests/daybreak.cjs`, `node tests/attack-move.cjs` |
| Item cooldowns, Maim and slow timers, desktop and phone healing previews, replay seeking | `node --test tests/item-deadlines.test.js`, `node tests/item-healing.cjs` (development server) |
| Traceless healing, visibility under Shattered Ice, early expiry and replay seeking | `node --test tests/traceless.test.js`, `node tests/traceless.cjs` |
| Multi-target reflection, walking and flying targets, weapon contacts, automatic holds and visible warnings in 5v5 | `node --test tests/counter-spread.test.js`, `node tests/counter-spread.cjs` (development server) |
| Spikemail return damage, lethal attack holds, vision, replay and Practice drill | `node --test tests/countersiege.test.js`, `node tests/countersiege.cjs` |
| Phantom pulse timing, shield payments, bot escapes, replay seeking and the Practice hit log | `node --test tests/phantom.test.js`, `node tests/phantom.cjs`, `node tests/defensive-actives.cjs` |
| Pure Sky and Sky Dome activation, visibility, item swaps, kill refresh and replay seeking | `node --test tests/sky.test.js`, `node tests/sky.cjs`, `node tests/moon-guard.cjs` |
| Dispel timing, Sky Dome control removal, Blood Fury shield payments and bot reactions | `node --test tests/dispel.test.js`, `node tests/active-items.cjs`, `node tests/moon-guard.cjs` |
| Moonguard timing before lethal damage, earlier control and bot reactions | `node --test tests/moon-guard.test.js`, `node tests/moon-guard.cjs` |
| Protecting Winds, incoming physical and magic damage, control immunity, tower retreat and touch captions | `node --test tests/winds.test.js tests/skill-threats.test.js`, `node tests/winds.cjs` |
| Wukong’s Shroud and vault speed timers, Shroud countdown against Daji’s homing hearts, bot reactions, ground warnings and Ice Armor | `node --test tests/shroud.test.js tests/skill-threats.test.js`, `node tests/shroud.cjs` |
| Purify control breaks, Charm lock loss, immunity at impact, bot reactions and early detonation warnings | `node --test tests/purify.test.js tests/purify-forecast.test.js`, `node tests/purify.cjs` |
| Golden Winged Blessing range, shield, damage, queues and controls | `node --test tests/gold-aim.test.js`, `node tests/blessing-aim.cjs`, `WEBGL=1 node tests/blessing-aim.cjs` |
| Arrows of Gold placement, 720 moving routes, separate pulse clocks, shield overlap and five hits on two heroes | `GOLD_SWEEP=1 node --test tests/gold-aim.test.js`, `node tests/gold-aim.cjs`, `WEBGL=1 node tests/gold-aim.cjs` |
| Garuda’s three basic attacks, piercing strip, Flash, magic damage, diagonal hits, Nimbus entry, last-tick landings and Volley interruptions | `node --test tests/feather-danger.test.js tests/garuda-devara.test.js`, `node tests/feather-danger.cjs`, `WEBGL=1 node tests/feather-danger.cjs` |
| Lead a visible Nimbus, drag away and return, then check the first interruption tick and total damage | `node tests/volley-nimbus.cjs` and `WEBGL=1 node tests/volley-nimbus.cjs` |
| Wings of Judgment with Group and Lead on a strafing Pair, priority colors, hit counts, manual override and combined Practice damage | `GROUP=1 node tests/volley-aim.cjs` and `GROUP=1 WEBGL=1 node tests/volley-aim.cjs` |
| Wings of Judgment against a strafing hero, including tap, drag, queued release, moving caster, blockers and measured damage | `LEAD=1 node tests/volley-aim.cjs` and `LEAD=1 WEBGL=1 node tests/volley-aim.cjs` |
| Flash during Wings of Judgment, lane direction, airborne arrows, missed shots, accessible hints and measured damage | `node tests/volley-flash.cjs` and `WEBGL=1 node tests/volley-flash.cjs` |
| Wings of Judgment forward spread, Nimbus interception and landing, moving blockers, queues, joystick flicks, Sprint, Divine Wind, final flights, two-finger Burst steering, Dread, Flash, Shroud and all three radial waves against the Practice damage report | `node --test tests/volley-aim.test.js`, `node tests/volley-aim.cjs`, `WEBGL=1 node tests/volley-aim.cjs` |
| Volley and Burst against Blade Tempest and Lu Bu landings, wounded or moving soldiers, teammates walking, reversing or finishing Recall, Nimbus crossings and forced landings under Keen Feathers, Volley or Burst, Sprint, Divine Wind, shields, dodge arrows and countdowns clear of nearby heroes and controls, the Flash warning and each impact tick | `node --test tests/volley-danger.test.js tests/battle-projection.test.js tests/piercing-lead.test.js`, `node tests/volley-cover.cjs`, `WEBGL=1 node tests/volley-cover.cjs` |
| Wings of Judgment, Burst, Fear during dashes, Robo Smash interruptions, interrupted Nimbus, Sprint, Shroud, Flash and Practice recast | `node --test tests/volley-danger.test.js tests/practice-cast.test.js`, `node tests/volley-danger.cjs`, `WEBGL=1 node tests/volley-danger.cjs` |
| Air Support scans, landscape caption clearance, Nimbus Cloud crossings, moving targets, queued release, marked shell damage, slows, shields and minion kills | `SUPPORT_SWEEP=1 node --test tests/support-aim.test.js`, `node tests/support-aim.cjs`, `WEBGL=1 node tests/support-aim.cjs`, `node tests/scan-caption.cjs`, `WEBGL=1 node tests/scan-caption.cjs` |
| Air Support scan timing across all 30 cast phases, status countdown, scouting, movement and expiry | `node --test tests/luban.test.js`, `node tests/air-support.cjs` |
| Suppressive Fire round timing, Blade Tempest, Lu Bu landings, Nimbus crossings and interrupted landings, dodges, Flash and physical immunity | `node --test tests/strafe-danger.test.js tests/luban.test.js`, `node tests/strafe-danger.cjs`, `WEBGL=1 node tests/strafe-danger.cjs` |
| Vortex Brand tap aim, moving blockers, armor range, drag override and restored lead | `node --test tests/brand-lead.test.js`, `node tests/brand-lead.cjs`, `WEBGL=1 node tests/brand-lead.cjs` |
| Vortex Brand during a staff lunge, including queued hits and catch time | `node --test tests/brand-lead.test.js`, `node tests/ram-tempest.cjs http://127.0.0.1:4180/ brand` |
| Ranged basic attacks during enemy dashes, Volley and Sunpool selection, tower cover, shields, reflected HP and Devara’s punch against Burst Ram | `PUNCH_DASH=1 node tests/ranged-dash.cjs`, `node --test tests/ranged-dash.test.js tests/counter-spread.test.js tests/tower-risk.test.js`, `node tests/ranged-dash.cjs` |
| Vortex Brand aim order, damage, moving targets, steering through release, catch timing, expiry and cooldown refunds | `node --test tests/brand-aim.test.js`, `node tests/brand-aim.cjs`, `WEBGL=1 node tests/brand-aim.cjs` |
| Vortex Brand range, ricochets, Shroud, Winds and Flash before and after a lock | `node --test tests/brand-danger.test.js`, `node tests/brand-danger.cjs`, `RELAY=1 node tests/brand-danger.cjs` (source server), `WEBGL=1 node tests/brand-danger.cjs` |
| Earworm direct hits, bounce selection, repeat locks, Shroud and Flash | `node --test tests/piercing-danger.test.js tests/skill-threats.test.js`, `node tests/earworm-danger.cjs`, `RELAY=1 node tests/earworm-danger.cjs` (source server), `WEBGL=1 node tests/earworm-danger.cjs` |
| Time Lapse opening, splash, diagonal hits, Shroud, Flash, walking out and reentering before the second hit | `LAPSE_ROUTES=1 node --test tests/piercing-danger.test.js tests/time-lead.test.js tests/bot-projectiles.test.js`, `node tests/lapse-danger.cjs`, `WEBGL=1 node tests/lapse-danger.cjs` |
| Time Bomb and Time Lapse against moving targets, interception, queued casts and damage estimates | `node --test tests/time-lead.test.js` and `node tests/time-lead.cjs` |
| Time Bomb carriers, hidden caster, turn away and reverse, Flash blast radius, bot movement and replay perspective | `node --test tests/bomb-safety.test.js tests/spell-recording.test.js`, `node tests/bomb-safety.cjs` |
| Sun Bin’s queued Time Flux, shields, Destiny saves, escape speed and healing preview | `node --test tests/flux-aid.test.js tests/flux-protection.test.js`, `node tests/flux-aid.cjs` and `FLUX_QUEUE=1 node tests/flux-aid.cjs` |
| Sun Bin’s countdown on heroes and camps, Time Flux and Time Lapse | `node tests/sun-clock.cjs`, `node tests/sun-bin.cjs` |
| Wukong’s seven-second staff preview and combat glow | `node tests/staff-preview.cjs`, `node tests/staff-power.cjs` |
| Ying’s Spin and Sweep transitions and landing aim | `node tests/ying-aim.cjs` |
| Moonslash, Cloudchaser, Starburn, Spin and Sweep against Blade Tempest, Thunderblaze, Charge, a staff lunge and Lu Bu’s leap, queued taps, interrupted dashes, healing and covered impact markers | `node --test tests/ying-dashes.test.js tests/ying-contacts.test.js tests/roaring-aim.test.js`, `node tests/ram-tempest.cjs` |
| Starburn landing, four stabs, return timing, Spin interruption and Cloudchaser combos | `node --test tests/star-aim.test.js`, `node tests/star-aim.cjs`, `WEBGL=1 node tests/star-aim.cjs` |
| Moonslash tap lead, bot casts against launch resistance, team vision, group targeting, locked heroes, sudden stops and manual override | `node --test tests/moon-assist.test.js`, `node tests/moon-assist.cjs`, `WEBGL=1 node tests/moon-assist.cjs` |
| Moonslash timing, launches, moving targets, shield spending and the queued Cloudchaser combo | `node --test tests/moon-aim.test.js`, `node tests/moon-aim.cjs`, `WEBGL=1 node tests/moon-aim.cjs` |
| Cloudchaser tap lead, group turns, terrain, tower exposure and manual overrides | `CLOUD_SWEEP=1 node --test tests/cloud-assist.test.js`, `node tests/cloud-assist.cjs`, `WEBGL=1 node tests/cloud-assist.cjs` |
| Cloudchaser charge, queued landing, slow, moving targets and closing slash | `node --test tests/cloud-aim.test.js`, `node tests/cloud-aim.cjs`, `WEBGL=1 node tests/cloud-aim.cjs` |
| Cloudchaser charge start after cooldown, mana recovery or silence, plus aim changes, grouped moves and interrupted Cancel holds around the automatic dash | `node tests/charge-input.cjs` |

### Map and camera

| Check | Command |
| --- | --- |
| Fog intensity, minimap, brush and detection | `node tests/vision-range.cjs` |
| Ground coverage, camera picking and nine painted landmarks at two zoom levels | `node tests/battle-projection.cjs` |
| Two-finger minimap aiming, protected Cancel crossings, release order and projectile contact in Chrome | `node tests/minimap-aim.cjs` |
| Incoming shot warnings, steering into direct hits and splash, fog, Recall, immunity timing, teammate interceptions and bot dodges | `node --test tests/shot-danger.test.js tests/bot-projectiles.test.js`, `node tests/shot-danger.cjs` |
| Divine Judgment against dashing targets, blast timing, damage and stun | `node --test tests/judgment-lead.test.js`, `node tests/heart-dodge.cjs` |
| Millennium Echo bolt priority, Blade Tempest, Valiant Charge, Flash landings, shield timing and visible threats | `node tests/heart-dodge.cjs`, `node --test tests/echo-guide.test.js tests/skill-threats.test.js`, `node tests/resolve-queue.cjs`, `WEBGL=1 node tests/resolve-queue.cjs` |
| Devara’s free casts, the Legacy transition, chained dash landings and tower warnings | `node --test tests/resolve-queue.test.js tests/movement-danger.test.js`, `node tests/resolve-queue.cjs`, `WEBGL=1 node tests/resolve-queue.cjs` |
| Vaulting Shot against Nimbus, queued release range, bolt damage and tower visibility during a drag | `node tests/vault-flight.cjs`, `WEBGL=1 node tests/vault-flight.cjs` |
| Vaulting Shot steering, fan and precise locks, staff lunges, HP captions, contact, airborne lock loss, landings over walls, bolt tiers, target protection and Practice damage totals | `node --test tests/vault-aim.test.js`, `node tests/vault-aim.cjs`, `node tests/vault-steering.cjs`, `node tests/vault-steering.cjs http://127.0.0.1:4180/ staff`, `WEBGL=1 node tests/vault-aim.cjs` |
| Vaulting Shot defense, Flash tracking, Shroud timing and bolts expiring behind Nimbus Cloud | `node --test tests/vault-danger.test.js`, `node tests/vault-danger.cjs`, `WEBGL=1 node tests/vault-danger.cjs` |
| Ordinary melee contact during dashes and vaults, tower focus and reflected HP | `node --test tests/swing-preview.test.js`, `MELEE_SWEEP=1 node tests/arthur-steering.cjs` |
| Soul Impact and Oak Bolt against a staff lunge while steering through a queued cast | `node --test tests/piercing-lead.test.js`, `node tests/piercing-steering.cjs` |
| Wukong’s approach and vault intercepting Burning Sun Arrow and Shark Cannon, including Flash landings | `node --test tests/shot-danger.test.js`, `node tests/flash-landing.cjs` |
| Valiant Charge against Burst Ram, tower focus and reflected damage | `node --test tests/charge-aim.test.js tests/tower-risk.test.js tests/counter-spread.test.js`, `CHARGE_SWEEP=1 node tests/arthur-steering.cjs` |
| Arthur’s queued cast range during silence and stun recovery, portrait and HP tap separation, plus Whirl damage labels on the first drag frame and after Cancel settles | `node --test tests/charge-aim.test.js tests/whirl-aim.test.js tests/leap-preview.test.js`, `node tests/arthur-steering.cjs` |
| Arthur and Dian Wei against Blade Tempest, staff lunges, Charge and Thunderblaze, including interruptions, queued landings and misses | `node --test tests/leap-preview.test.js`, `node tests/leap-tempest.cjs` |
| Arthur and Dian Wei leap targets, landing paths, moving hits and misses, queue timing and Practice damage totals | `node --test tests/leap-preview.test.js tests/camera.test.js`, `node tests/leap-preview.cjs`, `WEBGL=1 node tests/leap-preview.cjs` |
| Divine Judgment after Thunderblaze, crossing units, both blast times, skill camera and projected HP against the Practice damage report | `node --test tests/judgment-lead.test.js tests/camera.test.js`, `node tests/judgment-lead.cjs`, `WEBGL=1 node tests/judgment-lead.cjs` |
| Burning Sun Arrow and Shark Cannon against moving targets, splash, Smart Flash, windup and earlier Air Support shells | `node --test tests/global-lead.test.js`, `node tests/global-lead.cjs`, `COMBO=1 node tests/global-lead.cjs` |
| Long-range forecasts, desktop map casting, distant view, fog, Recall timing, Nimbus Cloud crossings and allied shell interruptions | `node --test tests/shot-forecast.test.js tests/support-aim.test.js tests/bot-marksman.test.js`, `node tests/map-shot.cjs`, `node tests/aim-inset.cjs`, `node tests/global-aim.cjs` |
| Touch aim preview, nine hero health bars, effect expiry, incoming votes, safe areas and dragging to Cancel | `node tests/aim-hud.cjs` |
| Basic attack contacts and sidesteps, Sweep re-entry and one-hit limit, five and six Roar beats, slam locks, animation frames and bot escapes | `node --test tests/river-attacks.test.js tests/river-danger.test.js tests/river-team.test.js tests/monster-motion.test.js`, `node tests/river-attacks.cjs` |
| Fire Falcon windup, edge contact, movement limits, recovery, interruption, replay seeking and visibility of the countdown | `node --test tests/falcon.test.js tests/field-recording.test.js tests/river-danger.test.js`, `node tests/monster-motion.cjs` and `node tests/river-team.cjs` |
| Boss countdowns, Falcon gust, camp labels clear of landing rings, aimed dash and vault warnings, roar beats during Blade Tempest, Thunderblaze, Charge, staff strikes, Nimbus Cloud and Lu Bu’s leap, joystick reversal, offscreen warnings, Flash landing, escape timing and drill results | `node --test tests/river-danger.test.js` and `node tests/river-danger.cjs` |
| Practice river stages, pit selection, attack drills, clock restoration and full jungle refresh | `node tests/river-practice.cjs` |
| Jungle map, camp navigation, practice reset and walking orders | `node tests/camp-guide.cjs` |
| Camp clocks, scouting after an unseen clear, arrival estimates, held commands across defeat and routes from the fountain | `node --test tests/camp-guide.test.js tests/minimap-camps.test.js`, `node tests/camp-return.cjs`, `WEBGL=1 node tests/camp-return.cjs` |
| Long-shot camera follow, impact markers and replay seeking | `node tests/map-flights.cjs` |
| Scouting and signaling while steering, teammate view, and camera shift after a safe area change | `node tests/scouting-capture.cjs` |
| Touch camera shift and wheel position during toolbar changes, confirmation and multitouch | `node tests/camera-controls.cjs` |
| Read and save replays in two tabs while an oversized recording forces a rollback under a 12 MB quota | `node tests/replay-store.cjs` |
| Repeated Escape on the results, a draft that is loading its match and replays on a full disk | `node tests/menu-recovery.cjs` |
| Attack calls, moving siege waves, late interruptions, visible defenders and high ground defense | `node --test tests/siege-teleport.test.js` and `node tests/siege-teleport.cjs` |
| Moving landings, projected minion and tower HP, counterfire before and after release, fog, changing tower risk, minion windups and lethal crossfire on portal targets, Teleport guards, Shadow Vanguard flight and portal closure | `node --test tests/portal-preview.test.js` and `node tests/portal-preview.cjs` |
| Teleport and portal selection, movement and attack holds, moving targets, keyboard navigation, secondary touches and defense calls | `node --test tests/portal-picker.test.js`, `node tests/portal-picker.cjs`, `node tests/portal-confirm.cjs`, `node tests/teleport.cjs` and `node tests/battle-multitouch.cjs` |
| A still cursor after closing a menu, held keys whose character changes, Teleport with a held key and Enter on a focused button | `node tests/desktop-keys.cjs` |
| Camera slider, saved speeds and keyboard adjustment | `node tests/camera-sensitivity.cjs` |
| Mouse, touch, desktop free camera and edge scrolling | `node tests/camera.cjs`, `node tests/free-camera.cjs` |
| First-frame skill follow, two-finger reversals and cancellation in Chrome | `node tests/camera-aim.cjs` |
| Wheel timing across frame rates and map boundaries | `node --test tests/camera.test.js` |

### Rendering and movement

| Check | Command |
| --- | --- |
| Keyboard, mouse and touch in one match | `node tests/desktop.cjs` |
| Movement and animation between simulation ticks | `node tests/frame-motion.cjs` |
| Battlefield resolution under sustained load, consecutive slow Canvas draws, delayed touches, grouped precision swipes, recovery, rotation and HUD stability | `node --test tests/mobile-resolution.test.js tests/pointer-samples.test.js` and `node tests/mobile-resolution.cjs` |
| Visible terrain pixels, triangle counts, zoom and secondary views on all three quality settings | `node tests/terrain-culling.cjs` |
| Hero visibility and shadows on lanes, jumps and cliffs | `node tests/lighting.cjs`, `node tests/battle-shadow.cjs` |
| Compare reused Canvas shadows with fresh depth tests during motion, clipping, fading and camera changes | `node --test tests/battle-shadow.test.js` |
| Delayed Canvas hero attacks, picking the tower before and after its mesh arrives, and attacking it with the Tower button | `node tests/canvas-siege.cjs` (development server) |
| Temporary symbols, blocked downloads, crowded soldier HP bars and tap targets | `node --test tests/actor-marker.test.js`, `VAULT=1 node tests/piercing-farm.cjs`, `node tests/actor-marker.cjs` (development server) |
| Canvas tower loading, delayed rubble, texture fallback, collapse and rewind | `node tests/canvas-tower.cjs` (development server) |
| Canvas wave deployment, delayed strikes and stuns, clip retry and soldier reuse | `node tests/canvas-wave.cjs` (development server) |
| Canvas combat, model retry, portraits and fog | `node tests/canvas-match.cjs` |
| WebGL projectile trail pixels and draw calls | `node tests/effect-passes.cjs` |
| Canvas sprite blending, texture wrapping, particle colors, clipping, scaled crops and shrinking effects | `node tests/canvas-particles.cjs` |
| Compare fixed soldier reflections with a white mask, check color and depth across mirrored poses, hits and padded rows, and count reflection lookups and lit hit-flash pixels | `node --test tests/canvas-raster.test.js`, `node tests/canvas-reflection.cjs` |
| Five seconds of movement on each input layout | `node tests/real-time.cjs` |

## Clock and movement checks

Compare the [movement rules](battle.md#clock-and-movement) at fixed timestamps before measuring real time.

| What to verify | Command |
| --- | --- |
| Gold, objective deadlines, fractional cooldowns and drift through 40 minutes | `node --test tests/match-clock.test.js tests/pace.test.js` |
| Held movement on release, interrupted draws, dashes and high-refresh frames | `node --test tests/landing-step.test.js tests/frame-motion.test.js` |
| Hou Yi and Daji using a keyboard or stick across three layouts | `node tests/release-step.cjs` |
| Input paths, right-click routes and Stop during stalls | `node --test tests/movement-input.test.js` and `node tests/movement-batch.cjs` |
| Starburst resource caps, Hymn during a dash or vault, link warnings, charge recovery, replay seeking and touch controls | `node --test tests/starburst.test.js tests/healing.test.js`, `node tests/starburst.cjs` and `LINK_LEAP=1 node tests/roam-guide.cjs` |
| Rescue forecasts, shield order, hit tracking, replay seeking, mobile effects and touch inspection | `node --test tests/rescue.test.js` and `node tests/rescue.cjs` |
| Stun timing, interruptions, Intimidate penalties, bot decisions and guard effects | `node --test tests/area-control.test.js` and `node tests/area-control.cjs` |
| Purify preview, immunity, replay seeking, Eco and reduced motion | `node --test tests/purify-effects.test.js` and `node tests/purify-effects.cjs` |
| Rally pickup, movement, combat, both particle tiers, replay seeking and touch inspection | `node --test tests/rally.test.js` and `node tests/rally.cjs` |
| Mirror Domain reveal and slow timers, late entry, cleanse, death, replay seeking and reduced motion | `node --test tests/mirror-domain.test.js` and `node tests/mirror-domain.cjs` |
| Roaming item previews, shield values, Starburst pulse forecasts, range breaks, combat and replay seeking | `node --test tests/roam-guide.test.js`, `node tests/roam-guide.cjs` and `node tests/roaming.cjs` |
| Common spell, Recovery, item swaps, Starburst charges, cooldown cues and fixed touch targets | `node tests/utility-effects.cjs` |
| Combat timers, mana warnings, queues, hold deadlines and unchanged controls across six idle draws | `node tests/combat-hud.cjs` |
| Last blocked tick and first available tick for Recall, item cooldowns and Starburst charges | `node --test tests/recovery.test.js tests/active-items.test.js tests/roaming.test.js` |
| Common skill expiry, Teleport protection, Smite Aura countdown and cooldown refunds for Ying and Kaizer | `node --test tests/common.test.js tests/teleport.test.js tests/status-list.test.js tests/ying.test.js tests/kaizer.test.js` |
| Simultaneous tower timers in a crowd and a full-strength Disrupt on the first ready tick | `node tests/disrupt.cjs` |
| Delayed casts, cooldowns, Recovery and the 0:30 income tick | `node tests/cast-batch.cjs` |
| Buying boots while walking, upgrades and purchases during respawn | `node tests/purchase-batch.cjs` |
| Short taps, a 550 ms stall, pause and resume, passive income and Xiao Qiao’s speed | `node tests/pace.cjs` |

For a delayed cast, a 900 ms frame processes eight of 27 steps. A cast 600 ms later catches up the remaining 19 plus 18 more. At 400 movement speed, uninterrupted travel should cover six map units. Xiao Qiao with default Arcana moves at 4.015 units per second, 4.345 with Boots of Speed and 5.266 during Meteor Storm.

Run `node tools/pace.mjs` to compare both teams in a repeatable bot match through 10:00 or crystal defeat. The report includes purchases in wealth. A bot controls the player slot during this diagnostic. Pass the hero ID to repeat a specific opening. For example, `node tools/pace.mjs 166` uses Arthur and the default Arcana pages. It reports when each jungler first gains Azure, Crimson and their ultimate. It measures wealth at the ultimate unlock and at the first three minute marks. Add `--no-arcana` to disable Arcana for both teams and isolate its effect on the same draft.

## Match loading

Run `node tools/benchmark-loading.cjs` with the [browser prerequisites](#browser-checks) and the local server running. Chrome counts the scripts requested from Play until the roster appears. The benchmark starts and leaves five seeded matches and measures the time from confirmation to the score display. After each exit it collects garbage and checks for retained matches using weak references. Heap and backing storage are separate Chrome measurements. Neither includes all browser or GPU memory.

Use `MOBILE=1 node tools/benchmark-loading.cjs` to emulate an 844 × 390 touch screen with 40 Mbps downloads and 4 ms latency. The first HUD time adds the wait for the hero preview to the wait after confirmation. Request and encoded body totals include the lobby. Pass a local URL as the first argument to compare two builds.

Run `node --test tests/motion-data.test.js tests/terrain-data.test.js tests/server.test.js` to compare every sample in the 607 actor clips and three effect clips, verify all terrain bytes and exercise HTTP caching, compression, cancellation and static hosting.

The WebGL client requests `scene.bin` in a [lossless transfer format](rendering.md#geometry-and-terrain). The local server reuses up to 16 MiB of compressed responses and checks file versions before reuse. Restart the server for a cold measurement. For a repeat visit, keep the server running and open a fresh browser profile to separate the server cache from the browser cache.

With the local server running, use `node tests/motion-transfer.cjs` in Chrome on an idle machine. It starts six fresh sessions with the same draft at 844 × 390, 40 Mbps down and 4 ms latency. It measures the time from confirming a hero to the first match clock. The default run measures animation bytes. Use `TERRAIN=1 node tests/motion-transfer.cjs` to compare the original and packed terrain instead. Each run requires identical resource paths and a smaller transfer. Compare the median load times on the same device.

While the player picks a hero in 5v5, Practice or Draft, the browser downloads the match code and the map, then the effects, units and icons that every match uses, then the files of the heroes in the current lineup. Confirm stops the queue and the match requests whatever is left. Browsers with Data Saver enabled wait for Confirm. Canvas matches only download the code early.

`web/assets/match-files-<quality>.json` lists those files. After adding, renaming or removing match assets, start the local server and run `node tools/match-files.cjs` to record them again. It plays the loading phase of ten fixed lineups at each graphics quality in Chrome and takes about two minutes. A file requested in every match is shared. A file requested exactly when one hero is present belongs to that hero. Anything else waits for Confirm. An outdated list only costs loading time, and `tests/warm-match.test.js` fails when a listed file is missing.

### Static build

Run `node tools/build.mjs` to write the GitHub Pages site to `dist/`, or pass another folder. It downloads esbuild with `npx` on first use. Set `ESBUILD` to use an installed binary. The tool replaces the output of an earlier build, keeps a `.git` folder and refuses any other folder that already has files.

The build splits the scripts so the lobby loads on its own, combines the stylesheets and stores the map and animations in the packed formats that `server.js` negotiates. A service worker keeps assets between visits. It checks each file against the hash in `manifest.json` before storing it and drops files that a new deployment replaced. Serve the folder over HTTPS or from localhost to include the worker. Run `node --test tests/pages-build.test.js` to check the packing and the cache.

If a connection drops before a listed asset starts downloading, the worker waits 200 ms and retries once. It skips the retry for canceled requests, browsers reporting offline and HTTP error responses. The usual file verification still applies.

The worker reuses the saved manifest while its revision matches the entry page. During an update, it checks the new stylesheet, entry script and imported startup modules before replacing the saved lobby. If the listing arrives late or a required file is missing or stale, tabs opening together can use the previous lobby immediately, provided its startup files are still cached. A full disk still allows online play and preserves the saved lobby for the next offline visit. The worker can also reopen that lobby when the host returns a 5xx error or the connection drops during the HTML download. Browsers with `AbortSignal.timeout` allow ten seconds for the entry page and a separate ten seconds for the manifest and startup files together.

On the first visit, the worker also verifies and saves the lobby resources that loaded before activation and the icons used by How to play. When online with Data Saver off, the build also prepares the favicon and button sound and prefetches the draft. To test offline startup, run `python3 -m http.server 4280 --bind 127.0.0.1 --directory dist` and then `node tests/pages-offline.cjs` in another terminal. The browser clears its HTTP cache, goes offline and reopens the lobby and guide. Other screens and matches can still require downloads.

After building, run `node tests/pages-update.cjs` to serve two revisions on a temporary local port. Two Chromium tabs open the site during a failed update. The test then interrupts an HTML download, returns a 503, restores the server and checks that the new version can start offline.

Before replacing a previous build, the tool loads the bundled hero selection and match modules in a fresh Node process. This catches startup errors that depend on the order of imports in the bundled scripts. If either module fails to load, the build exits with an error and keeps the previous output.

## Live performance

To measure startup, use a fresh browser profile and record requests up to the appearance of `#play`. `main.js` starts the lobby. Hero selection, history, equipment and settings load on first use. The touch editor and its effects wait until you open **Customize touch layout**, even when starting a match with a saved layout. Measure the first visit to each screen separately. When testing shortcuts or counting elements, wait for the destination, such as `.roster`, after choosing a mode. `tests/lobby-loading.cjs` delays the actual modules and checks that an abandoned load cannot replace another screen.

Run timing checks on an otherwise idle device. Emulated touch viewports measure the host browser. Check an actual phone separately for mobile performance. The live test compares the match clock with wall time and compares distance traveled with movement speed inside and outside the fountain. A frame count is specific to that browser, device and refresh rate.

With the [browser prerequisites](#browser-checks), run `node tools/benchmark-fight.cjs` to measure two seeded fights on both WebGL and Canvas. The script brings ten heroes and a minion wave together, raises their health and lets bots play all ten positions. After 50 warm-up frames it times 240 game callbacks with a fixed 60 Hz clock. Compare the hero IDs, minion count, simulated time and player HP before comparing timings. The report measures JavaScript callback time and WebGL draw calls. It also separates frames that advance the simulation from those between steps so alternating heavy and light frames are visible even when the mean stays flat. GPU completion and display refresh are outside that measurement.

Use `MOBILE=1 node tools/benchmark-fight.cjs` for an 844 × 390 touch viewport with a 3× device pixel ratio. Chrome applies a 4× CPU slowdown once the match HUD appears. Use `MOBILE=1 CPU_RATE=1 node tools/benchmark-fight.cjs` to run the same viewport at normal CPU speed. The game still receives fixed 60 Hz timestamps. The report counts actual browser frame intervals over 25 ms separately and records WebGL drawing buffer pixels at the end. These results describe the host browser under load. Measuring phone GPU performance, heat and battery use requires a physical device.

Run `node tests/grouped-touch.cjs` to compare separate touch moves with the same path delivered in a single browser event. The test injects movement histories into Chrome touch events in both orientations and checks each tick for turns, attack switches and canceled touches. It also checks both floating joystick modes, Adaptive Cast and swipes that cross the one-second skill inspection deadline. Delivering a drag after the description appears must preserve an earlier aim while ignoring jitter, late drags and samples from before the press. While steering, a swipe off the score or gear and back must cancel the tap. A slide in the live preview must use the last switching threshold crossed in the batch. In `node tests/upgrade-input.cjs` and `node tests/quick-input.cjs`, a second or third finger swipes off a control and back in one browser event. The hero must keep steering without spending a skill point or gold.

Run `node tests/direct-signals.cjs` to check a drag from a signal button to the targeting map and back. Chrome delivers that path in one move while a second finger steers. Releasing must leave the last signal unchanged. The same gesture on **+** must keep the expanded map closed. In `node tests/effect-pages.cjs`, two short visits to the page number must leave the page unchanged. A single continuous hold must turn one page without changing joystick direction or skill aim. Both tests use recorded positions and timestamps for the grouped moves.

Run `node tests/steering-load.cjs` for a live joystick check during a fight with ten heroes and twenty minions. Chrome alternates the stick direction 40 times, then releases it. Each direction must reach the visible control and a simulation tick before the next reversal. A three-finger check then holds Attack through 12 simultaneous changes of steering and skill aim. Releasing Attack and the skill in sequence must leave steering active until the last finger lifts. A second check starts a skill first, swipes the precision Attack button and releases the joystick. The skill wheel keeps its direction until release, then Attack continues alone. The test repeats on WebGL and Canvas at normal speed and under 4× CPU slowdown. It reports the 95th percentile time from the touch handler to the next animation callback. Display and GPU latency are outside this measurement.

Use `PACED=1 node tests/steering-load.cjs` to measure the start of a Canvas slowdown. The test applies 4× CPU throttling with the joystick already held, then requests 20 reversals at 125 ms intervals and checks their delivery and release. For a milder slowdown on the same host, try `PACED=1 CPU_RATE=3.5 node tests/steering-load.cjs`. The first eight reversals cover one second. The log gives the time of each Canvas detail change relative to the first turn. Negative values indicate the scale had already changed during warm-up. The test times the wait from each browser event until the joystick updates, the simulation uses the direction, the next animation callback runs and the game finishes drawing the frame that processed the turn. It reports the mean for each of these four intervals over the first eight reversals. It also reports the mean and 95th percentile from the event to the completed game frame across all 20 turns, with the final lift timed separately. An animation callback can run before the next simulation tick. Each reversal and the final release must reach a tick and a completed game frame. Compare several runs on the same host. These measurements exclude physical display latency.

Run `node tests/canvas-cadence.cjs` to check Canvas pose timing with a 60 Hz display and a 30 Hz match clock. It counts pose builds across the main view, shadow pass and aiming inset at full and reduced resolution. It compares peak remote pose counts on simulation frames and the frames between them, checks that contacts and arrow releases draw immediately, and verifies the same pose rates at 30 Hz after the transition settles. At both 15 and 20 remote poses per second, the test checks the gaps between updates. A hit or arrow release in the first half of a tick must serve the scheduled update in the second half. A dropped frame must still allow the next update to catch up. A second scenario switches from 60 Hz to 30 Hz with a 50 ms gap and a simultaneous melee hit, hit flash and arrow change. The test checks that at most 11 of 16 remote actors repaint on any one draw, all 16 refresh across each pair of draws and the player refreshes on every tick. Run `node tests/canvas-weapons.cjs` to compare pixels and shadow depths before and after moving a hidden arrow or fan, then check that the weapon returns immediately.

The crowded-frame case in `tests/canvas-cadence.cjs` advances two simulation ticks between draws. At each detail level, eight of 16 remote poses refresh per busy draw. A simultaneous melee contact, hit flash and arrow change raise that count to 11 for one draw. It must return to eight on the next draw, and every remote actor must refresh at least once per pair. The test also checks recovery after an idle interval and a long gap.

Run `node tests/live-pace.cjs` for an eight-second walk up Mid after leaving the fountain boost. With default Arcana, Luban No.7 should travel 32.56 units at 407 movement speed. The test allows two ticks of error in elapsed time and distance. It keeps bots and replay recording active. Chromium uses a held touch on the stick. With `WEBKIT=1` the script simulates touch with a mouse drag. Comparing to the Android client requires matching builds, routes and timestamps.

For a controlled HUD comparison, run `BATTLE_INFO=off node tests/real-time.cjs` and then `BATTLE_INFO=on node tests/real-time.cjs` on the same idle device. Both runs keep a visible enemy beside the player and update its HP every tick. Compare `frames / wall` and the difference between `sim` and `wall`. The normal command keeps all nine bots free to move.

To stress the [skill-ready effect](assets.md#skill-buttons-and-hold-timing), run `SKILL_CUES=1 BATTLE_INFO=on node tests/real-time.cjs`. The test puts all three skills on a short cooldown together every 1.5 seconds. `overlapFrames` counts sampled frames with three visible effects. Compare movement distance, elapsed time and frame count with the same command without `SKILL_CUES`.

## Rendering diagnostics

The renderer collects the fountain, living allies and active scouts once per frame. Fog and battlefield markers use those same circles. Targeting and input check the live observers because units can move or die between draws. Run `node --test tests/vision.test.js` to compare both paths at sight boundaries, in brush and after a scout expires.

The [ground projection check](rendering.md#geometry-and-terrain) paints a blue surface with red markers at nine points under the cursor. It samples screenshots across the viewport and checks every marker. A correct computed CSS matrix alone can miss a straight band in the fog or a skewed range circle.

A WebGL match updates complete skeletons for visible actors on every draw. Hidden groups stay in the scene for reuse. To inspect performance, record the same hero, camera path and graphics settings in the browser profiler. Compare scripting time, layout count and frame duration. Check an actual fight as well as the walk from spawn.

When changing the HUD, verify that held skills, changing cooldowns and death timers still update. Stable labels should keep their existing text nodes. When changing loading or teardown, test leaving before terrain arrives and while actor files are pending. Only the active match should own a ground layer and graphics context listeners.
