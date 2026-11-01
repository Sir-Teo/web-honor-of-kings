# Whirling Strike Action startup

Whirling Strike now starts its recovered root, spawned S2B0 child, independent S2E5 ring and S2E1 hurt on separate Action snapshots. Casting no longer creates a ring or starts Spell2 immediately. The root's first positive pass spawns the non-immediate child; the child's first positive pass requests Spell2 and self combine166250. The new ring waits for its next normal pass, and accepted166200 hurts wait for a later positive Action pass before applying HP damage.

With the selected unit-rate66ms Game schedule, stationary rank1 Arthur at physical attack100 gives this controlled trace:

| Logical time | Root | Child | Ring | Target HP |
| --- | --- | --- | --- | --- |
| Cast | 0 | Absent | Absent | 10000 |
| 66ms | Clamped30, ended | Created at0 | Absent | 10000 |
| 132ms | Ended | 66 | Created at0 | 10000 |
| 198ms | Ended | 132 | 66, accepted query | 10000 |
| 264ms | Ended | 198 | 132 | 9775 |

This is a prepared Game trace, not an observed native input-to-impact latency. Different logical deltas retain distinct local clocks and do not turn root overshoot into a child startup update.

## Source contracts and implementation

The unchanged [combat proof](../public/reference/native-combat/arthur-s2-combat.json) binds root30, child1000, ring5000, exact166250/166200 rows, the nominal physical amount and query/history/3D geometry kernels. Both rows have rule3/max1 and immediate execution0. The [lifecycle proof](../public/reference/native-combat/arthur-s2-lifecycle.json) binds ordinary16600 Spell2's looping950ms request, conditional Mecanim speed1 and the200ms abort-mask contribution. The [child schedule](../public/reference/native-combat/child-action-schedule.json) and [common Buff startup](../public/reference/native-combat/arthur-cross-family-order.json) distinguish fixed-snapshot normal updates from the separate D72/D73 synchronous initialization gates. The selected omitted SpawnBullet flag retains the shared constructorfalse default; Game chooses initialized D72/D73false and no later overwrite.

`BrowserArthurSpin` owns only root/child clocks and animation ownership. Game's existing ring helper retains the strict900ms per-target repeat gate,100ms query accumulator,3.5m configured3D region and clamped5000ms endpoint. A fresh registered ring requires positive Action entry; zero-delta calls cannot synthesize its first query. Already-active prepared duration fixtures retain their distinct zero-delta/backlog semantics. New hurts are queued by target with rule3 replacement across casters; they preserve captured target identity after movement. Game supplies current source amount/target armor at delivery as its explicit snapshot bridge, without proving the native snapshot producer/timestamp. Released damage can survive source death under the selected neutral receiver policy, while a replaced source/target life rejects stale work. The existing166130 mark/P5 chain remains separate and deferred.

Spell2 now uses a looping browser request at speed1, held through exact child950 and released on crossing. It is independent of the ring's five-second lifetime. An animation-sequence token prevents an older child from clearing a later skill or basic animation. The renderer returns to its ordinary movement/idle policy after an owned release. S2 adds no movement or general skill-cast lock: the source abort-mask contribution is reported independently and does not prove those effective native permissions.

The [conditional target reaction](native-arthur-spin-hit-reaction.md) now gives configured ordinary lane minions S2E1's separate500ms Action restriction and `Hit` request. Heroes and supported advanced jungle monsters remain outside that filter. The lab can select either a hero or a source-stat lane minion and reports the target's own control clock.

Inactive startup/hurt queues do no per-frame array/map rebuilding. Detailed cast/query histories remain explicit diagnostics. No new whole-Game source seal or runtime dependency was added.

## Reproduction and limits

Run `npm run test:game -- arthur-s2 arthur-marks-game`. Open `/tools/interaction/simulation-lab.html?scenario=arthur-s2` on the dev server, select rank1..6, cast, step, move the caster away/back and replay. The scene runs the actual public cast and all Game phases, with stationary actors, attack100, target armor0 and disabled AI/waves/regeneration. First packets at ranks1/3/6 are225/261/315. Its report separates root, child, ring, pending hurt, HP packets and animation; its map shows the following ring.

This integration reuses existing offline source evidence. It does not establish current native manager installation/order, live rates/flags, all controller/abort-mask consumers, Mecanim subtype/layer/crossfade, interruption arbitration, full S2E1 native controller/abort/animation consumers, complete hurt/permission/modifier hooks, native particles/audio or paired display parity. Ring owner-death cleanup, source/candidate order, nominal duration, configured geometry and final ordinary integer HP/armor remain explicit Game policies. The native shared manager includes additional families beyond this scoped scheduling model.

All2,845 tests passed, including twelve new startup/Game/animator/lab regressions. The30-test focused S2/mark set passed in0.37 seconds; the final Pages build and237-mesh verification passed. Final browser checks at actual390px observed the four-stage trace, rank1/6 packets225/315, no gain while the caster was outside range, independent animation expiry and matching move/return replays. A full-world60.06-second replay with75 actors also matched. There was no horizontal overflow or captured warning/error. Receipts and screenshot are `artifacts/performance/arthur-spin-browser.json` and `arthur-spin-lab-phone.png`; final stateful checks followed the generator-backed full suite. The browser checks use the graphics-free real Game lab; Three animation-loop/release behavior is covered separately by the animator regression. Physical-phone performance and native Mecanim/display parity are not measured here.
