# Browser smoke checks

Run `npm run test:browser` for the combined touch-control lab. It prepares compact runtime data, starts Vite on an owned ephemeral HTTP listener and launches headless Chrome/Chromium with a new temporary profile and an ephemeral debugging port. The command works alongside the normal dev server. A fresh page per case isolates Chromium touch state; the runner ends touches and closes every owned target before closing the browser, profile and server. It never connects to an existing browser profile.

The default checks all three heroes at390×844 CSS pixels, with no battlefield graphics. It holds the actual joystick adapter while stepping Game, adds the real skill gesture, releases the touch sequence and checks one accepted skill. A second fresh page holds joystick/attack/skill pointers, pauses, releases and resumes; stale input must not dispatch. It also checks browser errors, graphics-asset requests, horizontal overflow and44px minimum button height. The six cases use CDP touch starts/moves and all-finger end. They do not observe individual hardware-finger releases, production rendering, native UI parity or phone performance.

Useful variants:

```sh
npm run test:browser -- --hero angela
npm run test:browser -- --headed
npm run test:browser -- --chrome /absolute/path/to/chrome
npm run test:browser -- --url http://127.0.0.1:5173/
npm run test:browser -- --out /absolute/path/touch-result.json
```

Chrome is found in common macOS, Linux and Windows installation paths; `HOK_CHROME_BIN` or `--chrome` selects another installation. Node must provide its built-in WebSocket. There are no new package dependencies. Without `--url`, an owned Node HTTP server hosts Vite middleware: Vite's normal listener treats port0 as its default port, so calling its normal listen path would collide with an existing5173 server. With `--url`, the runner leaves the supplied server running.

`scripts/browser-test-session.mjs` exposes only browser launch, isolated pages, protocol calls, evaluation, condition waits and touch dispatch. `page.evaluate(fn, ...args)` accepts a self-contained function and JSON arguments; browser closures cannot access the Node scope. This avoids nested quoting in one-off source strings. `page.waitFor(label, fn, ...args)` reports the named failed condition. Batch coordinate reads after scrolling the whole control surface once; scrolling each control separately invalidates earlier coordinates. The touch helper rejects nonempty end/cancel point lists because CDP ends all touches together. Per-finger injected-event coverage remains separately recorded in the earlier [combined control checkpoint](browser-combat-input.md).

Each run probes quoted/multiline argument round trips, evaluation errors and a timed-out command followed by owned-page closure. A timeout rejects the observation; it does not prove that browser execution stopped and does not restart the browser. Results are stored in ignored `artifacts/browser/touch-smoke.json`, including checks, elapsed host wall time, cleanup and any failure. The process exits nonzero on failed assertions. SIGINT/SIGTERM cancels startup and closes owned resources. Run the full generator-backed suite before a stateful browser audit; fixture regeneration can reload Vite pages.

The first integration checkpoint passes all3595 existing tests, routine checks and the Pages build/verifier. The final six-case headless run takes4408ms of host wall time including its server/browser setup, probes, checks and cleanup. A targeted existing-server run takes2259ms and a custom `/touch-test/` base-path run takes2691ms, each with two cases. These are observed command durations on this desktop, not comparable simulation/graphics or phone benchmarks. Missing-browser and failed-navigation controls return1 and leave no owned profile behind; a SIGTERM sent after Chrome startup returns130, removes its profile and closes its debug port. The existing5173 dev server remains available. The lab now declares an empty data favicon to remove an otherwise visible404; errors are not filtered out. Shipping entry/runtime hashes remain `index-DpfUv4Tu.js` / `match-runtime-CnTMkcLY.js`, with5343files and237 verified meshes. Logs and failure/interrupt receipts use ignored `artifacts/performance/browser-harness-*`.
