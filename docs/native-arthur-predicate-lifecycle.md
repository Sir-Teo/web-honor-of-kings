# A4 upstream predicate publication

The selected source tracks29/30/31 are ordinary kind0 Tick events at0 with duration0. Each is conditional on Move12 result12=true. They are evaluated once per root, when their first positive local Tick enters; they are not periodic Duration queries. Track29 evaluates source type,30 target type,31 the strict distance predicate. The separate source charged proof owns those bodies.

Original registration2d27144 inserts each track's result word0x100: valuefalse, validbit8true. The fresh Action constructor clears result-table storage; registration supplies the actual initial entry. Predicate templates are TickConditions: the source type/distance descriptor registration paths both register base returned by4ab05f0→2a99ee0 (`AGE::TickCondition`). TrackTemplate classifier283e060..ac sets6c for that ancestry. This prevents ordinary track-start/stop boolean publication from overwriting predicate results. The fixture prepares6c=true from that binding; it does not run the full native RTTI allocator/constructor graph.

The original type wrapper evaluates then calls TickBase2a99f88. The distance wrapper resolves valid handles, evaluates, then calls the same TickBase. TickBase forwards virtualc8's packed result to2d28134. Native setter writes the result and sets dirty235 when value/flag changes. Getter2d280d0 reads the retained word; a missing lookup has false fallback. Invalid wrapper early exits are not converted into successful false publication by the helper.

The new proof executes native registration's initial pair, the complete original conditional traversal, single Tick runner, TickBase, and result getter/setter. Container insertion/lookup, supplied Move12 publication and valid computed predicate callbacks are prepared host inputs. Eleven persistent passes show:

- Before Move12true, published29/30/31 remainfalse and direct tracks cannot enter.
- At a positive update after Move12true,29→30→31 publish before32→33→34 in the same forward pass. Full effective Action delta becomes each newly started track's local time.
- Once published, a value remains even if Move12 becomesfalse. These completed Tick tracks do not rerun.
- If the first distance31 isfalse, later physical distance changes do not cause reevaluation within that root.
- Move12true with effective delta0 starts pending predicates. They evaluate on the next positive delta even if Move12 has since becomefalse. Direct tracks can then start and fire later in that same positive pass.

`createNativeArthurPredicateState` creates a fresh root. `advanceNativeArthurPredicatesPrepared` takes actual published Move12 result, caller-computed29/30/31 booleans, monotonic root0..1200 and effective Action delta. It returns copied state, ordered publications, and `directInput` for `advanceNativeArthurDirectTracksPrepared`. Call upstream then direct once in the source pass. The current root clock is not the conditional local clock. Actual MoveActor completion/leave, physical position, predicate validity, rates, global ordering, cancellation and external resets remain explicit caller responsibilities.

Verification: five focused tests compare the upstream helper plus existing direct helper against all11 original passes, initialfalse, one-time false consumption, input immutability, source/dependency hashes and explicit guards. Together with existing direct tests,11 tests pass; TypeScript passes.
