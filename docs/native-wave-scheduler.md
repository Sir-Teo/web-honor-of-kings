# Native wave scheduler baseline

`src/native-wave-profile.ts` exports `NATIVE_WAVE_PROFILE[team][lane]`, `NATIVE_WAVE_UNITS[unitKey]`, `NATIVE_WAVE_TICKS_PER_SECOND`, and provenance. Each of the six selected scene regions has its ordered three-wave chain, source flags, native spawn anchor and ordered authored route points. Each wave preserves raw source timing and slot values, plus seconds derived from the millisecond tick convention. Slot variants refer to `cfgId:difficulty` unit keys. All 31 reachable configuration rows have an exact quality-slot4 root binding to one of 16 exported native templates, with canonical rig/material/animation assets and actual Dead duration. Quality4 remains the explicit browser choice.

The source fixture is scene `a52159d957e9f607`. Each camp starts with Top/Mid/Bot counts3/4/3 for8 repeats, then three units for11 repeats, then three units indefinitely (`repeatNum=0`). All source slot counts are1 in these chains, but the native iterator expands general positive counts. The final wave replaces the prior thrower model with its source-linked truck model. Camp and lane are joined through table/ActorInfo/root identities, never inferred from numeric model suffixes.

## Timing and repeat semantics

The native GameCore instruction snapshots are retained in `public/reference/native-entities/wave-scheduler/`, including byte hashes and bounded passive-read receipts. Static source-file text is selectively rewritten at load, so these claims use captured runtime instructions where needed. Capturing code did not invoke the scheduler or start gameplay.

* Wave reset (`0x2cc3060`) sets elapsed0 and repeat index1. Update (`0x2cc3150`) adds its integer delta and waits until elapsed is at least `startWaitTick`.
* The five-slot iterator (`0x40d3874`, `0x40d3908`) copies source slots at offsets0x4c/0x5c/0x6c/0x7c/0x8c, sums nonzero IDs' counts, and produces the configured IDs in slot order, count times. The wave update enqueues the full batch through `0x2cc080c`.
* After enqueueing, the wave records its current elapsed time and enters the pending-repeat state. A repeat waits until elapsed minus that recorded value is at least the region interval; the iterator then resets and the repeat index increments. The interval is measured from batch enqueue, not the last physical actor birth.
* Region interval getter (`0x367515c`) computes unsigned `(source interval × factor) /100`; the default factor is100 (`0x36750f0`). Dynamic changes remain possible.
* The native queue records delay0 for the first actor in a batch and `iSpawnInterval` for later actors. A nonpositive source interval falls back to global config getter `0x379f544`; its constructor `0x4323600` loads constant1000 at RVA0x102c764. This source constant was independently read from the live process. The global config instance itself was uninitialized in the current process snapshot, so an active selected override is not claimed.
* Queue update (`0x2cc0228`) subtracts delta from the front delay. Its readiness test (`0x2cc24f4`) requires delay≤0 and applies an additional per-frame/region throttle. Removing a front item does not carry its negative overshoot into the next positive delay. These are scheduled queue delays, not an observed spawn video.
* A finite wave returns state4 when its repeat index reaches the source limit. Region update (`0x3674a18`) then waits until its transition elapsed is **greater than** the region interval, creates the next wave, and passes the current delta to that wave. The next wave applies its own start wait. Frame rounding and this strict comparison can add a frame; continuous-time nominal schedules are not exact frame timestamps.

The named managed callbacks `SGC.OnSoldierWaveNext`/`OnSoldierWaveNextRepeat` call their fourth parameter `tickDur`. Their constructor puts that parameter in `SoldierWaveParam.NextDuration` at offset12. The countdown adds it directly to the current clock and divides remaining ticks by1000 before minute/second formatting. Native frame-rate code also computes1000/fps. These source joins establish millisecond duration units. The active native battle root is null in the captured process, so actual battle delta propagation and live selected scheduler branches were not observed.

Under the unmodified baseline and ignoring frame rounding, initial batch enqueue times are10,43,76,109,142,175,208,241 seconds. The following phase begins around274 seconds plus its own wait0, with11 batches, and the final indefinite phase follows. Queue spacing, throttle, strict transition comparison, suspended regions and overrides can affect actual physical birth timestamps.

## Unresolved behavior

All six source regions have `bForceCompleteSpawn=1`, `allDeadSpawnNext=0`, and empty `specifyBornPosArr`. Those exact values are exported. Native reflection now proves allDeadSpawnNext at+0x124 and bForceCompleteSpawn at+0x1a7. The former gates a tracked-actor waiting branch after a finite final batch; selected0 bypasses it. The latter execution consumer is still unbound, so value1 is not interpreted as forced simultaneous birth. All reachable `repeatTimeTick` and branch IDs/probabilities are0; alternate nonzero behavior is unproven. Native birth-request selection now confirms region Transform plus queued zero offset for these source values, with terrain-onlyY finalization. Fixed-coordinate rounding, final physics placement and native route traversal/interpolation remain separate.

Regenerate source evidence with the task venv and retained passive captures:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_wave_scheduler_proof.py /Users/teodev/Developer/hok-reference/recovered/soldier-runtime
python3 tools/reference/build_native_wave_profile.py
node --test tests/native-wave-profile.test.mjs
```

No Game/main integration is performed by these generators. The profile is a reviewable source baseline, with runtime selection and incomplete branches explicit.

## Pure scheduler implementation

`src/native-wave-scheduler.ts` implements the reviewed baseline without modifying Game/main. `update(deltaMs)` requires a nonnegative safe integer and returns `{team,lane,unitKey,waveId,slotIndex}` requests. Difficulty1 is an explicit constructor default; unavailable difficulty variants throw instead of silently substituting. An optional source-shaped `regions` override supports bounded fixtures.

The source region update calls its queue **before** the wave update. A batch enqueued at a wait boundary therefore first produces a request on the following update. Its finite final batch enters transition state4 immediately in the enqueueing update. Existing queued actors continue processing throughout the transition wait. The implementation preserves that call order, front-only delay decrement, no negative-delay carry into the next positive delay, one new repeat per update even after a large delta, and whole-current-delta handoff to a newly created wave. It now also applies the selected empty-sync-map readiness gate described below. `nextBatchSeconds` describes authored batch enqueue time; at the strict transition boundary it can read0 until another integer logic step occurs. It does not predict the extra native readiness throttle or physical spawn position.

`tests/native-wave-scheduler.test.mjs` exercises those frame-boundary distinctions, source8/11/indefinite phase changes, slot-count expansion and input validation. The scheduler applies the source-selected readiness gate. Native region registration order and logical frame rate remain explicit gaps.

All16 reachable templates' exact native Animation component owners, root Transform identities and158 clip PPtrs are independently verified in `wave-animation-roots.json`; there are no empty-path transform tracks. The source includes56 GameObject property tracks, retained for the separate animator. Verification uses the same resolver as the initial12-root proof, now accepting the wave profile's unique templates.


## Route gate, flags and birth-request proof

`public/reference/native-entities/wave-scheduler/spawn-semantics.json` retains the exact field declarations and raw member-header/name bytes, selected scene predicates,12 additional bounded native code ranges, and the source append-order trace. Reproduce with `tools/extraction/build_native_spawn_semantics_proof.py` before regenerating the scheduler proof/profile.

Native MapWrapper initialization (`0x3d68a68`) inserts a RouteID-to-RouteID synchronization pair only when a SoldierRegion's `syncUpdateSR` reference is valid. Reflection proves that field at+0xe0. All six authored references are null, so this baseline has an empty pair map. Queue readiness (`0x2cc24f4`) first checks that front delay≤0. On a new native frame, the first ready queue succeeds and updates the last accepted frame; later same-frame queues only succeed if their RouteID matches the cached permitted route. The selected map leaves that cache at its initial0, while authored RouteIDs are1..6. Thus one ready route is accepted per logical frame. The queue's front delay is decremented even when this gate blocks it.

`NativeWaveScheduler` now applies this empty-map gate by default. Each `update` models one logical frame, and default iteration order remains the explicitly declared browser order. `routeReadinessGate:false` is available for isolated queue fixtures, not presented as the source-selected behavior. A zero-delay first actor still waits until the update after its batch enqueue.

Native SoldierRegion.Start calls common base registration, which calls MapWrapper.AddObject. It identifies SoldierRegion and appends to the native+0x120 vector; the verified append routine does not sort. MapWrapper.Update iterates stored order. Authored Transform child traversal yields blue Top/Mid/Bot (UID50/51/52, Route4/5/6), then red Top/Mid/Bot (UID53/54/55, Route1/2/3). This agrees with the browser order. The link between native scene initialization/registration and this authored traversal has not been proven, so authored order is corroboration only.

Physical birth-request construction (`0x2cc1470`) begins from the region's owning Transform. A special same-GameObject AttackRoute path and a valid specifyBornPosArr index can override it; neither branch is selected by these six source regions. The wave passes a VInt3 offset whose captured value is exactly(0,0,0). Native vector addition detects this zero and preserves the base position. The terrain helper writes onlyY at+4, with noX/Z formation fan/grid in this request path. Actor creation, fixed-coordinate encoding/rounding and final collision settling are not claimed by this evidence.
