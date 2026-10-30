# Browser integration of the selected native frame clock

The default match now uses `BrowserNativeFrameClock` instead of advancing gameplay once per requestAnimationFrame delta. Rendering remains on rAF. The selected source profile is the observed SoloPVP16 worker: input/simulation66ms, speed1/1, received-frame sentinel2147483647, batch limit100/divisor4, deferred phase enabled, outer state2/root315zero and root321/322zero. This is a version-bound profile choice, not a claim about every mode or future configuration.

## Source and runtime evidence

`frame-synchr-schedule.json` authenticates original configure, scheduler, counter, logic/micro and consumer-order instructions. `frame-synchr-outer.json` adds the current selected worker/export/wrapper route, active stepping and original run-transition/rebase instructions. Both named source outer producers select the wall-paced route. Fresh guarded state2 selects no catch-up adjustment. The zero root flags select forceImmediate=false.

Ten sequential active reads show completed count272182→272187, logical time+330ms, input/step/lastDelta66, speed1/1 and the received sentinel throughout. Their unknown observation-point span is264.200666..327.565417ms. These read windows do not establish exact tick instants or native render frequency. Native pause was restored and verified; the historical p75 action retired during that observation.

With the sentinel, the selected wall scheduler admits at most one frame per outer call after the66ms threshold. It preserves backlog instead of losing time through the previous browser40ms cap. At the selected lag boundary it can defer the Actor phase until the next outer call. The next scheduler call flushes pending work first. A Run transition also flushes before changing the running bit, then rebases the origin. At rate1/1 the new origin is current timestamp minus logical time, so pausing creates no catch-up backlog on resume.

The browser supplies floored integer performance timestamps, starts counters at0 and invokes the outer adapter from rAF. Those replace the native clock service, initial state and worker invocation cadence. In a long stall the native worker can retry faster than rAF; that difference remains explicit. Configuration/selector/rate changes are not followed dynamically by this frozen profile.

## Game phases

`Game.updateNativeLogic` receives the complete configured delta and advances the current Action composition before the chosen browser world/BattleLogic work. `Game.updateNativeActors` receives that pending delta afterward, either immediately or on a later outer call. It may finish one pending phase while the browser is paused. Interleaving another logical frame before the pending Actor phase or supplying a mismatched delta is rejected.

This named-consumer order follows the captured contextD74=false: ActionManager before BattleLogic in the logic phase, then ActorManager in the microphase. It does not prove a complete mapping of every existing browser timer, AI/input/controller/birth callback to its native consumer. Those component mappings remain reconstruction work. The old `Game.update` arbitrary-delta entry remains a historical CPU-fixture seam; the default browser no longer calls it.

Arthur passive delivery now occurs in the Actor phase, separately from its Action manager. A newly delivered non-immediate root waits for the next Action pass, and immediate children receive that complete logical frame. The delivery/action populations retain the earlier explicit browser death/revival and prepared HP policies. A66ms update at prepared rate11400/10000 advances the charged root to75ms, matching native per-update integer arithmetic rather than summing several independently truncated render-frame deltas.

## Presentation and remaining fidelity

Animation receives a separate rAF presentation delta and freezes when the match is paused. Movement sampling must retain walking/dash state across the other phase, so a stationary logic sample cannot clear an Actor-produced Run state. This is a browser presentation rule; native display-world delta, logical-to-display target installation and LerpTransform remain separate source obligations. No generic interpolation alpha or native animation cadence is inferred from Frame58.

Physical positions currently render the latest completed simulation values. Native display-position interpolation/extrapolation, complete camera follow, full control/command birth ordering, changing modes/rates, final HP/damage pipeline and ultimate Game integration remain incomplete. The new isolated Move9 and result-dependent distance10/Tick14 helpers are prepared for that next combat integration; they have not replaced the remaining ultimate proxy.

The [validation record](native-browser-frame-clock-validation.json) binds the final build, all1,764 passing tests, source proofs, direct Game regressions, browser receipts and screenshot. Built-preview play records405logical/405Actor phases,66ms last delta, stable paused counters, playerSpell1/root660ms and no captured warnings/errors. Aggregate combat/passive counts includeAI. The prior protected-motion/passive report is historical: its actor-before-action browser phase and unbound selected clock statements are superseded here, while its remaining physical/provider/HP limitations still apply. Full core gameplay fidelity remains unfulfilled.

The new isolated [display-delta proof](native-display-delta.md) reproduces the separate native timestamp/FP32-scale/fractional-carry arithmetic. Current paused scale0/fallback33/overridefalse are observed separately from the logic rational1/1. It has not been substituted for the browser presentation clock: active scale/adapter/World and actor replay targets remain unbound, and displaydelta is not an interpolation alpha.

The later [Arthur ultimate integration](native-browser-arthur-ultimate.md) supersedes this checkpoint’s absent-ultimate statements. The frame-clock report remains an immutable historical validation of its own build.
