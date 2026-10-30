# Initial navigation and extended repair addendum

This addendum leaves the landed mesh, generated runtime profile and frame0 resolver proofs unchanged. New helpers live in `native-navigation-recovery.ts` and `native-flat-navigation-resolver-recovery.ts`; the small `native-navigation-recovery-profile.ts` binds fresh five-mesh scalar admission. `recovery-addendum.json` retains source bytes and the host fixtures.

## Initial query is not a nearest-point projection

The captured primary instance has keys0,5,6,13,14. Under the source frame0/region-mask0/navigationDC0 branch, the candidate order is0,5,6.13/14 have validForAll0 and are excluded by the zero region mask. Fresh typed reads confirm actual identity-copy B8/C0 transform branches for0,5,6. Their used headers compare equal at the read endpoints except permitted reference counts; key0's historical208-byte header also remains byte-identical.

For both endpoints within±100000raw X/Z,5/6's bounds near±150000 reject them. Key0's inclusive bounds are X/Z[-59858,59158]. At least one endpoint must pass these bounds before querying key0. Four native negative controls demonstrate that invoking the segment leaf directly can find an intersection even when the full initial candidate query rejects both endpoints; the wrapper preserves that gate.

For an eligible key0 candidate,35b42bc first queries the source grid point node. Only on a miss does3df4dd8 traverse grid cells along the requested segment. It visits each eligible triangle once and chooses the strict-nearest intersection inside each cell, preserving source candidate/edge order on ties. It stops at the first cell with a result. The output is a node and entry-edge hint. It does not replace the current position with the intersection or a nearest point.

The helpers match332 whole native segment queries and336 whole five-mesh initial queries.84 segment fixtures start where the point query returns no node.27 successful unadmitted entries then execute23878c0 with the actual returned hint.25 fit the port's6000raw per-component step domain and match XYZ, state and contact exactly; two large requests remain explicitly outside the chosen port domain. Stateful wall motion can differ substantially from the requested endpoint, so these results must not be renamed a Flash/teleport projection.

`nativeCurrentArenaInitialNode` returns `point`, `segment`, `none` or `unsupported`. `nativeFlatNavResolveFromPointOrSegment` uses that admitted node/hint and prepared MoveDirectionState. It keeps `none` as a caller decision rather than inventing a position projection. The separate source no-node nav stage is documented below.

## Repair beyond the central four raw units

4347540 scans X offsets in the outer loop and Z offsets in the inner loop. After the existing±1 and±4 searches fail,2385f04 searches an ordered outer ring. For inner4/outer8 its four rectangles are:

1. X[-8,-5], Z[-8,4]
2. X[-4,8], Z[-8,-5]
3. X[5,8], Z[-4,8]
4. X[-8,4], Z[5,8]

The helper preserves that order and the original Y value.1089 native ring fixtures match, including590 where a separately native-replayed central±4 search fails and the ring succeeds. The recovery-capable resolver inserts this stage after the historical central searches. Its656 historical regression cases remain exact.

The final rational edge-nudge branch after ring failure,23877a0..23878bc, remains unported and returns `unsupported`. This addendum does not claim every recovery branch or arbitrary frame/mesh combination.

## A no-node navigation result has a narrower meaning

Twenty whole2384060 no-node fixtures copy the current tagged position and set result+35 to1. Other caller-owned result bytes remain untouched. MoveDirectionState remains unchanged: its contact clear/resolve/end operations are in the successful-node branch.

That proves the navigation substage's output. Later physical height, pose commit, extra-limit handling and the producer that initially chooses a Flash destination remain separate. It is not a universal whole-Game standstill claim, and this addendum makes no Game or input changes.

## Replay and integration boundary

Run the scene addendum generator, then the proof generator:

```
python tools/extraction/build_native_navigation_recovery_scene.py
python tools/extraction/build_native_navigation_recovery_addendum.py --replay
node --test tests/native-navigation-recovery.test.mjs tests/native-flat-navigation-resolver.test.mjs
```

The new resolver still accepts prepared state. Command updates happen separately under the caller's input-request policy. Its ordinary source scope is captured frame0/key0/self-link data, mask129, region0, unchanged requestedY, and horizontal step components at most6000raw. Layer129 remains an include mask, not radius. No current native query or universal plain-PvP installation is claimed.

The oracle executes captured instructions only in isolated host Unicorn memory. Typed world/navigation providers and scratch-vector/set storage are host models containing the captured values. No target function, hook, process write or UI gesture was used. The fresh header snapshot followed NativeAudio's movement and visually observed dummy cleanup; it is not an actor-list-zero observation.

The historical adjacency second words remain uninterpreted auxiliary data. Prepared-path A* cost semantics and bot request admission are not established by this recovery work.
