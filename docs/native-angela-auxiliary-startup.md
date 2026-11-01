# Auxiliary 142101 startup and readmission

The selected ordinary 142101 profile permits multiple pending children. Its authored overlay rule is 3, but its actual effective maximum is **zero**, so native admission branches before the capped rule switch. An incoming overlay count of one must not be confused with an effective maximum of one.

Exact table row 1110 has rule byte `+57=3`, maximum `+70=0`, duration `+a0=0`, immediate-execute `+3b1=0`, and immediate-stop `+3b2=0`. With no source additive-overlay observers, original maximum getter `36aaee8` returns zero. Admission `2b2f28c/290` then enters `2b2f2f8`, sets incoming overlay one, counts existing same-ID contexts through `2fd9cfc`, and admits. It does not enter capped rule-3 replacement or call the bulk stopper.

Eight original admission cases cover no old context, one old context, ended/invalid-Action/stopped old contexts, stale context generation, two matching contexts and a different ID. Every case admits with overlay one and no old-context stop request. Context counting checks generation and combine ID; it is distinct from the capped admission getter’s Action-liveness test. Positive overlay modifiers could select another branch and remain outside this ordinary profile.

Effective timing retains three separate quantities:

| Quantity | Selected value |
| --- | --- |
| Raw combine duration | 0 |
| Effective unmodified child Action length | 3000 ms |
| SkillFuncDuration event span | 0–3000 ms |
| Candidate-owned mark 14201 TTL | 3000 actor-clock ms |

S1E11, key `13bbc3c921c9bfd3`, declares an Action length of 3000. The new duration fixture executes the original Action header-copy fragment `2d26a6c..98`, copying root-definition `+8` into Action `+120`. It then runs original Buff duration initialization `36ad01c`, original selected-row getter `36af39c`, and original `Action.SetDuration` `2d27844`. The getter returns zero; `SetDuration(0)` takes its early return and preserves the copied Action length of 3000. The initializer reads that actual 3000 into its postmodifier argument. A declared nonmutating postmodifier leaves it unchanged. Thus the selected raw zero does not create an Action of length zero or rescale the authored event to zero. Explicit and external duration changes remain separate admissions.

The Buff-specific startup gate uses D73, not generic-child D72. With row immediate zero, owner byte 60 is false. D73’s low bit false means no synchronous initialization update; D72 true alone does not change this. D73’s low bit true forwards the complete current FrameSynchr delta, including zero. The source Duration runner still waits at a fresh start-zero event when current time is zero and Action length is positive. Fixtures cover zero, 1, 66, exact 3000 and a fresh whole skip to 3001; the latter enters then leaves in the same pass.

S1E11 track 2 invokes SkillFuncDuration 28. Native Enter `2eae33c` sends state zero, Leave `2eae3b0` sends state two, and the ordinary update method `2eae430` returns without another function dispatch. ADDMARK’s `3716698` mutates only for state zero. Under successful unchanged function dispatch, each eligible child Duration entry therefore adds mark 14201 once; accepting a root query does not itself add that mark inline, and ordinary Duration updates do not repeatedly add it.

If another accepted root query occurs before an earlier pending child enters, this ordinary zero-maximum admission does not replace or cancel the old child. Both can enter later if their handles and other lifecycle gates remain valid. Shared manager evidence retains fixed snapshot bounds and creation-key order; the new order fixture preserves root then both auxiliary children in a later admitted snapshot. This is a composition of bounded stages, not a whole root-query/creation/mark-map runtime fixture. Reentrant callbacks, other stop causes, failed dispatch and actual membership remain caller inputs.

The mark’s actor-owned TTL is independent of the child Action clock. Mark addition/refresh resets its elapsed time; stopping a child does not itself clear the mark unit. Existing auxiliary-mark evidence retains its candidate ownership, originating-source grouping, maximum layer 10 and distinction from damaging passive mark 14200.

The successor proof `public/reference/native-combat/angela-auxiliary-startup.json` contains source bytes, row/program receipts, eight admission cases, eight startup cases, a joint duration/header case, five Duration-entry cases and shared manager ordering. It preserves all committed proofs and changes no Game code.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_auxiliary_startup.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-angela-auxiliary-startup.test.mjs
```
