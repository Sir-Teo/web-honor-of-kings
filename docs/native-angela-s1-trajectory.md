# Angela S1 local movement window

The original five child programs all start their ordinary movement event at **child action time200**, with length658 and end858. At the original extraction checkpoint, the browser used an8/30second release proxy (266.7ms), which did not match this authored activation threshold. This proof supports the local event threshold; it does not yet establish measured cast-to-motion latency or convert the native velocity into browser speed.

All five root SpawnBulletTick records start at0. Each child creates object2 at its local time0 for declared length1000, then starts MoveBulletDuration at200. Both movement branches use MoveType1, reference `_TargetPos`, acceleration20000, bMoveRotate=false and explicit bReachDestStop=false. The branch source velocities are13000 and17000; their exact condition lists and differing flags are retained without guessing which runtime buff state wins.

| Child | Raw authored spawn translation |
| --- | --- |
| S1B1 | (0,1000,−2000) |
| S1B2 | (1000,1000,−2000) |
| S1B3 | (2000,1000,−2000) |
| S1B4 | (−1000,1000,−2000) |
| S1B5 | (−2000,1000,−2000) |

These are source translation offsets. Their world-space meaning still depends on the native spawn parent/object-space, rotation and scaling consumers. The source records contain no five orbit angles.

The registered MoveBulletDuration factory reaches constructor2eff3b8 and vtable47613b0. Actual virtual update follows4ae05a0→2eff2a4→4ae0258→2ef4560. That component receives event-relative action time, computes current−previous and forwards the actual elapsed integer delta into4ae0238→2ef2b2c. Existing event-runner evidence binds serialized start to runtime start and passes current−start, closing the selected200 activation threshold in the same integer action-time domain. Action speed/pause, child queuing and late-frame overshoot remain relevant.

The selected explicit false property46 maps to native141. The ordinary full-template worker reads it and bypasses its guarded destination-reached subpath. That flag alone does not set total projectile lifetime. Object1000, movement658 and hit-window700 are different event durations; the separate hero-hit StopTrack proof also applies.

Each SetCollisionTick configures raw type0, center(0,0,−500), Size(1500,8000,1500), Radius1500. These do not yet establish final sphere/capsule geometry, radius10, world scaling or swept collision. The event's type0 must not be conflated with the unrelated ActorInfo enum Sphere2. Native velocity/acceleration integration, spawn coordinate transformation and SetCollisionTick receiver remain exact next gaps in the ledger.

The complete source records, registered schemas, native factory/update receipts and next function seeds are in [angela-s1-trajectory.json](../public/reference/native-combat/angela-s1-trajectory.json). Regenerate with `tools/extraction/build_native_angela_trajectory.py`; validate with `node --test tests/native-angela-trajectory.test.mjs`. No native cast was observed or triggered; no Game code changed.

## Subsequent integration

The current ordinary Game adapter uses the separately proved spawn, destination, integer movement, event and hit-clock helpers. The old release/orbit S1 proxy is removed. Known configured sphere/box inputs are consumed under explicit practice policies; installed native shapes, full3D fallback and native enumeration remain separate. `docs/native-angela-combat-integration.md` records the current implementation and qualifications. The original extraction ledger stays unchanged as historical evidence. A later actual native cast is retained in `docs/native-angela-first-cast-observation.json`; it does not establish isolated damage or synchronized movement latency.
