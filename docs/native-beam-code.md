# Angela beam scheduling: bounded native code proof

The retained Angela ultimate program has two `HitTriggerDuration` events at action time 300–3300 ms, each with `triggerInterval=250`. The native implementation has a first-update trigger branch, so adding 250 ms to the event start is not justified by the interval alone. The omitted initialization value is now source-bound: random intervals default to false, so the first eligible update takes the immediate branch. The one-event runner admits the event when action time reaches its start and enters/updates it in the same call. Absolute wall-clock or rendered-frame timing remains outside this proof.

`docs/native-beam-code.json` retains the bounded live instructions, capture hashes, timestamps and addresses. Rebuild it without device access:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_beam_code_evidence.py --captures /Users/teodev/Developer/hok-reference/android-runtime --output docs/native-beam-code.json
```

## Constructor and component identity

The native registry's `AGE::HitTriggerDuration` class descriptor is `0x7373c77250` in the retained process lifetime. Its constructor callback at `+0x160` enters RVA `0x39e3348`, whose actual pointer slot `0x4b6dce8` points backward to factory `0x39e3290`. That factory requests size `0x390` and uses the member-function pair at RVA `0x49e4a20`. The pair points to entry `0x3a71af8`; its actual trampoline slot `0x4b77758` points backward to `0x3a71ae8`. This body selects initializer data at `0x4a034d0`, whose first pointer is constructor `0x2f5759c`.

The constructor writes vtable `0x4767720` and constructs an embedded component at event `+0x38`. Vtable entry `+0xb0` enters `0x2f5711c`, whose actual slot `0x4ae5350` points backward to body `0x2f57014` (component enter). Entry `+0xd0` enters `0x2f57188`, whose actual slot `0x4ae5360` points backward to body `0x2f57128` (component update). These bodies delegate to component slots `0x4ae4f88` and `0x4ae4fa8`, resolving to `0x2f47838` and `0x2f48dac`. Entry `+0xc0` follows slot `0x4ae5370` to body `0x2f57194` (component leave). The exact virtual slots are retained in `age-hittrigger-event-virtual-slots.bin`. Function roles below follow that data flow rather than recovered debug symbols. Merely decoding the instructions adjacent to an entry stub would select the wrong initializer.

## First-update branch

The component constructor at `0x2f47110` calls reset through slot `0x4ae4f78`, observed pointing to `0x2f473fc`. Reset sets its byte `+0x337` to one (`0x2f475b0–0x2f475cc`) and clears the four timing words starting at `+0x310` (`0x2f475d0`).

During enter, the full template path reads `bRandomTriggerInterval` at template offset `0x250` or resolves reference property index 7. These are independently the exact name, index and offset in the captured native schema. When true, enter clears `+0x337` and selects a random interval (`0x2f478dc–0x2f4790c`).

During update, after prerequisite actor-handle and flag checks, a nonzero `+0x337` is cleared and the trigger worker at slot `0x4ae51b8` is called immediately (`0x2f48e9c–0x2f48ec0`). This path does not first compare elapsed time with 250. The ordinary path instead accumulates `currentActionTime - previousActionTime` into `+0x318`, compares it with the interval at `+0x324` or randomized value at `+0x328`, calls the same worker on reaching the threshold, then subtracts one interval. The shown update has one trigger call in this path rather than a catch-up loop.

This proves a conditional first-update hit-check algorithm. It does not prove successful damage on that update: target validity, collision, filters and effect-combine execution remain downstream. The worker can fail to find a target.

## Omitted defaults and binary loading

The native template descriptor uses a different allocation mechanism from the pooled event descriptor. Its class-info vtable slot `+0x20` resolves to `0x3c523e0`, which allocates the descriptor's declared byte size and invokes the callback at descriptor `+0x150`. For `AGETemplate::HitTriggerDuration`, that callback enters `0x3512a90`, follows slot `0x4b24720` to actual body `0x3512a84`, and selects initializer data `0x49fead0`. That data points to constructor `0x3512ac8`. The constructor writes template vtable `0x48aa5a8`; that vtable's class-name getter resolves to `0x35129ec`, which looks up the exact `AGETemplate::HitTriggerDuration` literal. This joins constructor identity to the registered schema independently of adjacency.

At `0x3512c8c`, the constructor writes a zero32 at `this+0x24f`, explicitly covering `bRandomTriggerInterval` at `+0x250`. At `0x3512cec`, it writes a zero128 at `+0x294`, explicitly covering `bCheckFirstTrigger` at `+0x2a1`. These are constructor stores, rather than assumptions about allocator zeroing.

`SGW.LoadAction` writes immediate opcode 245. Its retained native route is command handler `0x3ed05a4` → load wrapper `0x3f3d7d0` → manager `0x350462c` → binary loader `0x3506654` → action deserializer `0x283c804`. The binary loader consumes the 16-byte program prefix before calling the action deserializer (`0x3506708–0x350675c`). The deserializer resolves the template class for each track and, for each event, calls event creation `0x283e474`. That function calls template class-info vtable slot `+0x20` (`0x283e494–0x283e498`), reaching the allocation and constructor above. It then writes the event's time/duration linkage fields.

Only afterward does the deserializer read and iterate the serialized property count (`0x283cda4–0x283cdfc`), read each present property index and payload length (`0x283ce00–0x283ce20`), resolve that member and read its value or reference. An omitted property has no iteration and no replacement write. The packaged beam's absent random-interval boolean therefore retains constructor false. Its first eligible component update follows the immediate trigger-worker path, then subsequent updates use the interval accumulator.

## First eligible action update

The native `AGE::Track` constructor was reached through its own registered class descriptor, pooled callback, and retained actual trampoline slots. It writes vtable `0x473c530`; its reflected `trackEvents` member at `+0x18` matches the runner's array. Track update at `0x2d1f36c` tests this array's count and selects the one-event runner through slot `0x4acfde0`, observed pointing to `0x2d1f39c`.

`BaseEvent` template binding at `0x2a33a64–0x2a33a6c` copies template `+8` (the serialized event time assigned by `0x283e49c`) into runtime event `+0x30`. The one-event runner compares this start with the supplied current action time and returns while start is greater (`0x2d1f3d8–0x2d1f3e0`). On its activation path it calls event vtable `+0xb0` (enter), adds the duration event to its active list, and proceeds in the same runner call to vtable `+0xd0` (update), passing current action time minus event start (`0x2d1f4c8–0x2d1f4e8`, `0x2d1f6c8–0x2d1f714`). The two packaged beam hit-trigger tracks each contain one event.

This supports the narrow implementation rule: **when the root action reaches 300 ms, activate the source hit-check window and run its first eligible collision/target check immediately; subsequent checks use the 250 ms accumulator.** Do not add a mandatory 250 ms delay before the first check. A simulator with coarser updates can enter on the first update at or beyond 300 ms; the source does not make wall-clock input latency or rendered-frame timing exact. Eligibility also requires the action/track gates and the component's valid actor handle/flags. Successful damage still depends on downstream collision, filters and effect combines. No fixed total damage-tick count is established here; end-of-duration processing and frame cadence can affect it.

`bCheckFirstTrigger` is a different schema property (index 157, offset `0x2a1`), also initialized false; its name does not identify it as the scheduling flag.

## Remaining animation gate

The packaged root PlayAnim tracks 15/16 have kind 11 and skin/avatar IDs `[14207,14208,14211]`. They specify `Spell3_1` at 0–800 ms; `Spell3_2` in 400 ms windows from 800 through 2800, followed by a 500 ms window to 3300; then `Spell3_3` at 3300–3750. Native kind-11 inclusion/exclusion has not yet been traced. Do not treat this sequence as the selected skin's animation until that gate is proven.

No gameplay source or frozen `public/reference/native-skills` export was changed. Code and metadata hashes match the retained APK 12.1.1.6. Runtime resource contents may include the startup-merged 12.1.1.7 asset diff; this report's program timeline comes from the retained APK 12.1.1.6 resources. All runtime observations were passive reads with existing authorized `su 0` access, without target invocation or UI interaction.
