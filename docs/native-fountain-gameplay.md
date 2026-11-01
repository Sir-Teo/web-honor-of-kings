# Fountain recovery

Game now uses the recovered Spring90015 inputs instead of continuous healing around each hero's spawn. Each camp has a fixed source region and an independent global250ms countdown. Empty queries still consume a visit; equality fires once and excess delta is discarded. At66ms logical steps this produces one query every264ms. Entering the region does not restart its timer.

Living eligible targets receive integer5%-of-maximum HP requests. Angela and Hou Yi also receive integer5%-of-maximum Magic mana requests; Arthur's NoEnergy kind rejects them. Full targets still receive requests, with ordinary integer setters clamping both pools. Natural regeneration and utility Recovery keep their separate clocks. The explicit fractional Game-to-native bridge is recorded in diagnostics.

## Source evidence

Four reproducible captures bind the retained executable, generators and original inputs:

- [Scene and action graph](../public/reference/native-combat/fountain-source.json): both scene variants have enabled camp-specific AreaEventTriggers, Radius6000, UpdateInterval250, simpleUpdate1, IgnoreDeathActor1, Hero/Monster roles and source actors21/35. UpdateUniqueId90015 binds the exact combine row and HealInstant program, including its later conditional tracks.
- [Amounts](../public/reference/native-combat/fountain-amount.json): original registered function3 nominal HP arithmetic and function58 Magic requests execute with the actual row parameters. Function77's kind3 gate rejects the installed Magic/NoEnergy heroes. Final heal modifiers and setter hooks are separate admissions.
- [Timing](../public/reference/native-combat/fountain-timing.json): original Init prefix and whole SimpleUpdate establish the initialized countdown, exact boundary, one-query maximum, discarded overshoot and ordered supplied target workers.
- [Region query](../public/reference/native-combat/fountain-range.json): original whole unshaped/noncaptain point query establishes strict XZ distance, ignored Y, signed32 difference arithmetic, supplied filter/order and a forty-target cap. Serialized Capacity10 does not set this fallback's limit.

`build_browser_fountain_profile.py` projects these captures into a compact TypeScript profile; proof JSON is not imported into gameplay. Runtime range arithmetic bounds each delta by the fixed radius before squaring, keeping accepted Number products exact without BigInt range allocations. Both area clocks persist for the match. Detailed snapshots are collected only by explicit `renderState()` diagnostics.

## Fast reproduction and limits

Run `npm run test:game -- fountain` for focused Game and controlled-scene behavior. With the dev server running, open `/tools/interaction/simulation-lab.html?scenario=fountain`. Select any hero, step66ms, leave/re-enter, empty resources and replay. AI, waves and other regeneration are disabled in this development scene. No graphics assets or idle animation loop are needed.

This is a prepared integration, not an observed live native fountain. It selects the unshaped/noncaptain fallback, configured camp/role filters, Game unit order, rounded source-to-raw positions and neutral ordinary final setters. Optional native runtime shape installation, native actor enumeration, whole manager ordering, source actor controllers/observers and conditional skin/config tracks remain unproved. The source HP path admits configured creeps; resource recovery is currently installed only for the three supported heroes. World-before-Actor delivery is Game's selected phase placement. Host emulation, responsive browser layout and physical-phone performance are distinct forms of evidence.

All2,831 tests passed, including nine focused fountain Game/lab tests and nine source/projection tests. The final Pages build and237-mesh artifact verification passed. Browser checks observed the first Angela166HP/32MP packet at264ms, no gain outside, independent Arthur HP with zero mana and Hou Yi Magic recovery. Command replays and a full-world60.06-second replay matched. Actual390px layout had no horizontal overflow or captured warning/error; the controlled map now shows the source region and centered player. Receipts and screenshot are `artifacts/performance/fountain-browser.json` and `fountain-lab-phone.png`. These are desktop browser checks, not physical-phone benchmarks.

The Hopper bridge timed out during source investigation. Its document and `/tmp/rea-TTowx7` cleanup could not be confirmed while the Mac was locked; no retry target was opened. The completed evidence above comes from retained inputs and offline original-code harnesses, not that failed provider session.
