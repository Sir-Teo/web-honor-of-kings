# Minion route waypoints

All31 configured lane-unit keys now choose their next finite-route goal with the recovered native waypoint rules. This replaces their fixed70-unit display-distance test. The ordinary native calculation uses raw XZ segment progress, half the movement base speed, and a later cached-goal arrival test. It can consume up to two nodes in one call. The last goal remains selected, and movement-blocked actors do not consume a waypoint through the Game adapter.

The implementation adds a small pure arithmetic helper and uses the existing coordinate and movement adapters. It performs a bounded number of squared-distance comparisons, without a route scan, square root, runtime proof import or new dependency. Unknown minions and generic hero routes retain their preceding strategy. No CPU or physical-phone speed improvement is claimed.

## Two ordered tests

With current goalC, next goalN and actor positionP, the first stage advances when any of these strict comparisons holds:

- `distanceXZ(P,N)² < distanceXZ(C,N)²`
- `distanceXZ(P,N)² < distanceXZ(P,C)²`
- `distanceXZ(P,C)² < truncTowardZero(baseSpeed/2)²`

The later stage measures distance to the goal selected by that first stage. If it is within the inclusive default arrival threshold, it advances once more when a next node exists. The source constructor default is99999 raw units squared. This ordering matters: an actor already at N can consume C and N in one call. Several very close nodes still consume at most two per call. Y is absent from this common-frame decision.

At base speed3000, an actor1500 raw units behind C does not pass the half-speed comparison;1499 does. Segment/candidate-distance comparisons have their own strict boundaries. The default arrival test is inclusive, verified separately with a prepared250000 threshold at exactly500 raw units. The movement input is PlayerMovement's decoded baseC0. It is separate from physical radius and linked/effective movementC4.

## Original execution and inputs

Both authored lane trees call `IsCurWaypointValid()` and `GetRouteCurWaypointPos()` in their no-target movement branch after CanMove. Length-appended CRC/registration joins bind the getter wrapper0x3739124 to0x4acecc8→0x2d09c58, which selects controller0x4b2aa30→0x3592f28 with its default range argument0. The complete original wrapper/getters execute with the original finite next-node lookup0x2cb7c18, base-speed getter0x3802584/ROR13 decoder0x40d46cc and waypoint-validity getter0x3593d24.

The native controller reads current handle210, cached goal228, route vector40/count5c and node index30. Original code updates handles and reference counts across both advancement stages. Fixtures prepare valid generation7 handles, finite loop flagfalse and a cache initially matching the current node. Profiling and the actor's same-cell packed-position producer are the two call stubs. Full movement request/abort ownership and behavior-tree scheduling are outside this kernel.

The default-arrival getter0x379f544 uses a cached object constructed through descriptor0x4a02f80→0x4323600. Its original constructor prefix copies the previously captured16-byte literal at0x102c760 into fields0..0f. That capture contains `(99999,1000,200,...)`; the first word supplies this arrival comparison. The prefix replay verifies the complete first16 bytes, with unrelated prefix literals explicitly prepared as zeroes. Current singleton overrides are not observed. Game supplies this constructor default under its ordinary profile.

`public/reference/native-minion-behavior/waypoints.json` retains all original code bytes, source dispatch and method joins, literal receipt,450 fixtures and limits. Cases cover speeds0/1/1200/2899/2900/2901/3000/4149/4150/4151/−3001, strict/inclusive boundaries, eight segment orientations, elevated points, all six authored routes, identical points, final goals and two-node advancement. The small-speed and custom-default cases test the getter kernel independently of Game's ordinary1200 movement-speed floor.

Reproduce source authoring with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_waypoints.py`. Identical proof output is reused. The code image remains SHA256 `6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40`; the relocation carrier remains `faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea`. Normal development needs only checked-in files; native extraction is authoring-only.

## Game scope and validation

Seven regressions check source/literal integrity, all450 original outcomes against the bounded helper, separate comparison boundaries, all31 Game attackers, ordered two-node consumption, final/empty routes, movement blocking, legacy fallbacks and seeded world replay. `npm run test:game -- minion-waypoint minion-line minion-nearest minion-approach minion-basic-lab` passes40 checks. Smoke/TypeScript checks, all3,058 tests, the Pages production build and237-mesh verification pass.

An equivalent33-paired-frame corner route compares committed `e5f9952fe787d60ee29b84118ce48b1a25de7c0f` with current Game, using the same wizard and4150 base speed. Starting4000 raw units before a turn, the preceding display radius immediately chooses the following goal and begins moving diagonally. Current Game keeps the turn as its goal first. At frame7 the preceding source has moved1771 raw units along the next segment's X direction; the corrected source has kept its initial X and moved toward the turn. The old/new goal indices at frame33 are2/1. This tests prepared Game movement under the recovered waypoint rules, without claiming a paired native trajectory or speed improvement. Runner and receipts use `artifacts/performance/minion-waypoint-comparison.*`.

Three unmodified180-second/seed42 worlds complete2728 paired frames each. Arthur/Angela/Hou Yi worlds retain84/83/82 actors, accept1454/1500/1463 minion roots, release1412/1460/1429 attacks, record923/968/976 impacts and apply1248/1317/1275 scoped hurt requests. Changed routes alter those battle workloads; host timings do not establish a performance improvement. `artifacts/performance/minion-waypoint-simulations.*` retains the receipts. The preceding actual-browser minion-AI lab recipe still matches through the CLI because that controlled source has no assigned route.

Game admits bounded battlefield integers whose squared values remain exact in Number. Its existing source-to-display bridge, integer input rounding, finite route arrays and ordinary movement-base profile supply this adapter's inputs. Cross-cell transforms, pooled route/cache installation, looping routes, native route reassignment, linked-speed overrides, current arrival-default overrides, complete CanMove admission and exact native BT visitation remain separate. Route-finished flag525 is recorded by the original fixtures and is not a new Game state field. Current target retention/replacement and the siege category selector remain open.

The built Pages match reaches535 paired frames around35 seconds with91 accepted minion roots,83 releases,38 impacts and75 applied requests. Pause settles at536/536 with94/83/42/76; the complete minion receipt stays unchanged through the frozen observation and resume click. Continued play records118 accepted roots,111 releases,52 impacts and102 applied requests at logic560/Actor559 with66ms explicitly pending. This final observation is a phased-runtime sample rather than a completed paired-frame checkpoint. No page exceptions are observed in the attached interval.

REA evidence `ev_d04e432652bac011d5147c9359720d6d1ca1ebefcdc2b6fdfff0cb13af976822` retains every declared action, DOM receipt and final screenshot. Prior event-history coverage is incomplete because the browser was connected. Explicit metrics confirm actual viewport/client/scroll widths844, height and game buffers390. The inspected screenshot shows the battlefield and controls with minions mostly off-camera; the controlled corner comparison above establishes the movement-choice difference. Capture, receipts, screenshot and metrics use `artifacts/performance/minion-waypoint-browser-*` and `minion-waypoint-match.png`. The Pages artifact uses entry `index-CKijWLPA.js`,5311 files/763490451 bytes and237 verified packed meshes. The owned browser exited, its CDP listener closed, and its exact temporary profile was removed. These are desktop browser/layout checks, not physical-phone benchmarks.
