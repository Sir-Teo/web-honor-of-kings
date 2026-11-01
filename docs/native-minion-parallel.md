# Parallel pursuit and attack branches

The normal lane tree's sole Parallel node now has a matching small callback helper. Original task forwarding, the complete node child pass and the signed task-status getter execute in263 prepared cases. Every callback, result and producer-owned child status matches. The helper covers the two authored branches and their selected policy; live Game targeting remains unchanged while the complete tree is being connected.

## Both branches run before the result is resolved

Normal program `a10b779693106ed2` has Parallel node2 with pursuit Sequence3 first and attack/target SelectorLoop29 second. Its authored fields are `CHILDFINISH_LOOP`, `FAIL_ON_ONE`, `SUCCEED_ON_ALL` and `EXIT_ABORT_RUNNINGSIBLINGS`. Selected original value handlers map those enum tokens to fieldsC8=1,BC=0,C0=1,C4=1 respectively.

ParallelTask forwarding0x26698b8 reads node10 and child vector60, then calls0x4a7a040→0x266fd90. This forwarding ignores its incoming-status argument when reached; the generic task owner still determines entry/reentry and whether this call is reached. The complete Parallel pass reads each child's signed status through0x2662bdc, then LOOP updates every child in vector order, including a previously completed child.

It does not return immediately when pursuit fails. The attack branch still runs afterward, observing any shared state already changed by pursuit. Only after both branches does failure override success/running. Otherwise any running branch keeps the Parallel result running; all-success resolves success. A returned INVALID0 leaves the source aggregate flags unchanged. The regression set retains that unusual numeric behavior without treating it as a successful ordinary gameplay action.

## Terminal exit requests aborts from current stored state

After a terminal result, the original pass reads stored child status again and requests abort for each child stillRunning3. Those reads occur after both updates and immediately before each abort. They do not use only the returned update values. The pass itself neither writes child status nor performs recursive abort cleanup.

The fixture's child-execution producer normally writes its prepared return value. Separate no-write controls demonstrate ownership: if both stored statuses remainRunning despite returned failure/success, both receive abort requests. If stored statuses remain terminal despite a returnedRunning value, that child receives no abort request. The helper supplies the same callback order and leaves status/lifecycle handling to its host.

This distinction matters for the pending minion integration. A BT branch abort request must not be equated automatically with cancellation of an accepted attack root, released projectile or deferred hurt. Actual movement/skill abort ownership remains a separate join.

## Source and preparation boundaries

`parallel.json` retains the named Parallel registration, node constructor/vtable source prefix, original loader code, task forwarding/kernel/status code and dispatch. Eight plaintext enum-token literals and16 selected original value-handler executions bind the numeric policy fields. String extraction/comparison are declared pure producers. These fixtures enter after the property-name branch has selected a value handler; they do not replay the complete XML loader. Initialized SuccessPolicy/ExitPolicy comparison-key contents at0x10712c8/0x10d0e6e are not observed, and their file bytes are not substituted with inferred initialized strings.

The263 child-pass executions cover all256 combinations of two stored and two returned statuses in0..3, three additional incoming-status controls and four controls where execution leaves stored status unchanged. Child execution and abort are declared producers; complete generic task entry, recursive abort, current factories and installed tree ownership are not claimed.

`nativeMinionParallel` implements the sole two-child Parallel configuration in the selected normal tree. It reuses the existing numeric BT status type and allocates no per-pass arrays or result objects. No CPU or physical-phone improvement is claimed. The [decision clock](native-minion-bt-clock.md), existing Sequence/SelectorLoop consumers, [target rules](native-minion-targets-source.md) and [route-distance helper](native-minion-route-distance.md) remain the pieces to compose with actual leaf movement and skill completion.

## Reproduction and verification

Run `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_parallel.py` to reproduce the checked-in source ledger. Identical output is reused without writes. Ordinary development needs no native authoring environment.

Six new regressions verify all original outcomes and callback order, policy/source integrity, sibling work after pursuit failure, updates to previously completed children, stored-status abort admission and task forwarding. All17 focused Parallel/clock/target-source checks and routine smoke/TypeScript checks pass. The prior full integration checkpoint remains3,072 tests and a verified Pages build at `8f1f7ab`; full-suite/build verification will accompany the gameplay integration. This source step adds no Game import, dependency or browser behavior.
