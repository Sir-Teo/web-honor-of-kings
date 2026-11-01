# Runtime and development performance

The project targets touch play in a landscape phone viewport. It is currently a browser reconstruction, with Three.js rendering and a separately testable TypeScript simulation. Desktop CPU timings do not establish a mobile frame rate.

## Changes

- `Game.sceneState()` contains the scene data consumed by rendering and aiming. `renderState()` remains the explicit full diagnostic view, including query histories and source-policy reports.
- Normal rendering no longer writes over 100 native diagnostic DOM attributes per frame. `?diagnostics` retains those receipts for inspection.
- Repeated map instances share one mesh download per scene load, including concurrent requests. Each instance still parses its own geometry and retains its own transforms/materials.
- HUD text/bars update at most ten times per second; the minimap updates eight times per second. Input, simulation scheduling, overhead visuals and animation remain frame driven. Result presentation bypasses the HUD delay.
- `npm run test:smoke` bundles Game once and checks all three heroes with seeded replay and paired native phases. `npm run test:game -- angela` selects only matching browser behavior tests. `npm test` retains the full source and regression suite.
- `npm run sim -- --hero angela --seconds 120 --seed 42` runs AI, waves and jungle with no graphics and no disabled gameplay systems. `npm run perf` also measures the scene projection and full diagnostics. Optional `--out artifacts/performance/run.json` saves an inspectable report.
- The dev-only simulation lab provides touch-sized step/run/reset/replay controls. No renderer or native art downloads are required.

## Local measurements

On the development Mac, the initial 120-second scenarios ran in approximately 1–1.4 seconds. The seeded Angela scenario with 79 actors measured 116 microseconds per full diagnostic projection before the change, and 89 microseconds per scene-only projection afterwards: about 24% less projection CPU time. This is a small part of the frame budget; it is not a claim of a 24% overall frame-rate improvement. Simulation time remained within measurement noise.

The three-hero smoke command passed in 0.87 seconds. The selected Angela behavior suite passed 82 tests in 1.29 seconds. The initial full suite passed 2,754 tests in 28.0 seconds. Final verification, including the mesh-sharing regression, passed 2,755 tests and the production build. Running that suite concurrently with the build increased it to 39.8 seconds, so CPU-heavy release checks should run sequentially on this host. A one-time comparison ran the archived and current Game with identical seeds and inputs for 60 seconds per hero and compared their complete diagnostic/HUD state. All three matched. Ongoing regressions check scene/full-view agreement and read-only projection behavior; intentional gameplay improvements do not need to match the old whole game forever.

In the browser lab, one minute with seed 42 produced 75 actors and completed in 0.51 seconds on its first run and 0.32–0.33 seconds on replay. The browser reported matching replay state. Those runs exclude asset downloads and the Three.js renderer.

The local production match load was measured with the browser cache disabled, after clearing the landing page's resource timings and enlarging the timing buffer to retain every request. It fell from 866 requests / 46,645,131 encoded body bytes to 822 requests / 44,677,872 bytes. Repeated OBJ URLs fell to zero. That removes 44 requests and about 2 MB while preserving independent scene geometry. Headers are excluded; hosting compression can differ from the local server. Graphics were checked at an actual CSS viewport of 844×390 with no document overflow, a 60 FPS HUD reading on the development Mac, and no captured console errors. This is responsive-layout validation, not a physical phone benchmark.

## Historical evidence

The original proof JSON, source inputs, compressed predecessors and original chain verifier remain unchanged. Historical tests explicitly authenticate the archived Game/main/battlefield sources that those proofs described. New runtime revisions are checked with current behavior tests; they no longer require extending every historical whole-file hash chain. Archived generator replays use isolated source trees and the exact captured implementations. This preserves historical evidence without claiming that its old whole-file digest describes current code.

## Remaining mobile work

The production main chunk is still about 1.82 MB minified / 348 KB gzip. Public assets total roughly 730 MiB, including unused roster/audio variants and source evidence. The measured match load is still about 44.7 MB, which is too large for a lightweight mobile startup. Asset requests, shader compilation, draw calls, texture memory and frame times must be measured on actual phones before setting quality defaults or declaring the application fast. Native rendering currently caps device pixel ratio at 2; that still has four times the pixel count of a ratio-1 render target.

Use a production build for graphics measurements. Vite development mode fetches many separate source modules and is not representative of shipping parse/network cost. Keep the short simulation loop for gameplay changes; run the full suite and production build at integration checkpoints.
