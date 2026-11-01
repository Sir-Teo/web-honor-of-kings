# Honor of Kings browser reconstruction

This repository is now focused on reconstructing Honor of Kings / 王者荣耀. The target is the official international Android build **12.1.1.6 / revision 5193994**. The requested scope is core gameplay: movement/aiming, combat/abilities, minions/objectives/towers, progression and the battle HUD. Login, lobby, onboarding, social/account systems and detailed result-screen replication are outside scope. Core gameplay fidelity remains unfulfilled; tests and a playable approximation do not prove it.

## Run

```sh
npm install
npm run dev
```

Use a landscape viewport. Choose Arthur, Angela, or Hou Yi and confirm to enter the current practice simulation. WASD moves; mouse aims; click/Space attacks; Q/E/R cast; B opens equipment; F recalls; G activates Recovery; H activates Flash; Tab opens the scoreboard. Touch uses a joystick and drag-to-aim skills.

Touch aiming has one skill-pointer owner alongside joystick/attack input. Pause, capture loss, rotation or app focus loss cancels held aiming; resuming requires a fresh press. [Gesture checks](docs/mobile-input.md) cover cancellation and a real Game mana-spending regression.

The joystick snapshots fixed-shell geometry on press, avoiding layout-geometry reads during movement. Resize cancels the gesture and the next press remeasures it. `npm run test:game -- joystick-control` checks exact source mapping, pointer ownership and cleanup without loading graphics.

For quick development, use the smallest relevant check:

```sh
npm run check                      # Three-hero smoke tests + TypeScript
npm run test:smoke                  # All three heroes, deterministic replay, under a second locally
npm run test:game -- angela         # Browser gameplay tests matching a name
npm run sim -- --hero angela --seconds 120 --seed 42
npm run sim -- --replay /path/to/replay.json # Reproduce a saved lab scenario; fail on changed result
npm run perf -- --hero angela       # Simulation and scene/diagnostic CPU timings
```

With the dev server running, open [the simulation lab](http://127.0.0.1:5173/tools/interaction/simulation-lab.html). It runs the full simulation without loading 3D assets, supports forward/backward frame inspection, exact frame targets and cancellable time runs/replays. Seeking backward retains recorded future commands; a new command starts a branch. The lab also fits a phone viewport. For a phone on the same trusted Wi-Fi network, run `npm run dev:mobile` and open the printed **Network** URL. Use landscape orientation for the game; append `/tools/interaction/simulation-lab.html` to that origin for fast simulation. Asset integrity checks work over ordinary Wi-Fi HTTP as well as HTTPS/localhost.

**Save replay** exports settings, ordered commands and the expected diagnostic state. **Load replay** restores it in the lab; the same JSON runs through the CLI and returns a failing exit status if the result changes. Mismatches identify the first differing field with expected and actual values. [Replay format and checks](docs/simulation-replays.md) cover all seven scenarios, including commands at the final frame.

Normal play uses a scene-only projection and a 10Hz HUD. Add `?diagnostics` to the game URL to enable the full native inspection report and DOM receipts. Historical source seals authenticate the archived revision in `test-fixtures/runtime-history/`; current gameplay has behavioral regression tests. The complete `npm test` and production build remain release checks. See [the performance audit](docs/runtime-performance.md) for measurements and remaining work.

Match simulation, equipment and Three.js load after hero confirmation. Production hero-selection JavaScript is15.4KB compressed locally, down from412.4KB; hero artwork/fonts are separate. A preparing screen supports returning to heroes while code loads, and late completion cannot launch an abandoned match.

Dev, build and full-test commands automatically prepare lossless compressed map/structure meshes. Unchanged preparation takes about 70 ms locally; generated transport files are ignored by Git. The original recovered assets remain unchanged. Use `npm run assets:mesh` to prepare them explicitly or `node scripts/pack-native-meshes.mjs --check` to verify the cache.

Scene diffuse images preload through a six-worker queue, sharing source images while retaining each material's UV settings and source ordering. `npm run test:game -- scene` checks loading, concurrency, failures and cancellation in about0.2 seconds locally.

Gameplay and monster HUD rendering import compact generated data projections. Full equipment/source HUD records remain available for inspection and evidence tests. Dev, build and full-test preparation reuse unchanged projections; `npm run assets:runtime` regenerates them explicitly, and `node scripts/prepare-runtime-profiles.mjs --check` detects stale output.

Hero/lane animators share immutable converted sample buffers and index each actor's exact binding paths once. Tracks, mixers and playback state stay per actor; standalone inspector compilation retains independent mutable arrays. `npm run test:game -- animation-sharing` checks buffer sharing, source values and independent playback/disposal.

Gameplay Angela/Hou Yi use authenticated source curves with clock-only clips, skipping duplicate sampled animation downloads and interpolation. Exact manifest identity/duration checks and loading retries remain active. Inspectors keep complete sampled data; Arthur and lane actors retain sampled playback. `npm run test:game -- animation-source-clocks` checks pose/clock parity and loading recovery.

The loading screen includes **Back to heroes** for touch cancellation. Leaving aborts scene/config/mesh loading and stops queued map work; pause menus also remain usable above the loading curtain. [Cancellation checks](docs/runtime-performance.md#cancelled-match-loading) cover resource cleanup, restart and a fresh successful match.

Interrupted loads stay at time zero with **Try again** and **Back to heroes**. Failed animation/index promises can recover on the next attempt; failed game-code loading offers **Reload game**. [Loading recovery](docs/match-loading-recovery.md) records the behavior and checks.

## GitHub Pages

Play the published build at [teozeng.dev/web-honor-of-kings](https://teozeng.dev/web-honor-of-kings/).

Pages currently publishes the locally verified static build from `codex/gh-pages`. On October 29, 2026, GitHub blocked the custom `main` workflow before execution because of an account billing/spending-limit issue. All 2,368 tests and the Pages build passed locally; the separate [Pages build and deployment succeeded](https://github.com/Sir-Teo/web-honor-of-kings/actions/runs/40988333506). The live `deployment.json` identifies the gameplay source commit.

The custom workflow verifies the full regression suite before building and deploying pushes to `main`. To use it for subsequent automatic releases, resolve the account billing issue and switch the repository's Pages source to **GitHub Actions**. Until then, publishing a new verified build requires updating `codex/gh-pages`. Run the same checks locally:

```sh
npm ci
npm test
npm run build:pages
node scripts/verify-pages-build.mjs
```

The deployable site is `dist-pages/`, using `/web-honor-of-kings/` as its base. Override `SITE_BASE_PATH` for a different repository path. Runtime asset requests, manifest references and Three.js resources share this base; original reference files and shader bytes remain unchanged. Preview it with `npm run preview -- --mode pages --outDir dist-pages --port 4174`.

Tests use compressed, hash-verified original inputs in `test-fixtures/native-reference/`. The read-only preload preserves historical recorded paths without requiring the original capture directory. Those test archives are excluded from the published site.

## Current implementation

Angela S2 now applies its rank-scaled30–60% additive movement contribution with a nominal1500ms Action lifetime, saved-value restoration and queued same-ID replacement. The simulation lab includes a controlled real-cast scenario with rank selection, pool removal and command replay. [Slow integration](docs/native-angela-s2-slow-gameplay.md) records the source fixtures, Game baseline assumptions and remaining native timing/controller/property/visual limits.

Its [initial control lifecycle](docs/native-angela-s2-initial-control.md#game-lifecycle-follow-up) now uses an independent1000ms Action clock, immediate full-frame entry and queued same-ID replacement. The S2 lab displays control expiry separately from the pool slow and replays both states.

[Hou Yi Afterglow](docs/native-hou-yi-s2-slow-gameplay.md) now has independent inner/outer2000ms Action slows, full-frame entry, saved-value cleanup and separate11002 marker requests. It shares the tested percent-slow lifecycle with Angela. Open the lab with `?scenario=hou-yi-s2` to cast at a stationary target, select rank, remove the area and compare replays.

[Fountain recovery](docs/native-fountain-gameplay.md) uses fixed camp regions, a shared250ms query timer per camp and integer5%-of-maximum HP/Magic packets. Open the lab with `?scenario=fountain` to select a hero, step, leave/re-enter, empty resources and replay without loading graphics. `npm run test:game -- fountain` exercises the same Game path.

[Arthur Whirling Strike](docs/native-arthur-spin-gameplay.md) now separates root, spawned child, ring and delayed hurt Actions. Its looping950ms Spell2 request ends independently of the five-second ring. Open the lab with `?scenario=arthur-s2` to cast, step all clocks, move the caster and replay at any S2 rank.

The same lab can select a **Native lane minion** to inspect Whirling Strike's [conditional500ms target reaction](docs/native-arthur-spin-hit-reaction.md), source HP/armor, Hit request and Action-clock cleanup. Heroes and the supported advanced jungle monsters do not receive that restriction.

[Arthur basic-hit restrictions](docs/native-arthur-basic-hit-reaction.md) now use Action time rather than Actor time, with owned Hit cleanup and charged-parent stop handling. Open the lab with `?scenario=arthur-basic`, select a target and queue **Attack once** through real player input. The clocks, movement restriction and delayed damage can be stepped, exported and replayed without graphics.

Ordinary166000 now retains its [source rule3/max1 target context](docs/native-arthur-basic-readmission.md) after delivery. Repeated pending hits replace across casters; an old restriction leaves at replacement before the new delayed hit enters. Use **Ally attack** in the same lab to align two roots and inspect the pending-packet/context/replacement counts.

The basic-hit lab also provides **Cast Valiant Charge** through the public skill path. Step once, queue **Attack once**, then step through the16603 root, dash, separate primary packets, target reaction and mark follow-up. Self/charged diagnostics and ordered commands survive browser/CLI replay. `npm run test:game -- arthur-charge-lab` checks this input path without private combat startup calls.

Angela S1/S2 now request the shared deferred142101 auxiliary children. S2 uses independent query tracks and source mode0 candidate selection with an explicit browser range policy; R’s ordinary lane-unit auxiliary filtering is corrected. [Cross-skill integration](docs/native-angela-auxiliary-gameplay.md) records2,747 passing tests, both builds, actual cast checks and a controlled65-target query. Native RNG/vector construction, full dispatch/receiver scheduling and presentation remain qualified.

Angela’s passive movement now uses its own142901 layers, capped replacement, full-frame immediate birth and strict-past3000ms Action expiry. Its saved percentage contribution combines with equipment and source slows before speed calculation. [Movement integration](docs/native-angela-movement-gameplay.md) records2,732 passing tests, both builds and rendered checks, including actual S1 production and walking. Native context/scheduling, full Property15 and effect/audio parity remain qualified.

Angela R now uses separate integer root-time beam query tracks and raw actor-ID histories. Its auxiliary142101 children enter on a later Action pass, add independent14201 marks without damage, and retain a separate Actor expiry clock. [Beam integration](docs/native-angela-beam-gameplay.md) records the selected phase/owner-loss policies and remaining native scheduling, movement and presentation gaps.

Recovery now uses configured PVP16 skill90003: its first positive root tick starts a60-second cooldown and queues a separate five-second periodic effect. The selected66ms Game schedule delivers five106HP/32mana requests; Arthur's NoEnergy class receives HP only. Source damage clearing interrupts it before shield/HP processing for hero/structure hits while lane-minion and jungle hits preserve it. [Recovery validation](docs/native-browser-recovery-validation.json) records2,413 passing tests, both builds, rendered packet/interruption checks and the normal HUD countdown. Active native slot observation, full receiver/controller hooks and effect/audio parity remain unfinished.

Recall now uses Map20011's source7000ms Action channel and a matching HUD bar. The conditional speed-up is inactive for that configured map; normal66ms steps return at7.062s. Pause freezes the channel, and accepted shielded hits still cancel it. [Recall validation](docs/native-browser-recall-validation.json) records2,434 passing tests, both builds, rendered timing/interruption receipts and the normal HUD. Native destination selection, trailing slot lifecycle, complete command/abort handling and effect/audio parity remain unfinished.

[Flash gameplay](docs/native-flash-gameplay.md) now uses the source120000ms neutral cooldown, first-positive Action teleport,4000-unit initial request, retained wall search and completion-dependent Leave with separate ground-floor cleanup. The normal Game composes nine whole native initializer/teleport fixtures and32 whole Leave fixtures; restored reference bytes bind recovery radii10000/30000. The selected frozen world, ordinary physical profile and remaining native presentation/direction-coupling limits are explicit. Earlier [source](docs/native-flash-investigation.md) and [world/runtime](docs/native-flash-world-and-runtime.md) checkpoints remain historical.

[Equipment cooldown reduction](docs/native-skill-cdr.md) now uses Map20011's authored policy0 cap and native integer owner arithmetic across all nine hero skills, including source truncation before browser seconds. Purchase and sale refresh ordinary raw property19 contributions. [Flash/spell source checks](docs/native-flash-spell-interactions.md) establish that Angela S3's unchanged template disables the temporary recorded-direction consumer; no automatic beam redirection or expanded channel permission is inferred.

The [shared cooldown engine](docs/native-hero-cooldown-engine.md) is staged separately for the next Game integration. Original owner-rate countdowns, cache-only refreshes, synchronous property listeners and six first-positive-Action producers are verified independently. Angela R's replacement, recast and stop-only cooldown paths are being joined before changing its lifecycle; the current Game checkpoint does not claim those paths are complete.

Ordinary mana recovery now follows the recovered Magic resource countdown and whole-number packets for Angela and Hou Yi; Arthur's NoEnergy class is excluded. Source row amounts and soul-level growth replace the continuous outside-base formula. Pause preserves the clock, death gates packets, and skill costs share the same pool without restarting recovery. [Mana validation](docs/native-browser-mana-regeneration-validation.json) records2,380 passing tests, both builds and rendered browser checks. Fountain/Recovery, equipment/buff modifiers and complete energy-controller/setter behavior remain unfinished.

All20 ordinary camp members now use14 source attack roots in Game, replacing instant hits and the estimated1300ms repeat timer. Box queries, direct golem attacks, moving projectiles and damage children have separate clocks. Source skill cycles, control windows, Bluebird’s5% slow layers and11002 cleanup are connected; released children keep their original actor life/credit through source death. [Timed attack validation](docs/native-browser-jungle-attacks-validation.json) records2,363 passing tests, the build,17 prepared browser observations and ordinary Game camp retaliation. Native rates/cadence beyond the observed Jaguar pair, complete AI/interrupts, nonhero candidates, Lizard’s extra query and final HP/rendering parity remain unfinished.

Passive battle gold now uses the recovered global integer pulse clock. Heroes retain300 gold before startup, then receive3 per pulse beginning at30seconds; dead heroes remain eligible and pause adds nothing. [Gold validation](docs/native-browser-passive-gold-validation.json) checks actual logical/Actor delivery, two heroes, a non-hero control and unchanged XP. Default dynamic rule1 and absent income modifiers are explicit browser inputs; the installed native manager and automatic XP delivery remain unfinished.

Hero XP progression now uses the recovered current curve and level-15 cap. An award of180 XP reaches level2 with20 remaining; source thresholds total904 XP to level4. Multi-level gains retain per-level HP/mana rescaling, and capped XP fills to2202 without another skill point. [Progression validation](docs/native-browser-hero-xp-validation.json) records2,289 passing tests, the production build, five browser scenarios and the unchanged592-damage prepared combat result. Upstream XP modifiers, full native level observers and other mode configurations remain unfinished. Earlier checkpoints below retain their historical scope.

Configured lane and ordinary jungle kills now use47 exact source reward identities, timed gold/XP getter growth, separate nearby and last-hit shares, and native integer rounding. A credited hero keeps its share outside the nearby radius; dead/enemy recipients and the exact radius boundary are excluded by the selected browser policy. [Reward validation](docs/native-browser-creep-income-validation.json) records2,262 passing tests, the production build and six browser scenarios. The native reference also confirms four installed matching rule4 rows. Equipment/hunter effects, redirected credit, outer modifiers, passive income and full level-progression fidelity remain unfinished. Earlier checkpoints below retain their historical scope.

The normal match now replaces its six invented monsters with20 configured monsters across16 ordinary camps from the selected native scene. Authored startup/display values and camp intervals drive a staged browser lifecycle; linked camps rearm after every member dies. Source models, collision inputs, growth stats, basic range, raw movement speed and health bars are connected. [Camp gameplay validation](docs/native-browser-jungle-camps-validation.json) records2,228 passing tests, the production build, normal-match rendering, actual Whirling Strike damage/retaliation and fresh-actor respawn. Native born controllers, complete AI/cadence/leash, reward rules and staged boss/auxiliary transitions remain unfinished. Earlier checkpoints below retain their historical scope.

Configured jungle monsters now use the recovered small, big and mode-dependent boss health-bar frames, with source mesh geometry and actor height. [Monster HUD validation](docs/native-browser-monster-overhead-validation.json) records 2,205 passing tests, a successful production build and browser combat checks for all three families. HP fill still uses a single current/max ratio; native multibar rules, full visibility, normal camp spawning, combat AI and respawn remain unfinished.

The prepared LizardStop scene now preserves native camp XYZ, including its1m elevation, through combat geometry and rendering. A repeated terrain-visible burst still deals592 damage with complete effect cleanup. [Height/startup validation](docs/native-browser-jungle-height-validation.json) records the production build,2,142 passing regression tests and three additional AI-branch checks. A separately guarded Map startup helper preserves source request order; normal camp activation, AI, death/respawn and initial actor ordering still need integration.

The current native map selects a different jungle design from the initial asset inventory. Its additional configured actors now work through the browser's stat, collision-input, category and model consumers. A live prepared LizardStop test verifies592 burst damage and independent effect cleanup; BlueBird, HuluMonkey and River Sprite also load. [Alternate jungle validation](docs/native-browser-alternate-jungle-validation.json) records2,128 passing tests, the production build and browser checks without warnings or errors. Normal camp activation, born-action installation, AI, rewards, leash, respawn and objective transitions remain unfinished. Earlier checkpoints below retain their historical scope.

Identified jungle actors now use exact configured geometry, projectile target height, stat growth and monster-grade filters. A prepared combat scene loads the recovered18models/45renderer pieces/181clips with source battle scale, and checks burst damage plus independent slow cleanup. [Jungle validation](docs/native-browser-jungle-combat-validation.json) records 2,034 passing tests, the build and actual browser/GPU checks, including repaired Tempest effect materials. Normal camp spawning/availability, AI, rewards, respawn, installed collision shapes and complete shader/animation/camera fidelity remain unfinished.

Hou Yi’s ultimate now uses the recovered independent action clocks, three-dimensional flight and burst collision, rank/extra-AD physical damage, distance-bin control and saved slow cleanup. The selected frozen native diagonal motion endpoints reproduce exactly. [Hou Yi validation](docs/native-browser-hou-yi-ultimate-validation.json) records 1,968 passing tests, the build and a visible prepared battlefield scenario with three burst hits, one direct control, three separate slows and complete actor cleanup. Known heroes/lane minions are an explicit candidate subset; jungle collision, full controller/vision/camera/effect consumers and full gameplay fidelity remain unfinished.

Hero and minion models now follow their resolved physical elevation during knockups; previously only physics and health bars moved vertically. The actual renderer is verified at the495raw first lift and at landing, including a fully configured red lane minion. [Elevation verification](docs/native-browser-actor-elevation-validation.json) also observes the composed post-combat/regeneration HP totals8022/9616 for the prepared hero targets. Native interpolation, full animation/effect parity and paired native capture remain open.

Ordinary health regeneration now uses the recovered5000ms Actor-time pulse and each hero’s source base/level growth, replacing the guessed continuous3.5HP/second outside base. Death resets its partial clock; pause retains it; the admitted integer setter caps HP. [Regeneration validation](docs/native-browser-hero-regeneration-validation.json) records 1,888 passing tests, the production build and a normal browser match. Flat modifiers, fountain/mana healing and the complete HP pipeline remain unfinished. Earlier checkpoints below retain their historical builds and observations.

Arthur’s ultimate now uses the recovered action clock, physical travel, one-shot direct impact, independent field, deferred damage and qualified knockup/landing lifecycle in Game. The selected captured rate is1, cast range uses native XZ and target radius, and shared hurt/knockup registration preserves cross-family order and overlapping Forbid counters. Normal cooldown starts on the first positive root7 tick; stop-only track18 cannot reset an ordinary cast. [Ultimate validation](docs/native-browser-arthur-ultimate-validation.json) records 1,872 passing tests, the production build and a visible prepared test scene with one impact, fifteen field hits across two heroes and one minion, and three completed landings. Target selection, complete interruption/HP rules, additional physical providers and full core gameplay fidelity remain unfinished. This supersedes earlier ultimate-proxy statements below.

The default match now runs the selected native66ms logical scheduler independently of rAF rendering. It preserves Action-before-Actor order, deferred actor delivery and pause/resume rebasing, and no longer truncates every logical frame to40ms. Producer-aware animation sampling keeps walking in Run across split phases. [Frame-clock validation](docs/native-browser-frame-clock-validation.json) records 1,764 passing tests, the production build and live405-frame combat/pause checkpoint. Native display-world interpolation, complete command/controller phases, ultimate Game integration and full core gameplay fidelity remain unfinished.

Arthur’s charged dash now initializes from the recovered Enter path, locks its destination and direction under the source protection rules, and switches to the remaining-travel clock. Ordered terrain search, five-map admission, ground outputs and the collision-enabled walking resolver are connected. Arthur’s passive now emits discrete source healing requests, using extra HP after level growth and net movement-speed change before movement restrictions. [Protected motion/passive validation](docs/native-browser-arthur-protected-motion-validation.json) records 1,712 passing tests, the production build and live combat observations. This historical checkpoint predates the frame-clock integration above; its physical-provider, healing/damage and ultimate limitations remain.

All nine current skills use the recovered configured cooldown rank stage before the existing haste adapter. Arthur’s ultimate has isolated source action/field/hurt managers and a radius3500 Sector3D predicate, including the native rear gap. [Combat-source validation](docs/native-core-cooldown-sector-validation.json) records the earlier 1,609-test checkpoint and its integration boundaries. The entries below are historical checkpoints, superseded on the specific changes above.

Arthur’s charged attack now moves over time using the recovered target offset, speed and action clock on the selected frozen navigation map. Direct hits wait for the movement result, then retain their one-time target/distance checks. [Movement validation](docs/native-browser-arthur-move12-validation.json) records 1,573 passing tests and the production build. Unknown projection branches are counted and held; controller interruption, live geometry and complete damage parity remain unfinished. Earlier checkpoints below describe their historical state.

Arthur’s charged attack now runs the recovered 300–600ms box query against configured bystanders and preserves each route’s physical/mark request order. The source context rules decide repeated hits. Its silence now uses a separate nominal 1,250ms action that blocks core skills while allowing basic attacks and movement. [Query/silence validation](docs/native-browser-arthur-query-silence-validation.json) records 1,515 passing tests/build and live query/control activity. Physical dash movement, current geometry/selection, resistance, delayed-stop behavior and complete controller/HP fidelity remain incomplete.

Arthur’s charged attack now uses a prepared attack-speed root clock and requests the recovered nonlegacy `Spell1` animation on positive entry. That same root drives indicator/speed-buff removal and the adjoining walking restrictions; the buffs keep independent expiry clocks. [Charged-root validation](docs/native-browser-arthur-charged-root-validation.json) records 1,466 passing tests/build and live player `Spell1`/root/self/aura observations. Physical dash movement, charged query, silence, controller arbitration and paired native fidelity remain incomplete.

Arthur’s configured charged hit now dispatches separate bonus166101 and base166100 physical actions, with independent integer armor rounding and source rule2 context admission. The source skill1 rank controls the bonus; the base uses prepared extra AD. [Charged-primary validation](docs/native-browser-arthur-charged-primary-validation.json) records 1,433 passing tests/build and live aggregate requests. Contact movement, silence, the later charged query route and native scheduling remain incomplete. Unknown target families retain a counted legacy fallback.

Arthur’s charged hit now creates source-grouped marks for known hero targets. Later ordinary/Whirling Strike hits dispatch separate delayed P5 and magical hurt actions; the mark aura supplies a saved additive movement-speed contribution to nearby friendly heroes. [Mark/aura validation](docs/native-browser-arthur-marks-validation.json) records 1,406 passing tests/build and live aggregate activity. Charged movement, physical damage and silence still use provisional behavior; current collision, native scheduling and the complete damage pipeline remain incomplete. This supersedes the earlier absent-mark policy.

Ordinary Angela and Hou Yi attacks now use source strict-after-200 action-ms release with prepared attack-speed root clocks, source-affine projectile birth, integer spatial travel, configured target offsets/heights and victim-specific hit requests. Configured raw center search, prepared attack speed, calculated integer basic cooldowns and Arthur S1 cooldown subtraction are connected. Full strengthened/S1 behavior, attack-start acceptance/cadence and complete damage/controller rules remain open. [Ranged combat validation](docs/native-browser-basic-flight-validation.json) records the 879-test/build checkpoint and its explicit browser policies. Native Solo Practice is available for isolated comparisons with AI and waves disabled.

Player movement now blocks and slides along the recovered navigation mesh. It also uses the source segment-entry query and ordered repair ring when the initial point query misses. [Recovery validation](docs/native-browser-player-recovery-validation.json) records 1,293 passing tests/build, 25 exact native segment-entry cases and a live 1,079-step run with zero unsupported steps. The fixed mesh, final rare repair, controller inputs, skill projection and bot pathfinding remain explicitly incomplete. The [earlier navigation checkpoint](docs/native-browser-player-navigation-validation.json) remains historical.

Tower and crystal attacks now use recovered root release, integer homing, current-count movement branches, accepted-count damage ramp and deferred primary hurt timing. Source PVP16 scene rows select the always-warm counter branch; target-loss and regular range resets remain distinct. [Structure flight validation](docs/native-browser-structure-flight-validation.json) records 1,285 passing tests/build and live structure activity. Additional-target queries, native protection rules, exact controller phases and projectile visuals remain incomplete.

Ranged destinations now include all 20 placed towers/crystals with exact source collision sizes and hit heights. Fresh ordinary children wait at time0, and source SELF requests precede target hurt. [Target/entry validation](docs/native-browser-structure-target-entry-validation.json) records 1,092 passing tests and the build, with current-input and receiver limitations.

Hou Yi’s unbuffed strengthened attack now uses the nested source fanout, delayed accelerated children and separate normal physical/magical requests for configured hero, lane and structure targets. [Strengthened-flight validation](docs/native-browser-hou-yi-strengthened-validation.json) records 1,069 passing tests and the build, the strict ranged release correction, explicit policies and remaining S1/unknown-target/packet/visual gaps.

Hou Yi’s first skill now uses the recovered four-second slot replacement, current cooldown transfer, actual16903 Spell1 timing and selected normal/strengthened main-arrow flights. Integer damage, delayed side movement and release-time passive selection are connected for configured targets. [S1 validation](docs/native-browser-hou-yi-s1-validation.json) records 1,171 passing tests/build and browser slot activation/restoration. Extra-target arrows, complete packet/acceptance rules and projectile visuals remain incomplete.

Hou Yi’s S1 extra arrows now use the recovered 200–400ms Sector200 query, per-root target budget/history, cyclic pair selection, source name order and immediate strengthened wrappers. The integer Bezier flights follow moving configured victims with the original duration and separate physical/magical requests. [Extra-arrow validation](docs/native-browser-hou-yi-extra-validation.json) records the build/tests and exact source/input limits. Native enumeration/RNG/visibility, query parent-follow, accepted-hit callbacks and projectile visuals remain incomplete.

Hou Yi now uses separate recovered attack-speed/strengthened buff contexts and source main/side/extra SELF producer rules. Exact endpoint, replacement/deferred-stop and per-layer contributions are connected under explicit browser phases. [Passive validation](docs/native-browser-hou-yi-passive-validation.json) records1037 passing tests/build and stable built-preview combat; strengthened/volley projectile and full controller parity remain incomplete.

Arthur’s ordinary A1/A2 attacks now wait for the recovered 200–500ms hit window, use the source box against configured hero/lane/structure spheres, and create a separate deferred physical hurt action. Moving out before the query can make an attack miss. The movement restriction and ordinary-minion hit reaction use separate source clocks. [Melee validation](docs/native-browser-arthur-basic-validation.json) records 1,367 passing tests/build and live combat. Candidate enumeration, current shapes, marks, complete damage and interruption remain incomplete.

Arthur’s charged basic slot now follows recovered replacement/expiry/overwrite semantics, including equality at3000ms and the65ms A4 recovery unit. [Charge selection validation](docs/native-browser-arthur-charge-selection-validation.json) records996 passing tests/build; dash position, charged hit/mark and movement-buff behavior remain incomplete.

Arthur’s S1 speed effect now adds its saved 3,000-basis-point contribution to the shared movement channel, with separate indicator and movement clocks. The charged attack removes the indicator after its zero tick and the movement contribution strictly after 250ms; exact 3,000ms effect time remains active. [Self-effect validation](docs/native-browser-arthur-self-validation.json) records 1,327 passing tests/build, mixed equipment/slow behavior and live activation/cleanup. Charged dash, damage, silence and mark behavior remain incomplete.

Arthur’s Whirling Strike now uses its recovered physical amount, a3.5-world-unit3D sphere, a100ms query clock and strict per-target900ms repeat gate. Its own5000ms effect clock handles the final clamped update; the range ring follows the caster. Native mark16610/P5 synergy and full controller behavior remain open. [Combat validation](docs/native-arthur-spin-runtime-validation.json) retains the792-test/build result and a live moving cast.

The selection screen uses publisher portraits, splash art and skill icons for Arthur, Angela and Hou Yi. Practice renders the recovered275-object LOW valley, three native hero rigs and16 native lane-unit models with source textures and animation roots. Native placements for all18 lane towers, both crystals, fountain anchors and minion spawn/route points are connected through an explicitly provisional world-coordinate bridge. Towers/crystals now use recovered tier HP/attack/defenses, integer-clock dynamic attack growth, raw center search and calculated basic cooldown under an explicit ordinary-source profile. [Structure validation](docs/native-browser-structure-combat-validation.json) records967 passing tests/build and remaining projectile, protection and mode-selection gaps.

The selected native wave chain supplies its10-second opening,33-second repeats, ordered unit counts, queued births and phase transitions. Minions use recovered HP/attack/defense and live source growth coefficients under an explicit ordinary-property-path choice. Ordinary walking uses source integer movement arithmetic, raw speeds and the recovered1200 floor. Player direction movement now applies the recovered stateful wall resolver to a retained source mesh; input quantization, frame clock, full pathfinding, recovery, cadence and selected native mode remain qualified. Heroes use source HP/attack/defense, soul-level mana growth, proportional HP/MP rescaling and rank-dependent skill energy costs. Separate physical/magical defense channels use native armor factors; full damage amounts, rounding and conditional branches remain incomplete. Angela’s beam uses the native300–3300ms root-action window, immediate first eligible check and250ms interval, including the inclusive endpoint and no hit on a frame crossing past it. Full skill conditions, projectile dispatch, navigation and progression remain incomplete.

The equipment shop uses the117-item native default catalog, exact icons, source categories/base prices, recursive component deductions, six common slots and a separate Horizon slot. The normal form uses recovered geometry, native tier grouping/display-ID ordering, exact English tier titles and canonical gradient/mirror art. Ordinary equipment pool changes use the native proportional rounded HP/MP calculation after each ingredient removal and resulting-item addition along the normal purchase path. Ordinary boots now use the native shared effect group, priority/active ordering and flat-before-percent movement, with explicit browser item-instance history. The native global effect counter and override lifecycles remain unverified. Other stat application, passives, conditional eligibility/pricing and complete stat rules remain open.

Overhead health uses recovered native sprites, source world/pixel size modes, ortho50 projection and cropped geometry. Angela and Hou Yi now show the ordinary native energy strip with its configured runtime sprite; Arthur's NoEnergy guard hides it. This is an explicit packaged default-profile choice; ActorInfo heights, per-unit pixel widths, camp colours and the exact packaged level font are connected. Runtime variants, secondary energy, custom overrides, ticks, deduction, shields and native glyph rasterization still need verification.

The camera uses source zoom18, source level addition0, and the native aspect/height-rate function under an explicit browser choice of height0 with device adaptation disabled. Active native battle settings and follow behavior still need comparison.

Battle controls use native RectTransform chains and the shipped fit-scaling policy. Attack, upgrade, target, joystick and utility art comes from exact source sprite/texture bindings, including native Image quad/padding and joystick mirror behavior. Fonts use the recovered EN/EN_Bold outlines. Active settings, safe areas, dynamic gestures, complete menus and composed UI effects remain open.

Native audio is recovered and independently inspectable. The strict event player preserves source routing/policies and rejects unsupported processing; it is not yet connected to gameplay. Online, accounts, persistence and the remaining roster’s gameplay are unimplemented. No fidelity percentage is assigned.

Prepared root rates and source animation-speed arithmetic now reach the ordinary attack adapter, while projectile clocks stay independent. [Root/animation validation](docs/native-browser-basic-action-rate-validation.json) records951 passing tests and a successful build.

The earlier search/cooldown checkpoint passes942 tests and the production build. [Validation and explicit policies](docs/native-browser-basic-search-cooldown-validation.json) distinguish native arithmetic from selected browser contexts.

## Evidence and recovery

- [Full fidelity requirements and current gaps](docs/fidelity.md)
- [Official package source and REA archive evidence](docs/reverse-engineering.md)
- [Global hero references, artwork, and implementation boundaries](docs/hero-reference.md)
- [Native wave scheduler](docs/native-wave-scheduler.md)
- [Native HUD layout and input](docs/native-hud-layout-reference.md)
- [Named AGE skill programs](docs/native-skill-programs.md)
- [Native equipment data and purchase evidence](docs/native-equipment-reference.md)
- [Native overhead health UI](docs/native-overhead-hud-reference.md)

The official APK and large analysis intermediates are under `/Users/teodev/Developer/hok-reference/`. Oodle payloads, IL2CPP metadata and selected custom database resources have reproducible recovery tools and source hashes. REA artifact/runtime evidence is combined with scoped native instruction analysis; the initial Hopper readiness failed, and a later authenticated bridge recovery retained three focused function reports before normal shutdown. Those reports are incomplete and are not treated as full-library analysis. Current publisher webpages/videos are separate, version-unbound references and are not silently treated as exact APK-build data.

Google SDK/emulator setup is task-local, with the user's explicit SDK license approval recorded under the reference directory. The actual game must still be observed and compared before parity can be asserted.

## Checks

```sh
npm test
npm run build
node scripts/verify-hero-references.mjs
```

Tests cover implementation regressions, including the three qualitative hero kits and utility behavior. Image verification checks acquisition hashes. Neither is a substitute for version-bound differential tests, paired runtime captures, state comparisons, or visual fidelity checks.

The default practice battlefield now renders recovered native valley geometry and three native hero rigs through Three.js. The developer inspector at `/?inspectNative=map` exposes the recovered static scene separately. Exact source manifests, shader observations and remaining parity limits are tracked in `docs/fidelity.md`; animation, camera calibration, gameplay data and full UI/backend behavior are still under reconstruction.

Developer validation routes also include `/?inspectNative=map-high` for the separately recovered HIGH scene, individual decoded hero animations in the native inspector, and `/?inspectAudio=hou-yi` for source-media audition. These inspection tools expose recovered artifacts and current gaps; they do not establish full game parity.

The additional roster inspector at `/?inspectNative=hero-105` loads18 further retained default model roots with shared skeletons, exact renderer ownership and lazy source clips. It admits189 complete Transform-only clips and13 explicitly qualified Sun Bin prefab-only previews. All205 Transform-bound clips are tested against source owner identity. The17 static shadows use the captured Gamma Alpha_Multiply program; body materials remain diffuse previews. This adds inspectable models, not additional playable hero kits. See [roster assets](docs/native-full-roster-assets.md), [movement arithmetic](docs/native-movement-arithmetic.md) and [boots integration](docs/native-boot-movement-helper.md).

Supported hero-kill notifications now use source camp art, exact native portrait/frame assets and recovered clip curves. The source queue duration is separate from animation time; first-blood art can be inspected at `/?inspectKill` without inferring native award rules. Queue priorities and some effects remain incomplete; see [kill banner scope](docs/native-kill-banner-integration.md).

The conditional shader inspector at `/?inspectBody=arthur` renders the recovered plain body program on all three weighted rigs. It preserves native color transfer and source material values, with visible lighting/output probes. Active battle shader selection remains unresolved; [body shader integration](docs/native-body-shader-integration.md) records the inputs and GPU checks.


Practice heroes now use the recovered native plain body shader with source material values, authored HIGH hero lighting/direction and reset/Gamma output under an explicit fixed reconstruction profile. Per-actor matrix callbacks preserve independent draws when clones share materials. Active native settings, outline and full effects remain incomplete.

The native reference has now entered a live tutorial. Its selected lighting/keyword inputs corroborate the reconstruction profile, and passive captures retain actual host stats, frame interval and collision shape. Tutorial and patched-resource findings remain separate from ordinary PvP parity; see [native tutorial milestone](docs/native-tutorial-milestone.md).

Angela S1 uses recovered integer child motion, local event windows and hit-query clocks. Its live visual now uses source mode1 stretching, twelve cutout vertices, exact UVs and packed byte color over source local integration and explicit browser camera inputs. Eligible Idle-to-Spell1 playback applies source queued blending, no-write channel preservation and native clock arithmetic. A chosen fresh browser system uses source first-update birth and local movement/age arithmetic; native scheduling, reuse, attachment, active camera/LOD and full input/controller behavior remain open. The material inspector is available at `/?inspectProjectile=angela`; [fresh local integration validation](docs/native-angela-s1-fresh-local-validation.json) retains the707-test/build checkpoint and live cast.

S2 now waits for source root200ms, uses the14500-speed integer two-pass flight and midpoint Box/Sphere checks, then starts its moving1000-speed pool with the full initial child delta. Initial control adds no standalone HURT damage. Configured pool Sphere2200/query/repeat arithmetic and inclusive3000ms endpoint are retained. Startup/shape/candidate ordering and unchanged direction bag are explicit browser policies; native visual removal, independent role/effect ordering, native buffmerge/resistance/interrupt details and fire visuals remain incomplete. The initial control now uses a separate integer contribution, active at1000ms and released oncrossing; [control/input validation](docs/native-angela-control-input-validation.json) retains the742-test/build checkpoint. [Flight/pool validation](docs/native-angela-s2-flight-pool-validation.json) records the721-test/build CPU checkpoint.

S3 uses source Box24 collision for configured practice spheres and a prepared source main mesh/material in gameplay. Original packed mesh positions now match the native decoder. Remaining glow, shield, emission, UV/aging and attachment behavior are incomplete. The inspector at `/?inspectBeam=angela` exposes both uninstanced inputs and the prepared instance. [Live main-beam validation](docs/native-angela-world-main-validation.json) and [later decode checkpoint](docs/native-angela-pool-decode-validation.json) preserve the evidence boundaries.

The native tutorial has reached river combat and retreat. [Recorded observations](docs/native-angela-river-observation.json) preserve mixed teammate/skill activity without attributing isolated damage. Authorized ADB gestures now sustain movement and combat presses. The native tutorial advanced throughVictory; [input validation](docs/native-adb-tutorial-progress.json) binds the receipts, source endpoint and screenshots. SDK recording also captures native display clips for later comparisons.

Earlier538/570/587/607/633/641/671-test reports remain historical checkpoints under `docs/`; each binds its own source and qualifications. They are not proof of complete fidelity.
