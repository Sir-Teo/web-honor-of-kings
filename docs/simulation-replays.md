# Portable simulation replays

The graphics-free lab and CLI use the same `SimulationSession` driver. Save a scenario once, then reproduce its seed, hero, rank, target selection, frame-timed commands and expected diagnostic state without repeating browser clicks. This covers the full battlefield, fountain, Recall/Recovery, Arthur basic hit, Arthur Whirling Strike, Angela S2 and Hou Yi Afterglow. It is an input replay, not an arbitrary live-match save or a claim of original native behavior.

1. Open `/tools/interaction/simulation-lab.html`, choose a scenario and step/run it.
2. Select **Save replay**. Keep the downloaded JSON with the issue or regression.
3. Select **Load replay** to reproduce it in the lab, or run:

```sh
npm run sim -- --replay /absolute/path/to/arthur-s2-replay.json
npm run sim -- --replay /absolute/path/to/arthur-s2-replay.json --out /tmp/replay-result.json
npm run test:game -- simulation-replay
```

The CLI returns the same scenario report, host CPU timing and a raw state digest. `expectedMatched: true` means the replay reached the exported diagnostic state under the reported comparison policy; a mismatch prints the actual report and exits1, making the command usable in a regression check. Manually authored recipes may omit `expectedFingerprint`; their result is `expectedMatched: null`, explicitly unverified. Saved hero/seed/frame settings take precedence; conflicting CLI hero/seed/seconds flags are rejected.

A failed comparison now includes `replayDifference`, shared by the CLI and lab. It names the first differing final-state field, its reason and expected/actual previews, for example:

```json
{"path":"$.scene.units[1].hp","reason":"value","expected":"1706","actual":"1705"}
```

The lab displays the same explanation below its result summary, with wrapping for a narrow phone viewport. The structured difference also appears in the scenario report. Matched or unverified results use `null`; invalid expected/actual JSON receives an explicit parse reason. Missing/extra fields, array length and value/type changes stay distinguishable. Object comparison follows expected-key order; array extent is checked before elements. Value previews are limited to120 characters, with short object/array summaries, while complete values still determine equality. Paths identify the saved final state; tracing the first divergent simulation tick remains separate. No new dependency or shipping-game import is added.

Version1 JSON contains `config` (`scenario`, `hero`, uint32 `seed`, S2 `rank`1..6, `spinTarget`), completed `frames`, ordered `commands` (`frame`, `kind`) and an optional `expectedFingerprint`. A command at frameN executes before the next tick; commands at the saved final frame execute even when no additional tick follows. Order is retained for multiple commands on the same frame. Failed cast attempts are retained too. Advancing and replaying use paired66ms logic/Actor ticks, with one continuous seeded RNG stream across construction, commands and chunks; the surrounding RNG is always restored.

Recipes are validated before constructing Game: unknown versions/scenarios/heroes, foreign commands, negative/fractional/out-of-order frames and excessive work are rejected. Limits are one simulated hour,10000 commands,10million expected-state characters, and12MB for browser file import. No recipe code is evaluated. An invalid import leaves the current lab session intact. A valid replay that differs from its expectation loads the actual state and reports the mismatch so it can be inspected.

Expected state includes the scene/HUD, paired phases and exposed slow/control/fountain/spin diagnostics. It excludes CPU timings and renderer/assets/GPU state. Internal state that is absent from those projections is not independently verified by the comparison. Replays are intended for the same code/data revision; changed mechanics or diagnostics can correctly cause a mismatch. Graphics performance still requires the production game and physical-device measurement.

The basic-hit follow-up adds basic/charged diagnostics and the lab's queued attack-input state to the fingerprint. An `attack-once` command at the saved final frame stays pending until the next Actor frame. Older expected fingerprints can report a mismatch after these gameplay/projection changes; their input recipes remain loadable for inspection.

All exported values compare exactly except `scene.units[*].heading`. A measured browser/Node full-world pair differed only in ten headings by up to4.45e-16 radians. Those fields allow `4 * Number.EPSILON * max(1, abs(expected), abs(actual))`; HP, positions, clocks, array/object structure and all other values remain exact. Raw state digests retain the original heading doubles and can therefore differ across engines even when the bounded comparison passes. This does not promise cross-engine determinism for every future scenario.

The difference helper checks the structural scene-unit array path directly. A dotted literal object key such as `scene.units.0.heading`, or an object with numeric keys in place of the unit array, receives exact comparison. A tolerated heading difference cannot hide a later HP/clock/position difference.

## Exact frame targets and responsive runs

**Target frame / Run to frame** uses an absolute completed-frame number. For example, queue **Attack once** in the minion basic-hit scenario and run to frame6 to inspect its first ordinary packet and434ms reaction directly. The summary includes the current frame. Targets must be whole numbers from0 through the existing one-hour bound; earlier targets rebuild the recorded inputs as described below. Each frame still supplies the same paired66ms logic/Actor updates.

Time runs, replay comparison and replay-file execution use `simulation-runner.ts` in the browser. It checks an8ms work budget between batches of at most16 frames or individual commands, then yields to the browser. An expensive batch can exceed that soft budget. Large same-frame command groups also yield, and saved endpoint commands remain ordered. The synchronous CLI retains its direct driver. Both paths share `SimulationSession`, validation, continuous seeded RNG and final-state comparison. The RNG is restored before every progress callback/yield; no random scope spans asynchronous browser work. No idle animation/timer loop is added, and simulation CPU reports exclude scheduling waits.

**Cancel run** retains a time run's last completed paired frame, which can be inspected, resumed or exported. Replay/import work builds a separate session; cancelling it retains the currently displayed scenario. Reset, scenario changes, new commands, steps, saves or another task stop an active job before acting. Task ownership prevents an old completion from publishing after cancellation or replacing a newer scenario. The map/report refresh at completion or cancellation while a progress counter remains responsive during work. File-size/JSON parsing and state comparison still run synchronously; cooperative yielding covers simulation/command execution.

Validation passes nine new runner tests, the27-test runner/replay/charge set, all2,945 tests, routine smoke/TypeScript checks, the Pages build and237 packed-mesh verification. The312×675CSS-pixel browser jumped directly to ordinary-hit frame6 (1790HP/434ms control), cancelled a live battlefield run at frame1968 with no pending Actor half-frame, and retained that frame through export. Both exported files match the CLI. A resumed run followed by scenario reset stayed at the new frame0; cancelling an imported long replay preserved the displayed basic-hit scenario. Loading the saved frame1968 file completed asynchronously and reported `Replay matched`. No horizontal overflow or captured warnings/errors occurred. The cancellation frame depends on input delivery; the exported completed-frame recipe reproduces it. Local receipts, recipes, CLI reports and inspected screenshots use the `artifacts/performance/simulation-runner-*` prefix. These are desktop functional checks, not physical-phone performance measurements.

## Backward frame inspection and branches

**Step back66ms** or an earlier **Target frame** reconstructs that completed frame from the same seed and recorded commands, without losing the future inputs. The lab shows the furthest recorded frame while inspecting the past. Forward steps/runs resume the inspected Game and deliver those future commands at their original frames. They do not rebuild from frame0 on every forward step. No per-frame Game snapshots or fingerprint cache are retained; the timeline keeps only the input recipe. Reaching the recorded endpoint releases that extra recipe, and later runs extend normally.

Commands at the selected frame are already applied, matching version1 replay semantics. Seeking to frame0 therefore retains commands recorded at frame0. Repeatedly seeking the same frame does not deliver its commands again. A new scenario command starts a branch at the inspected frame, preserving already applied commands and discarding future ones. Failed cast attempts are commands too. Reset, a completed import or **Replay and compare** starts a fresh timeline. Saving exports the currently inspected state and its applied input prefix, which remains portable to the CLI; the retained future is not included in that export.

Rewinds use the same yielding/cancellation budget as replay. A cancelled rewind leaves the displayed session and recorded future intact. A cancelled forward run retains complete paired frames and the count of commands already delivered, including partial same-frame groups; resuming delivers only the remaining suffix. Existing task ownership prevents a late rewind from replacing a reset or newer scenario. The timeline is development-only and adds no shipping-game import.

Seven new tests cover charged-hit rewind/resume, endpoint groups, cancelled command suffixes, private rewind cancellation, branches, seeded world continuation and invalid targets. The29-test timeline/runner/replay set, all2,959 tests, routine smoke/TypeScript checks, the Pages build and237-mesh verification pass. Shipping entry/hash and total output size match the preceding build exactly. In the narrow browser lab, the Arthur charged-hit trace goes10→3→2→3→10: frame3 retains1675HP/434ms control, frame2 precedes damage at2046HP, and the restored frame10 report matches apart from CPU/message fields. A fountain branch drops the old frame5/10 commands and retains only its new frame3 resource command; replay comparison matches.

The browser also completes a72-actor Hou Yi world at frame4000, cancels a rewind without changing the displayed report, and seeks4000→3800→4000 with matching final diagnostics apart from timing/message fields. Reset during another rewind stays at the new frame0 and then replays frame1 successfully. All three exported current-state recipes (charged frame3, fountain branch and restored world4000) match in the CLI. The requested312×675 viewport override reports a390px layout document in this browser; no horizontal overflow or captured warnings/errors occurred. These are desktop functional checks, not phone performance measurements. Inputs, CLI results, browser receipt and inspected screenshot use the `artifacts/performance/simulation-timeline-*` prefix.

Validated on2026-11-01: eight focused replay tests and all2878 full-suite tests pass, as do TypeScript/the Pages build and237 packed-mesh checks. Browser-exported minion and60-second/910-frame/72-actor Hou Yi battlefield files both match in Node and reload into the390px lab; a second world replay matches too. Invalid-version import preserves the active minion session, with no horizontal overflow or captured browser warnings/errors. Local receipts are `artifacts/performance/portable-replay-browser.json`, `portable-arthur-s2-cli.json` and `portable-world-cli.json`; the downloaded inputs are retained alongside them. The lab remains a development-server tool; these helpers add no dependency to the shipping game.

The field-difference follow-up passes13 replay tests and all2,925 full-suite tests, routine smoke/TypeScript checks, the Pages build and237-mesh verification. In the312×675CSS-pixel desktop lab, importing a retained basic-hit recipe with only its expected minion HP changed produced `$.scene.units[1].hp`, expected1706/actual1705. The CLI reported the identical structured difference and exited1; the unchanged recipe matched and exited0. Loading that matching file hid/cleared the lab explanation, and a further step reached frame7. No horizontal overflow or captured warnings/errors occurred. Local recipes, CLI reports, browser receipt and inspected screenshot use the `artifacts/performance/replay-difference-*` prefix. These verify diagnostic usability and replay behavior, not physical-phone performance.

## Valiant Charge through public input

The Arthur basic-hit scenario accepts `cast-charge` through `Game.castSkill(0)`, alongside its existing one-frame real attack input. Select a hero or native lane minion, click **Cast Valiant Charge**, step once to inspect the self effects, queue **Attack once**, then step twice. This keeps the normal public cast, Actor input, charged-root startup, Move12 dash and damage path; no private self-clock advancement or manually queued primary request is used. The prepared ally button retains its separately documented private-root policy.

At333 attack/rank1 with paired66ms frames, the minion trace is:

| Frame | Charged root | Self movement | Target HP | Reaction |
| --- | --- | --- | --- | --- |
| 0, after cast | Absent | Pending | 2046 | Absent |
| 1 | Absent | +30%, indicator active | 2046 | Absent |
| 2, after attack input | 0ms | +30%, indicator active | 2046 | Absent |
| 3 | 66ms, active16603 animation | +30%, indicator removed | 1675 | 434ms left |
| 6 | 264ms | Own contribution removed | 1675 | 236ms left |
| 7 | 330ms | Removed | 1675 | Released by rule2 stop/reject |

The target retains2046HP/180armor from its native row. The first direct delivery applies separate base/bonus requests; the later source query stops and rejects the existing rule2 contexts, preserving the already delivered HP result. The hero comparison reaches9517HP at frame3, adds its source-grouped mark on the next pass and reaches9417HP after the separate deferred magical request at frame10, without the ordinary-minion restriction. These are current Game integration traces, not native input/controller or timing observations. Existing source/snapshot/query/abort/HP qualifications in the Arthur S1 documentation remain in force.

The status distinguishes ordinary selected basic16600 from the actual active charged root16603. Its report includes self effects, primary counters, marks and silence. After charge activation, the expected fingerprint additionally retains those self/mark/silence diagnostics under `basicCharge`; ordinary recipes keep their prior shape. A cast saved at the final frame remains pending on replay, and cooldown-rejected attempts stay in command order. No new shipping-game import or native capture is introduced.

Validation passes five new charge-lab tests, the18-test combined charge/replay set, all2,930 tests, routine smoke/TypeScript checks, the Pages build and237 packed-mesh verification. The312×675CSS-pixel browser reproduced frame3 minion HP1675/control434ms, frame7 rule2 rejection/control cleanup, and frame10 hero HP9417 with one deferred magical request. Both browser replays and their exported CLI recipes match. The lab continues to fit without horizontal overflow or captured warnings/errors. Receipts, exported recipes, CLI reports and inspected screenshot use the `artifacts/performance/arthur-charge-lab*` prefix. These are functional checks on the desktop browser; physical-phone performance remains unmeasured.

## Recall and Recovery together

Choose **Recall and Recovery**, or open `?scenario=recall-recovery`, with any of the three heroes. The fixture starts outside the fountain at1000HP/zero mana. Public `Game.recall()` and `Game.recover()` run through the existing Action/Actor paths; NPC AI, lane waves, jungle spawning, ordinary regeneration and Arthur's passive are disabled. Player movement remains real, and fountain recovery remains active after returning. No Game/source timing, damage policy or shipping module changes are introduced.

**Recall / cancel** starts or cancels the existing browser channel. Starting at frame0, frame106 remains active at6996ms with4ms left; frame107 issues its one return at7062ms. The report retains the channel counters, HUD remaining/duration, position and spawn. **Cast Recovery** shows its separate first-positive root, deferred periodic child, cooldown and HP/mana request counts. Arthur's NoEnergy class still receives HP only.

**Shielded hero hit**, **Shielded jungle hit** and **Shielded ally hit** supply100 shield and submit a prepared100-damage request to the existing ordinary receiver. They test interruption before shield absorption; they do not simulate attack selection, travel, armor calculation or native incoming-packet production. An accepted hero hit cancels Recall and Recovery's active effect without refunding its cooldown. A jungle hit cancels Recall while preserving Recovery. A friendly hit is rejected, retaining both channels and the supplied shield.

**Move once** queues one frame of real player movement. Endpoint exports retain that pending input, and the next Actor pass consumes it. Under the current paired schedule, movement queued at frame105 cancels Recall on frame106. If queued at frame106, the next Action pass returns first, before its Actor input; the report records that return rather than pretending the later input prevented it. This exposes the current browser phase policy; it is not a new observation of native controller scheduling.

The version1 scenario adds its spell report to the fingerprint only for `recall-recovery`; existing scenario fingerprint shapes stay unchanged. Cast/cancel/rejected cast attempts, prepared damage commands and queued movement preserve their ordering in normal, asynchronous and CLI replay. Timeline seeking retains future inputs; changing the damage command while inspecting the past starts a reproducible branch.

Seven new spell-lab tests, the76-test combined Recall/Recovery/replay/runner/timeline set, all2,966 tests, routine smoke/TypeScript checks, the Pages build and237-mesh verification pass. Shipping entry/hash and output size match the preceding build. The narrow browser lab reproduces the106→107 return boundary, jungle interruption with continued Recovery (1212HP/two packets at frame20), a rewound hero-hit branch with no Recovery packets, rejected ally damage retaining both channels/100 shield, and queued frame105 movement cancelling in frame106. Arthur reaches1106HP with zero mana requests after two Recovery frames. No native canvas is loaded; all six spell buttons remain at least44px high, with no horizontal overflow or captured warnings/errors. Requested viewport312×675 reports a390px document in this browser; screenshot capture uses a taller viewport for context.

The four new browser exports (return107, jungle20, hero branch20 and pending movement105) all match in the CLI; the retained older basic-hit frame3 file still matches too. These are current Game/adapter functional checks, not native device/controller or phone performance evidence. Browser receipt, exported recipes, CLI reports and inspected screenshot use the `artifacts/performance/spell-lab-*` prefix.
