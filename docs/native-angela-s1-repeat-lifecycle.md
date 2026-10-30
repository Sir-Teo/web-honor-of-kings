# Angela S1 repeat context lifecycle

The selected ordinary target path explicitly resets each new BuffContext, computes its first-hit flag against existing target state, appends the accepted context to the target's list, and then permits the source action to run. This closes the initialization and admission ordering gap. It does not establish a per-cast reset, nor fully close ordinary context removal and history retention.

Rebuild the bounded evidence without a device:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_repeat_lifecycle.py --reference /Users/teodev/Developer/hok-reference
```

The generator verifies 24 captured instruction ranges, actual indirect function pointers, two concrete vtable slots, native property offsets, omitted source properties and four admission-order fixtures. Output: `public/reference/native-combat/angela-s1-repeat-lifecycle.json`. Its predecessor `angela-s1-repeat.json` remains unchanged and supplies the exact target count/history/fade consumers and source hashes.

## Selected path and reset

Native `HitTriggerDuration` getter `2f49f68` reads template offset `0x1c0`, or property index88, independently registered as `TargetSkillCombine_1`. All ten selected S1B1…S1B5 hit tracks name142100. Their omitted `bTriggerMode` is property152 at `0x29e`; the template constructor explicitly zeros the containing16-byte region at `0x294`. Getter `2f48c80` therefore returns false under these retained source inputs, selecting branch `2f5248c` at `2f522c8`.

That branch passes the selected combine through `4aec310→2fdb714→4aec340→2fdb874`. Creation uses `4aec480→2fdd9dc`. At `2fdda5c` it explicitly supplies NULL owner to pooled factory `4b6c300→39bb800`. The generic pooled initializer's NULL-owner branch calls object virtual28. The concrete BuffContext vtable resolves that slot to reset `36ae59c`, whose instruction `36ae620` clears byte135. This is an actual reset invocation, independent of allocator-zeroing assumptions. Combine replacement/overrides are separate possible stages.

## Admission, list insertion, damage

Commit follows `4aec4b0→2fde398→BuffContext virtual98→36ae470→36abd48`. The latter calls ordinary admission through `4ab8510→2b3000c→4ab84e0→2b2f264`. For the selected unmodified zero-overlay-max source row, admission sets135 when the existing same-combine count is zero and the marked-history query is false. This runs before appending the newly admitted context.

At `36acb8c`, target insertion calls `4aec110→2fd7240`; `2fd72e8` appends the handle into target BuffComponent list+48, the same list scanned by the fade helper. Only afterward does `36acce4` conditionally tick the newly bound action using FrameSynchr+58. Subsequent normal action updates are separate. Therefore damage sees its own accepted context in that count. The fresh-state flag distinguishes the first normal hit from a repeat even when count equals1; the damage factor helper consumes/clears that flag.

A context is created per admitted source combine application, not proven once per cast. Count/history predicates use the target's BuffComponent and combineID. The observed count call supplies an empty originator filter; history's16-byte records contain combineID, count, remaining timer and marker, with no cast or originator field in that key. This supports shared target/combine state at these exact consumers, including across originating actions. It does not establish every producer's grouping behavior.

## Two paths must remain distinct

A separate immediate helper `36af208→36afd6c→36b0038→2d2ad14` also resets a fresh context with NULL owner. It starts the action, invokes the immediate eligible-event worker at `2d2b0a8`, then calls virtual+d8 at `2d2b0c0`. That virtual resolves to history writer `36b0638`. Thus this helper records history after its immediate event dispatch.

The selected ordinary target path above is different. This report does **not** substitute the immediate helper's history-write order for it. A bridge from ordinary context removal/completion to that history writer remains unresolved. In particular, a browser implementation that resets a map per cast or automatically retains a three-second history after every normal hit would exceed the current evidence.

## Timer closure and remaining gap

BuffComponent update `2fd6bbc` preserves incoming integer delta inw20. It passes that value unchanged to its index0 BuffLogicUnit virtual90 at `2fd6cfc`. That concrete virtual resolves through `2d7594c→2d758c4`, which subtracts supplied delta from positive history timers and removes records at<=0. Nonpositive initial timers are not expired by that branch. The history writer gets its duration from the action's declared length; retained S1E1 declares3000ms. An existing history entry refreshes time without overwriting its marker.

The exact upstream callback to BuffComponent.Update and history-unit enable/reset lifecycle remain open. The observed integer data flow is proved; it is not a claim that wall-clock time, action-local time and all actor update clocks are interchangeable. The ordinary selected context's removal/completion ordering also remains open.

The native1/0.3 factor is positively bound to target-state predicates, but these remaining lifetime edges still prevent claiming a complete repeat-hit simulator. No Game source changed, no target function was invoked, and no battle ran beyond the legal gate. Code/metadata are12.1.1.6; runtime resource patch7 qualification and retained selected source hashes remain in the preceding evidence.
