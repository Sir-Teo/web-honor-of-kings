# Portable simulation replays

The graphics-free lab and CLI use the same `SimulationSession` driver. Save a scenario once, then reproduce its seed, hero, rank, target selection, frame-timed commands and expected diagnostic state without repeating browser clicks. This covers the full battlefield, fountain, Arthur basic hit, Arthur Whirling Strike, Angela S2 and Hou Yi Afterglow. It is an input replay, not an arbitrary live-match save or a claim of original native behavior.

1. Open `/tools/interaction/simulation-lab.html`, choose a scenario and step/run it.
2. Select **Save replay**. Keep the downloaded JSON with the issue or regression.
3. Select **Load replay** to reproduce it in the lab, or run:

```sh
npm run sim -- --replay /absolute/path/to/arthur-s2-replay.json
npm run sim -- --replay /absolute/path/to/arthur-s2-replay.json --out /tmp/replay-result.json
npm run test:game -- simulation-replay
```

The CLI returns the same scenario report, host CPU timing and a raw state digest. `expectedMatched: true` means the replay reached the exported diagnostic state under the reported comparison policy; a mismatch prints the actual report and exits1, making the command usable in a regression check. Manually authored recipes may omit `expectedFingerprint`; their result is `expectedMatched: null`, explicitly unverified. Saved hero/seed/frame settings take precedence; conflicting CLI hero/seed/seconds flags are rejected.

Version1 JSON contains `config` (`scenario`, `hero`, uint32 `seed`, S2 `rank`1..6, `spinTarget`), completed `frames`, ordered `commands` (`frame`, `kind`) and an optional `expectedFingerprint`. A command at frameN executes before the next tick; commands at the saved final frame execute even when no additional tick follows. Order is retained for multiple commands on the same frame. Failed cast attempts are retained too. Advancing and replaying use paired66ms logic/Actor ticks, with one continuous seeded RNG stream across construction, commands and chunks; the surrounding RNG is always restored.

Recipes are validated before constructing Game: unknown versions/scenarios/heroes, foreign commands, negative/fractional/out-of-order frames and excessive work are rejected. Limits are one simulated hour,10000 commands,10million expected-state characters, and12MB for browser file import. No recipe code is evaluated. An invalid import leaves the current lab session intact. A valid replay that differs from its expectation loads the actual state and reports the mismatch so it can be inspected.

Expected state includes the scene/HUD, paired phases and exposed slow/control/fountain/spin diagnostics. It excludes CPU timings and renderer/assets/GPU state. Internal state that is absent from those projections is not independently verified by the comparison. Replays are intended for the same code/data revision; changed mechanics or diagnostics can correctly cause a mismatch. Graphics performance still requires the production game and physical-device measurement.

The basic-hit follow-up adds basic/charged diagnostics and the lab's queued attack-input state to the fingerprint. An `attack-once` command at the saved final frame stays pending until the next Actor frame. Older expected fingerprints can report a mismatch after these gameplay/projection changes; their input recipes remain loadable for inspection.

All exported values compare exactly except `scene.units[*].heading`. A measured browser/Node full-world pair differed only in ten headings by up to4.45e-16 radians. Those fields allow `4 * Number.EPSILON * max(1, abs(expected), abs(actual))`; HP, positions, clocks, array/object structure and all other values remain exact. Raw state digests retain the original heading doubles and can therefore differ across engines even when the bounded comparison passes. This does not promise cross-engine determinism for every future scenario.

Validated on2026-11-01: eight focused replay tests and all2878 full-suite tests pass, as do TypeScript/the Pages build and237 packed-mesh checks. Browser-exported minion and60-second/910-frame/72-actor Hou Yi battlefield files both match in Node and reload into the390px lab; a second world replay matches too. Invalid-version import preserves the active minion session, with no horizontal overflow or captured browser warnings/errors. Local receipts are `artifacts/performance/portable-replay-browser.json`, `portable-arthur-s2-cli.json` and `portable-world-cli.json`; the downloaded inputs are retained alongside them. The lab remains a development-server tool; these helpers add no dependency to the shipping game.
