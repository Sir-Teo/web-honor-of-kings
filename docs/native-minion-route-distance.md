# Minion pursuit distance from the route

The native route-distance consumer and its waypoint side effects now execute together in477 offline cases. The small `native-route-distance.ts` helper matches the projection and integer distance arithmetic. Persistent Game targets and BT scheduling are still being integrated; this checkpoint does not change the live bot's selection policy.

The subsequent [Attack_Path integration](native-minion-attack-path-gameplay.md) imports this helper into normal Game pursuit/leash decisions, with current-waypoint advancement preceding segment selection. Its source-bound host measurements and Game regressions cover that later runtime use; the source-only evidence below retains its original checkpoint scope.

## The selected segment can change during the query

Both authored lane trees call `GetDistanceByRouteWay()`. The source CRC/registration block selects0x373915c→0x2d0a5a4. This complete wrapper first calls the existing current-waypoint getter, which can advance up to two nodes. It then asks controller0x3593c68 for the previous point through the original finite previous-node lookup0x2cb7e3c. The selected segment uses the resulting index, rather than the index before this call. At index0, no finite previous node exists and the getter falls back to the cached current goal.

For route points `(0,0,0)`, `(10000,0,0)`, `(10000,0,10000)` and actor position `(10000,0,200)`, the query advances from index0 to2 first. Its new segment contains the actor and distance is0. Measuring against the old first segment would incorrectly return200. The original handle/reference-count changes agree with the450 preceding waypoint fixtures, whose checked-in ledger remains byte-identical.

## XZ projection and XYZ distance

Source0x43510ec computes the projection fraction from signed32 XZ differences and signed64 dot/squared terms. Source0x4350ff0 clamps nonpositive numerator to the previous endpoint and numerator at/above denominator to the current endpoint. For an interior fraction, it interpolates all three coordinates with signed nearest rounding applied to each displacement from the previous endpoint. Reversing a half-unit segment can therefore round to a different integer point; rounding the final absolute coordinate would change the source result.

Y does not choose the fraction, but Y does contribute to the final distance. A segment with identical XZ and different Y selects the previous endpoint. It does not become an ordinary nearest-point3D vertical segment.

The wrapper subtracts projected XYZ, sums signed64 squares and calls the existing integer floor-square-root consumer0x434f9f0. The helper reuses that implementation and preserves source32/64-bit wrapping with BigInt. The final native int32 result also retains nonphysical overflow cases. No fast-path or performance improvement is claimed; relevant cost must be measured when this enters the live decision path.

The fraction helper reads singleton0x4bf8158+8 before replacing that denominator for a nonzero XZ segment. When XZ is zero, numerator0 selects the previous endpoint before using the denominator. Fixtures vary the prepared default across0/1/−1/INT64_MAX with identical outcomes. This establishes independence for the represented path without claiming the current singleton's contents.

## Pursuit boundary

The XML's `Greater10000` compares the integer floor result. Exactly10000 survives. Even a Euclidean distance slightly greater than10000 can floor to10000: perpendicular components `(10000,141)` produce10000, while `(10000,142)` produce10001. Replacing this with squared distance greater than100000000 would abandon some targets too early.

The [target-consumer checkpoint](native-minion-targets-source.md) separately proves normal target admission, category replacement and current-ID fallback. The subsequent [decision-clock checkpoint](native-minion-bt-clock.md) joinsD8's completed-step increment and the later0x2d1cf30 conditional105 reset/E4 commit. Persistent target state still needs the authored route/pursuit transitions and actual BT visit/resumption rules. The outer configured period and node visitation do not become an every-third-rendered-frame timer.

## Evidence and development checks

`public/reference/native-minion-behavior/route-distance.json` retains original code, the method binding/dispatch,477 whole original executions and explicit limits. Cases reuse all450 waypoint inputs and add exact pursuit boundaries, integer rounding, a two-node corner transition, start/final goals, zero-XZ segments and signed-overflow controls. The original current/next/previous getters, base-speed decode, default-arrival getter, projection/fraction and square root execute. Profiling and the actor packed-position producer are declared stubs; route/cache objects are prepared finite generation7 inputs in common cell0. Current factory installation, looping routes, cross-cell transforms and runtime overrides remain separate.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_route_distance.py`. It reuses unchanged output. The preceding waypoint authoring also reports450 fixtures with zero writes. Normal dev/build commands need only the checked-in records and source helper, not the native authoring environment. Five regressions exercise source integrity, every native arithmetic outcome, projection/rounding distinctions, the floor-distance boundary and the required waypoint order. The17 focused distance/waypoint/target-source checks, routine smoke/TypeScript checks and all3,072 tests pass. The Pages build and237 packed meshes verify, retaining JavaScript entry `index-CKijWLPA.js`. The helper is not yet imported by Game; the additional598,099-byte reference ledger brings delivery artifacts to5313 files/764,429,372 bytes. This does not change browser gameplay or claim a phone-performance improvement.
