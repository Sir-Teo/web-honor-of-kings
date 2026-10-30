# Hou Yi16930: first flight stage

The immutable proof is `public/reference/native-combat/hou-yi-16930-flight.json`, SHA256 `b485cfe1be92624f1f1448e8296ca299215eb9d0234f90f353f8626241933d1d`. This is a conditional gameplay stage for a future adapter; it does not change Game or complete the ultimate.

Root U1 key0f72e931bd67af13 is authored1200ms. Track12 authors SpawnBullet at300ms, requesting U1B1 key9cef8032ce9a85d0, authored12500ms. The original Tick runner waits at exactly300 and enters after a strict crossing. Actual root action rate, clamped clock and invocation are caller inputs;300 is not an input-to-projectile wall delay.

The root omits SpawnBullet's bAgeImmeExcute. The separately authenticated common constructor sets template165=false, carried through request13 into child context60. The common initializer can still request synchronous Action.Update when actual level-contextD72 is true; it supplies the complete FrameSynchr58 input, not the root overshoot. When false, a fresh child created inside the running ActionManager snapshot first receives a normal update in the next manager pass. Requested Action.Update input and effective child-local clock remain distinct. The startup helper requires actual gate/frame/snapshot admissions rather than choosing an override from this source descriptor.

U1B1's source order is:

1. Track1 enters SpawnObject for actor2, space0, translation(0,0,500), window0..12000.
2. Track2 requests collision type0/Box1 on actor2, local center(0,0,−500), size(3500,8000,3500).
3. Track3 runs full-layout MoveBulletDuration, target2, MoveType2, distance400000, velocity17500, window0..11946.
4. Track4 independently queries hits and publishes its actual result. It is not BulletTrigger's movement/query/movement midpoint wrapper.
5. Under track4=true, track8 births actor3 in current space2 at offset(0,1200,0), then9 sets radius3500, then11 runs the area query requesting169300 followed by169310.
6. Conditional StopTracks12/13/14 target the original spawn1, movement3 and hit4. Tracks15/16 stop presentation5/6. Track17 has an omitted trackId whose constructor default is not established here; it is not assigned0, all tracks or child destruction. Track19 targets18.

Conditional tracks have their own fresh local clocks and actual birth providers. Neither `childAge−impactAge` nor an automatic area hit is admitted. The original cleanup path and ActorManager phase remain separate from StopTrack's request. The explicit order places area birth/collision/query before the configured original-flight stops.

The movement class is joined to this asset by its event type hash and native property schema, not by borrowing Angela's initialization. Original constructor288f0f0 directly clears acceleration, gravity, speed cap and direction-switch bytes, sets moveRotate130 and ReachDestStop141, and clears confused-completion override158. A bounded original store fixture corroborates those fields while deliberately excluding unrelated initializer literals. This source omits bBulletUseDir133, so its default is **false**; Angela S2 pool explicitly sets that property true. Under all the other unchanged omitted switches, the false branch reaches2ef5f24 and uses the current **source actor physical forward** at movement entry. `_BulletUseDir`, pointer aim, the projectile render direction and an earlier cast snapshot are not substitutes.

The helper requires physical spawn position and that actually resolved source forward after event entry. Effective distance and velocity must remain400000/17500 after source property/distance processing. With zero gravity, destinationY is current physicalY. Native integer4334f84 rescales direction to400000, and the component stores fixed e8=destination−current. Actual space/cell conversion, context overrides and receiver acceptance remain providers.

Full-layout wrapper2eff2a4 calls the shared component once. Eligible updates subtract previous relative time228 from actual event-relative time and call the movement core. The ordinary scalar is `trunc(wrap32(17500×delta)/1000)`. ReachDestStop compares its square inclusively against remaining X/Z distance. Before arrival, original integer direction rescaling adds a displacement; arrival submits the exact destination, accounts floor square root of remaining X/Z distance and sets full-layout completion under the unchanged no-deferred branch. This completion does not delete the child or automatically suppress the later independent hit query.

The event updates through11946 inclusive. Crossing the end leaves without a forced final movement step; SpawnObject12000 and child12500 have independent extents. A prepared cardinal motion through11946 travels209055 raw counts, short of its configured400000 destination. The authored window therefore must not be replaced with a guessed22900ms travel-to-range lifetime. Native map/collision/receiver/observer/external stops can shorten it and remain explicit.

The seven track4 windows request these configured controls before169320:

| Child window | First combine | Configured row duration |
| --- | --- | --- |
|0..250 |169390 |750 |
|250..500 |169391 |1000 |
|500..750 |169392 |1500 |
|750..1000 |169393 |2000 |
|1000..1250 |169394 |2500 |
|1250..1500 |169395 |3000 |
|1500..12000 |169396 |3500 |

The admitted Duration boundary uses strict start crossing and an inclusive end: at250 the earlier event is eligible; the following event first becomes eligible after250. Actual entered-event selection/lifetime is still a driver admission. These are time bins, not travel/700. All seven rows request U1E9, authored2000, with immediate flag1. Its conditional ForbidAbility event requests move, skill and move-rotation restrictions. Target filtering, control duration modifiers, rescaling, initialization delta, interruption/stacking and final controller timing are separate from these configured row values.

Flight query properties specify candidate budget1, per-target count limit1 and monster/monster-shield/organ filtering. The authenticated generic Duration constructor supplies omitted global interval66 and per-target interval30. Area track11 explicitly supplies interval1000, per-target1000, budget32, count1 and organ filtering. Whole original normal-clock fixtures corroborate first eligible worker invocation, accumulated elapsed, at-most-one subtraction/query per normal call and unchanged clock when eligibility is denied. Enter/leave, actual fresh per-event lifecycle, per-target histories, broad/narrow phase, candidate ordering and controller publication remain providers.

`src/native-hou-yi-16930-flight.ts` exports:

- `nativeHouYi16930ReleasePrepared` and `nativeHouYi16930ChildStartupPrepared` for the guarded source release/startup boundary.
- `prepareNativeHouYi16930Motion` and `advanceNativeHouYi16930Motion` for the admitted full-layout physical motion and event boundary.
- `nativeHouYi16930FlightWindowPrepared` for configured ordered combine/bin lookup under actual Duration-driver admission.
- `createNativeHouYi16930QueryClock` / `advanceNativeHouYi16930QueryClock` for an actual entered component's independent normal cadence.
- Query request/publication/provider types and `evaluateNativeHouYi16930QueryPrepared`. The provider supplies actual ordered accepted IDs and actual published track result after resolving geometry/history/controller policies. Null is unsupported, never an automatic no-hit. No implicit nearest target or collision from configured shape alone is admitted.

Twenty-seven executions of the original full-layout core/wrapper use these17500 fields and400000 destinations, including cardinal/diagonal motion, truncation, near arrival and multiple calls. The fixture preserves original scalar, integer scaling, reach, accounting and completion code; physical/observer/environment endpoints are explicit prepared providers. Five original Tick runner fixtures and two original normal-query sequences corroborate their separate clock boundaries. Nine focused tests pass and the isolated TypeScript helper compiles. Reproduce with `tools/extraction/build_native_hou_yi_16930_flight.py`.

The next source stages are169300 damage growth/extra physical-attack contribution,169310 slow consumption, final control-duration/receiver policy, the omitted StopTrack17 default and a full admitted conditional burst/lifecycle compositor. Original package and executable evidence were read locally. No native UI, target calls, hooks or writes were used; earlier immutable proofs remain unchanged.
