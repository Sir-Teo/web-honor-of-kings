# Normal boots movement helper

`src/native-boot-movement.ts` exposes the seven proven catalog boots' group1411 movement effects. It does not implement their other passives or purchase rules. Generated definitions retain1411=+300,1421–1425=+500 and1426=+700, their source combine IDs, table rows and raw native prices.

`reconcileNativeBootMovement(entries)` takes a dirty group's explicit effect state. Each entry supplies a caller identity `key`, numeric `itemId`, native unsigned32 insertion `sequence`, `active`, and `pendingRemoval`. It removes pending entries, performs the native small-group insertion sort, disables all but the final entry and activates that final entry. Returned `transitions` preserve the observed pending-removal/deactivation/activation order. An already active winner emits no duplicate activation.

Priority is the native equipment row's `dwBuyPrice`, via virtualA0→431e6e8. The normal source prices are250 for1411 and700 for upgrades. Recipe discounts, sale refunds, paid currency and flat movement amounts are not priority inputs. For equal combine IDs with unequal active flags, inactive sorts before active. Otherwise signed price priority sorts first, then unsigned insertion sequence. Consequently equal-price different boots follow insertion precedence; a later+500 effect can replace+700. Unsigned wrap does not mean chronological newest wins. Identical comparator keys retain their input group-storage order in the recovered small-sort branch.

The small-sort code23080d8 includes a first-element fast path before backward insertion. The helper reproduces that path rather than using a generic `Array.sort` or reducing the comparator to a maximum. This matters because active-preference comparisons can interact with sequence ordering. Source22fc8cc uses this branch for at most32 records of20 bytes. Larger groups are rejected explicitly; the six-slot normal inventory falls inside the supported branch.

The native sequence producer352e6dc returns its counter then increments uint32; `nativeNextBootEffectSequence` exposes the wrap operation. **Current inventory slot order is not sufficient evidence for the native sequence or existing active state.** The caller must keep effect events/state or explicitly qualify any browser-generated counter. The helper does not reconstruct pending-removal reinsertion reuse, immediate-removal dispatch or unmodeled global counter increments from a boots list. Pure reconciliation starts once dirty-group state is supplied.

`nativeBootMovementBaselineRaw(baseRaw, selectedFlatRaw, equipmentPercentBasis)` exposes the ordinary no-override subset of property arithmetic:

```text
subtotal = signed32(base48 + selectedBootFlat58)
afterPercent = signed32(trunc(signed64(subtotal * signed32(10000 + percent64)) / 10000))
controllerSpeed = max(afterPercent, 1200)
```

The source flat contribution precedes equipment percentage and controller floor. The percentage argument is integer basis points from source `dwMoveSpeed`, not a rounded reconstruction from a decimal UI value. Other accumulators, inherited terms, custom callbacks, selected-mode clamps and final-percentage terms are deliberately outside this subset; it must not be presented as their full replacement.

`public/reference/native-equipment/boot-selector-arithmetic.json` retains158 isolated host ARM64 sort cases and76 ordinary-percentage cases. They execute the retained native insertion-sort, comparator, ROR integer decoder and move-backward helper bytes, with source receipt/hash provenance. Sort fixtures use one comparator-ignored field as an opaque identity marker; those marker values are not claimed as native group IDs. No target game functions were called.

Reproduce with the task-local analysis environment, then run tests without an emulator dependency:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_boot_selector_fixtures.py
python3 tools/reference/build_native_boot_movement_profile.py
node --test tests/native-boot-movement.test.mjs
```

The generated `native-boot-movement-profile.ts` and public JSON bind the original boot effects, default equipment table, ordinary stat arithmetic and initial movement floor ledgers by SHA256. Game now consumes this helper through the explicit item-instance integration below.


## Current Game inventory integration

Every successful purchase creates a unique browser item-instance key, retained alongside its exact catalog ID. Reserved recipe indices select these instances before any inventory filtering. Each ingredient's ordinary stat removal and pool rescaling still occurs before result-item addition. Its boot effect is removed using the same instance key. A sale also removes precisely the sold instance, allowing an inactive or duplicate boot to remain and the source group winner to be restored. Common/Horizon slot limits and UI inventory indices are unchanged.

The boot group starts empty. A browser-managed unsigned counter advances only when one of the seven recognized boot effects is added; stored active flags and insertion values persist across later purchases and sales. It is **not** claimed to reproduce unmodeled native global counter increments from other groups. Inventory slot indices are never reused as insertion sequences, and imported/externally mutated inventory without matching instance events is rejected rather than silently reconstructed. Reconciliation after each modeled inventory mutation is a browser timing policy; native deferred invalidation, overrides and respawn buff lifecycles remain unproved.

The item catalog exposes `moveSpeedBasisRaw` directly from `dwMoveSpeed`. Game adds/subtracts this integer accumulator on each item event, then computes base+selected boot flat before percentage. Existing provisional status multipliers and the ordinary controller floor remain; other boot passives, attack ranges and cadence are unchanged. The integration test verifies Arthur+Lightfoot+source5% gear yields4357 raw speed and174 raw coordinate counts over40ms, distinguishing the native accumulator order from percentage-before-flat.
