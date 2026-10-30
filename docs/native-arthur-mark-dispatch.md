Arthur mark16610 trigger and P5 startup
=====================================

`public/reference/native-combat/arthur-mark-dispatch.json` is a separate immutable supplement to the charged proof. `src/native-arthur-mark-dispatch.ts` provides request-only helpers; Game and HP application remain unchanged by this work.

Exact table129 row37, ID16610, has max1, triggerLayer1, cost0, layerEffect0, autoTrigger0, immuneTime0 and ageImmediate byte108=0. The original initializer compares byte108 with exactly1 and writes the result to owner60. Original common startup tests owner60 or level-context byteD72. Under explicit contextD72=false the mark's P5 action receives **no initial Action.Update**. Counterfixtures with byte108=1 or contextD72=true prove the alternate branch forwards the full FrameSynchr delta. Byte108=2 still means false.

`nativeArthurMarkTriggerRequestPrepared` requires an actual valid source-grouped mark and resolved function29 context. Original full trigger and trigger-exec ARM64 fixtures show zero layers reject, one layer with immunity0 requests P5, and nonzero immunity rejects. With exact cost0 the layer remains1; layerEffect0 forwards count0. The fixture records the P5 spawn request without allocating/updating an action. A missing mark object is an upstream rejection; it must not be passed as a fabricated zero-layer native object.

`nativeArthurMarkP5StartupPrepared` exposes the no-initial-update boundary only. Later ordinary update requires actual manager phase admission. P5's Tick0 can then request target166140 and166141 after its own positive local entry and target/context admission. Both downstream rows are non-immediate, so this is another action stage before166141's magical baseline. The helper's target-combine list is not an HP packet.

The full source chain is explicit trigger166130's own non-immediate action → function29 eligibility → P5 request/startup without initial update → admitted ordinary P5 Tick0 → target166140/166141 requests → their own non-immediate actions. This does not prove successful allocation, fresh/reused action rate, snapshot insertion order, direct/query deduplication, same-pass mark-add-before-trigger ordering, or final damage/control immunity. Those remain caller obligations. Existing maximum-HP/100 arithmetic is conditional on a successfully reached ordinary166141 amount context.

Regenerate with `tools/extraction/build_native_arthur_mark_dispatch.py`. Four tests pin original host fixtures, rejection guards, code bytes, exact row bytes and dependency hashes. No target function calls, writes, hooks or UI actions were performed.
