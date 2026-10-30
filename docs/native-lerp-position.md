# Selected display actor and Lerp position arithmetic

This isolated milestone adds `public/reference/native-combat/lerp-position.json` (SHA256 `a0c58f3dc00612fe169b96455252a1f862668053178ee05c35cb6d8c92443c3f`) and `src/native-lerp-position.ts`. The earlier frame, display-delta and display-phase proofs remain unchanged. No Game/main/renderer integration is admitted by this file.

Fresh passive captures BN/BO/BQ/BR bind the selected inline root280 wrapper's adapter at root2b0. Its actual virtual68 is370ed20, which returns the WorldRef at adapter38. The pointed World706ebfbce8 has matching generation1 and the LerpWorld phase slots118→35c97ec and120→35ca3f4. The existing registered-class/factory proof independently identifies this selected World as Physics::LerpWorld.

The fast list has9 records, stride32, with an Entity pointer at record8. These are the exact fields consumed by35ca1b4; this capture did not search arbitrary memory or enumerate the38 slow entries. Source display-packet producer3f398fc copies Entity100 into the packet actorID. The generation-validated host logical Entity6ee8a963f8 has actorID2124, which uniquely matches fast row5's display Entity706ebcde88, generation2120.

That display Entity uses mode28=0 and an inline primary handle at30. It resolves Transform706ebb22f0, generation2136; the transform's owner handle returns the same display Entity. The host logical hero uses a separate indexed primary. This is a positive actor identity join rather than assuming that the logical transform is itself rendered.

The actual installed display-transform method table is runtime allocated. Its relevant offsets are:

| Actual virtual offset | Retained source |
| --- | --- |
|100 |389c74c, initialization |
|108 |389d040, selective position/rotation/offset update |
|130 |389cadc, ordinary position setter |
|138 |389cbb4, tagged position setter |
|198 |389d4e0, direct target140 publication |
|1c0 |389d0ac, a distinct position prediction/preparation method |
|1f0 |389df28, displayed position getter |

The captured108 body forwards unsuppressed position updates through slot4b52970 to389d89c. The earlier immutable phase proof established component flag aggregation before this virtual call; this capture does not observe those current suppression results. A provisional attribution from the static table to offset1c0 was rejected: actual1c0 is389d0ac, while the direct target copier is actual198. The new proof uses the actual installed table, not that incorrect offset inference.

The current base getter389aa50→389aa8c returns a point through Transform60. Target140 is another pointer, not an inline vector. Both observed14-byte points contain `(-16119,0,-15768)` with coordinate tag0 and normalized flag1. The observed rateAC is3907, rate18c is FP32 approximately0.257, and integer190 is20. Owner E7 andF3 are both0. Fresh loaded constants bind coordinate scale to FP32 bits3a83126f (0.0010000000474974513) and inverse scale to1000. The equal points describe a paused state; they are not an active interpolation trace.

Original389d89c is a speed-based position leaf with separate policies:

- Equal positions return without a write.
- X/Z distance is computed in scaled FP32 coordinates, including an original fused multiply-add and square root. Distance strictly greater than FP32(rate18c×integer190) takes the snap setter. Otherwise a separate signed world-ratio comparison can also request snapping.
- The non-snap path asks the actual context virtualC8 using that distance and the transform owner handle. A false result holds the position.
- Movement distance uses signed32 wrapped `speedAC×delta`, truncating division by1000, signed-to-FP32 conversion and the coordinate scale. If it covers the X/Z distance, the candidate is the target. Otherwise FP32 division and fused multiply-add interpolate all three candidate coordinates. Conversion back to raw counts uses inverse scale and native half-away-from-zero rounding with FP32 half additions.
- Owner F3 preserves the calculated candidateY. Otherwise E7 invokes the separate height resolver. If both are false, candidateY becomes targetY. This vertical policy must not be replaced by an assumed ground plane or unconditional three-dimensional interpolation.

For prepared normalized inputs at speed3850 and target1000 raw counts away,16ms produces61 raw counts and66ms produces254. These are original leaf fixtures, not a claim about the currently captured rate3907 or native display cadence. The helper matches129 whole original executions, including thresholds, signed product wrap, zero delta, long steps, negative coordinates, world-ratio/context gates, ownerY branches and110 deterministic varied geometries. Three cases use the observed configuration; two deliberately change the target as prepared counterfactuals. Only the equal current/target case describes the captured pose.

The whole displayed getter389df28 obtains the base point and an offset from the separate C0 object. For normalized vectors in the same coordinate space it **subtracts** that offset, with signed32 wrap. Four whole original getter fixtures cover the subtraction and wrapping. The current offset producer/state has not been captured or reconstructed; a caller must supply the resolved offset. Zero and addition are not defaults.

The conditional source callback222cb04 takes an Entity handle and tagged point, selects its inline or indexed primary using the same source property route, calls virtual198, and mirrors the point into optional generation-valid EntityC8 component6c. Nine whole original compositions execute that callback through the real389d4e0 leaf for inline/indexed0/indexed1 primaries and absent/invalid/valid optional components; no downstream callback is stubbed. Source222bbe0 modefield38==3 can choose this callback through4a429c8. Its actual registered caller and invocation in the logical-to-display replay path remain unbound. Supplying the captured display Entity is therefore a conditional composition, not an observed native replay.

Actual virtual198→389d4e0 copies XYZ plus the two tag bytes through the target140 pointer. Three whole original publication fixtures establish this14-byte store without changing the pointer. They do not close which logical-world replay operation calls that method for actor2124, nor the preceding ID/generation matching and dirty-state lifecycle. This upstream installer remains an explicit gap. Current equality of logical/display points is not a substitute for that source call chain. Other setter methods130/138 and prediction method1c0 are not silently aliased to the direct target copier.

`nativeLerpPositionPrepared(input, true)` accepts current/target raw integer vectors, delta, actual rate/scale fields and explicit world-ratio/context/owner-height results. The final admission requires normalized vectors in one resolved coordinate space and the stated original leaf inputs. It returns the source branch, optional position write, distance and named provider/store events. Unused providers may remain null only when an earlier equality/snap branch genuinely bypasses them. Unknown required context or height results fail explicitly.

`nativeLerpDisplayedPositionPrepared(base, offset, true)` provides only the normalized same-space subtraction. Cross-cell conversions, tagged-vector resolution, actual offset evolution, current component suppression, world-service/TLS selection, geometry/height lookup, position notifications, rotation and native display invocation schedule remain separate providers. Neither helper generates a generic interpolation alpha or binds a native trajectory/GPU draw.

The guarded runtime receipts preserve the full maps changes outside the used ranges: BR mapsEqual=false, while used mappings, typed references and source endpoints are stable. Runtime objects were read sequentially, not atomically. The native owner performed no UI change during these captures. Original-code fixtures execute offline Unicorn only, with explicit getter/context/height/commit callbacks; no native code invocation, hook or write occurred.

Nine focused tests authenticate the new proof, source ranges, current installed method/identity receipts and immutable dependencies, and compare the bounded helpers with all original results. Reproduce with `tools/extraction/build_native_lerp_position.py` and `node --test tests/native-lerp-position.test.mjs`. Production TypeScript may be changing concurrently in parent integration; this milestone's isolated helper/profile compile independently.
