# Runtime and development performance

The project targets touch play in a landscape phone viewport. It is currently a browser reconstruction, with Three.js rendering and a separately testable TypeScript simulation. Desktop CPU timings do not establish a mobile frame rate.

## Changes

- Hero selection loads only its own UI/data. `match-runtime.ts` defers simulation, equipment and match controls until confirmation; Three's Pages URL setup also runs in the lazy path. An immediate loading screen can return to heroes before that import completes, and a generation guard rejects late completion. Native 3D inspection routes initialize the same URL setup explicitly.
- `Game.sceneState()` contains the scene data consumed by rendering and aiming. `renderState()` remains the explicit full diagnostic view, including query histories and source-policy reports.
- Normal rendering no longer writes over 100 native diagnostic DOM attributes per frame. `?diagnostics` retains those receipts for inspection.
- Repeated map instances share one mesh download per scene load, including concurrent requests. Each instance still parses its own geometry and retains its own transforms/materials.
- HUD text/bars update at most ten times per second; the minimap updates eight times per second. Input, simulation scheduling, overhead visuals and animation remain frame driven. Result presentation bypasses the HUD delay.
- `npm run test:smoke` bundles Game once and checks all three heroes with seeded replay and paired native phases. `npm run test:game -- angela` selects only matching browser behavior tests. `npm test` retains the full source and regression suite.
- `npm run sim -- --hero angela --seconds 120 --seed 42` runs AI, waves and jungle with no graphics and no disabled gameplay systems. `npm run perf` also measures the scene projection and full diagnostics. Optional `--out artifacts/performance/run.json` saves an inspectable report.
- The dev-only simulation lab provides touch-sized step/run/reset/replay controls. No renderer or native art downloads are required.

## Local measurements

The production hero-selection startup now downloads15,358 bytes of JavaScript response bodies, compared with412,375 bytes before the lazy boundary:96.28% less. Decoded JavaScript falls from2,060,376 to48,061 bytes. These are browser Resource Timing receipts from the local Pages preview, including bootstrap, main and their startup dependencies; they exclude CSS, fonts and hero artwork. Match code still downloads after confirmation. Single navigation times are retained in the receipt but do not establish a repeatable startup latency or physical-phone improvement.

All2,833 tests, the Pages build and237-mesh verifier passed at this checkpoint. Two focused boundary/Pages-loader regressions took0.23 seconds. A held production runtime download showed the preparing screen; cancellation returned to heroes, and completed runtime delivery left zero canvases and zero native scene requests. A fresh Angela confirmation then loaded the native battlefield and advanced218 paired logical/Actor frames. Equipment, restart and quit worked at actual844×390 with no horizontal overflow or captured warning/error. Receipts and screenshots are `artifacts/performance/startup-lazy-browser.json`, `startup-lazy-selection.png` and `startup-lazy-match.png`. Raw interception was cleared after the cancellation check. The full-suite run also exposed an older intermittent AI fixture using invalid infinite cooldowns; it now supplies valid finite blocked cooldowns.

On the development Mac, the initial 120-second scenarios ran in approximately 1–1.4 seconds. The seeded Angela scenario with 79 actors measured 116 microseconds per full diagnostic projection before the change, and 89 microseconds per scene-only projection afterwards: about 24% less projection CPU time. This is a small part of the frame budget; it is not a claim of a 24% overall frame-rate improvement. Simulation time remained within measurement noise.

The three-hero smoke command passed in 0.87 seconds. The selected Angela behavior suite passed 82 tests in 1.29 seconds. The initial full suite passed 2,754 tests in 28.0 seconds. Final verification, including the mesh-sharing regression, passed 2,755 tests and the production build. Running that suite concurrently with the build increased it to 39.8 seconds, so CPU-heavy release checks should run sequentially on this host. A one-time comparison ran the archived and current Game with identical seeds and inputs for 60 seconds per hero and compared their complete diagnostic/HUD state. All three matched. Ongoing regressions check scene/full-view agreement and read-only projection behavior; intentional gameplay improvements do not need to match the old whole game forever.

In the browser lab, one minute with seed 42 produced 75 actors and completed in 0.51 seconds on its first run and 0.32–0.33 seconds on replay. The browser reported matching replay state. Those runs exclude asset downloads and the Three.js renderer.

The local production match load was measured with the browser cache disabled, after clearing the landing page's resource timings and enlarging the timing buffer to retain every request. It fell from 866 requests / 46,645,131 encoded body bytes to 822 requests / 44,677,872 bytes. Repeated OBJ URLs fell to zero. That removes 44 requests and about 2 MB while preserving independent scene geometry. Headers are excluded; hosting compression can differ from the local server. Graphics were checked at an actual CSS viewport of 844×390 with no document overflow, a 60 FPS HUD reading on the development Mac, and no captured console errors. This is responsive-layout validation, not a physical phone benchmark.

## Historical evidence

The original proof JSON, source inputs, compressed predecessors and original chain verifier remain unchanged. Historical tests explicitly authenticate the archived Game/main/battlefield sources that those proofs described. New runtime revisions are checked with current behavior tests; they no longer require extending every historical whole-file hash chain. Archived generator replays use isolated source trees and the exact captured implementations. This preserves historical evidence without claiming that its old whole-file digest describes current code.

## Target search CPU

CPU profiling highlighted the repeated AI/tower nearest-target searches. They now scan the existing actor list directly, sharing the same eligibility predicate with other enemy queries. Candidate type filters run before tower-protection scans. This removes temporary enemy arrays from both nearest searches while preserving live death/protection checks, surface-distance versus raw-center ranking and stable actor order on ties. No cached target or protection state needs invalidation.

A same-process comparison bundled the captured previous Game and current Game separately, warmed each with 60 simulated seconds per hero, then ran two 300-second samples per hero and version with reversed version order. AI, waves, jungle and normal combat remained enabled. Complete diagnostic/HUD digests matched across all four samples for each hero. Mean host simulation CPU was:

| Hero | Previous | Current | Reduction |
| --- | ---: | ---: | ---: |
| Arthur | 2843ms | 2457ms | 13.6% |
| Angela | 2778ms | 2375ms | 14.5% |
| Hou Yi | 2851ms | 2371ms | 16.8% |

The individual timings and state digests are saved in `artifacts/performance/target-search-comparison.json`. These are local CPU measurements over the selected seeded scenarios, excluding renderer/network/device costs; they do not establish an overall mobile frame-rate change. Three focused regressions cover role/death filtering, distinct distance rankings, ties and immediate structure exposure. Run them with `npm run test:game -- target-search` (171ms observed), or use `npm run perf -- --hero all --seconds 300 --seed 42` to measure the current implementation. All 2,786 tests, the Pages production build and its 237-mesh artifact verifier passed at this checkpoint.

## Lossless mesh delivery and faster iteration

Map/structure meshes were the largest easily removable loading cost: the server sent their OBJ text without HTTP compression. The new preparation command derives gzip carriers for 237 unique meshes, preserving all 18,649,260 source bytes exactly in 3,826,342 compressed bytes. Original files and source identities remain unchanged. The browser uses the standard [DecompressionStream API](https://compression.spec.whatwg.org/#interface-decompression-stream) and retains the original loader for unsupported browsers, inspection paths outside the prepared families, or missing derived files.

Carriers use an opaque `.bin` extension. A production test caught that the static server automatically decoded `.gz` responses through HTTP Content-Encoding before the mesh loader saw them. Opaque carriers prevent that conflict. Damaged gzip and server errors fail visibly; they do not silently select another implementation. The existing per-scene request cache still fetches each shared mesh only once, and each scene instance retains independent geometry.

The corrected production build was checked at `/web-honor-of-kings/` with a cold browser cache and complete resource timings. Match loading fell from **44,677,872 to 29,855,407 encoded body bytes** with 822 requests in both runs: approximately **33% less data**. All 237 prepared mesh requests used the compressed carriers, with zero raw requests for those families. The native canvas loaded, the local HUD read 60 FPS, and there were no errors after navigation. This establishes delivery and rendering on the development browser, not physical-phone performance.

`npm run check` now combines the deterministic three-hero smoke tests and TypeScript checks; it took 5.6 seconds locally. Dev/build/full-test commands prepare mesh carriers automatically. First preparation took about 1.3 seconds and cached verification about 70 ms; unchanged files are not rewritten, avoiding unnecessary reloads. Generated transport files stay outside Git. `node scripts/pack-native-meshes.mjs --check` verifies exact round trips, and the Pages artifact verifier independently checks every shipped carrier against its shipped original.

Focused transport/scene/packaging tests exercise source preservation, request sharing, cache repair, deployment paths, unsupported browsers, missing assets and damaged data. Final verification passed all 2,762 tests, the Pages production build and the artifact verifier's 237 exact mesh round trips. The project conventions in `AGENTS.md` keep targeted checks and measured improvements as the default development loop.

## Phone Wi-Fi development

`npm run dev:mobile` prepares assets and starts Vite on the network interface, printing the phone-accessible Network URL. Initial verification found a real difference from localhost: ordinary Wi-Fi HTTP did not expose `crypto.subtle`, so asset verification failed and the native battlefield was removed. The central `assetSha256` helper now keeps native hashing when available and lazily loads the [noble SHA-256 implementation](https://github.com/paulmillr/noble-hashes) otherwise. The fallback chunk is 5.19 KB minified / 2.55 KB gzip; it is separate from the ordinary rendering code. All shader, texture and source-curve digest checks remain active.

The production Wi-Fi HTTP test confirmed `isSecureContext=false` and no SubtleCrypto, then successfully loaded the native canvas and all 237 compressed meshes with no new console errors. Exactly one SHA-256 fallback request used 2,545 encoded bytes. The responsive check used a 675×312 CSS viewport with no document overflow. The localhost comparison had SubtleCrypto, loaded the native canvas without errors and made zero fallback requests. The mobile development server's simulation lab also replayed a minute successfully in 330 ms. These checks verify the development paths in the desktop browser; physical-phone performance remains unmeasured.

Regression coverage compares native/fallback digests with known vectors and Node's reference over Unicode, binary, SHA block boundaries and a 1 MiB input. A real source clip still rejects corrupt bytes, retries successfully and caches only the verified result without Web Crypto. All 2,765 tests, TypeScript checks and the Pages build/artifact verifier passed.

## Cancelled match loading

Match loading now includes a touch-sized **Back to heroes** button and keeps pause dialogs above the loading curtain. Gameplay key requests are ignored during loading. Previously the curtain intercepted clicks even on the visible pause menu, and disposal alone did not stop the scene loader's remaining map work.

Each battlefield owns a load AbortController. Disposal aborts scene configuration, map and structure-scene fetches, including compressed/raw mesh bodies and HIGH-channel metadata. The six-worker scene queue checks cancellation before starting another object and before parsing a fetched object. Mesh transport preserves the abort reason and never uses raw fallback after a cancelled packed request. Existing generations still prevent a stale load from attaching to another match.

Scene failure/cancellation now releases parsed objects even if transform/material validation failed before normal insertion. Cleanup deduplicates all owned materials/textures, including clones created before any mesh uses them. Disposing a battlefield is idempotent and clears scene/animation references. In a30-object fixture, cancellation after the first parsed object starts only the six current mesh requests, rejects the five pending requests and disposes the parsed geometry once. Other fixtures cover pre-cancelled loads, pending manifests, final-progress cancellation, an outstanding image, unattached texture clones, material-binding failure and packed404/decompression races.

This cancellation boundary covers scene/config/mesh loading. Three's current image decode may finish before its result is disposed; the loader starts no subsequent scene work. Other hero/animation/jungle loaders still finish their current stage and use the existing closed checks before advancing. This is not a claim that all shared asset requests are abortable or that physical-phone memory/frame-time costs are established.

All 2,813 tests, TypeScript checks, the Pages production build and its237-mesh artifact verifier passed. The eight focused scene tests, including the existing mesh-sharing regression, took177ms. In a cold-cache production browser at an actual844×390 CSS viewport, the new button received pointer input and cancelled an active map load. Hero selection returned with zero native canvases/loading panels, and a bounded five-second observation saw zero new scene requests. A subsequent native match loaded and advanced normally. Restarting that match and opening pause during loading also left its exit button clickable above the curtain. Both exit routes returned to selection with no captured console errors or horizontal overflow. Local evidence is saved in `artifacts/performance/loading-cancellation-browser.json` and `loading-cancel-phone.png`; browser network/viewport overrides were restored after the check.

## Renderer receipts

A follow-up production renderer audit found six remaining per-frame diagnostic attributes outside the inspection gate: jungle visuals, actor heights, projectile/ultimate visual counts and monster HUD draw/fallback receipts. A canvas-scoped MutationObserver recorded720 writes over120 frames before the fix and zero over120 frames afterwards. Normal rendering now also skips the diagnostic list projections and HUD receipt allocations. Actual projectile, beam, actor and HUD drawing stays frame driven. `?diagnostics` retained all six receipts at120 writes each and112 distinct attributes overall, with actors advancing and no console errors in either mode. This measures removed DOM work, not a frame-time or physical-phone speedup. The production build,237-mesh artifact verification and all2783 tests passed. The local comparison is saved in `artifacts/performance/render-diagnostic-writes.json`.

## Remaining mobile work

The production main chunk is still about 1.82 MB minified / 348 KB gzip. Public assets total roughly 734 MiB, including unused roster/audio variants and source evidence. The measured match load is now about 29.9 MB and still needs improvement for a lightweight mobile startup. Animation samples/source curves, textures and the number of startup requests remain substantial. Asset requests, shader compilation, draw calls, texture memory and frame times must be measured on actual phones before setting quality defaults or declaring the application fast. Native rendering currently caps device pixel ratio at 2; that still has four times the pixel count of a ratio-1 render target.

Use a production build for graphics measurements. Vite development mode fetches many separate source modules and is not representative of shipping parse/network cost. Keep the short simulation loop for gameplay changes; run the full suite and production build at integration checkpoints.
