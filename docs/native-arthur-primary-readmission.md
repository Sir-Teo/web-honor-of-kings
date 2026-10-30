# Arthur primary context readmission

This source-only supplement resolves a conditional shared admission gate between charged A4's direct request and normal query requests. It does not establish unconditional duplicate suppression or prove actual query candidates. Evidence is in `public/reference/native-combat/arthur-primary-readmission.json`; regenerate with `.venv/bin/python tools/extraction/build_native_arthur_primary_readmission.py`.

## Exact rule

Primary combines166100/166101 use overlay rule2, resolved maximum1 and no immediate-stop row flag. Whole original admission `2b2f264` calls getter `2fd9b18` on the target-owned context list with checkAction=true, checkStopped76=false and an empty originator filter. The getter selects a valid-generation exact-ID context with a valid Action handle and Action231=false. It scans forward. It supplies no caster/source key.166100 and166101 remain different IDs.

At cap, rule2 branch `2b2f834` calls bulk remover `2fd8178` with virtual stop arguments0,0 and then returns false. Incoming overlay is not installed. The remover scans backward, stopping every valid-generation same-ID context except those with context76=true; its predicate differs from the first getter and does not require an active Action. This is a target context replacement/cancellation rule, not a per-cast hit-history flag.

Selected rule3 contexts166000/166120/166130/166140/166141/166170 instead stop eligible old contexts and admit the incoming overlay1. These source rows have disableStopOnReplace=false and immediateStop=false. Source-grouped mark-unit removal is not established by context replacement. Cross-caster same-ID context cancellation follows from the empty source filter; that does not erase another caster's source-grouped mark units.

## Lifetime and later requests

Both primary source actions declare500ms; raw rowDuration is0. Their actual presence depends on action lifetime, early stop, hooks and manager phases. `36aea4c` forwards the caller's non-immediate stop flag for these rows. Base stop `2d29268` requests ActionStop and clears the context Action handle, even when action cleanup is deferred. A later admission can therefore be fresh after the rejected second request stops the old context. A global once-per-cast boolean would lose legitimate later requests, including direct distance31 becoming true later in the1200ms A4 window.

The prepared helper consumes actual context membership and Action state. Its guards require the original unchanged admission path and no reentrant callback mutations. It returns stop indices but does not mutate contexts or claim that callbacks completed.

## Evidence and limits

Fourteen offline fixtures execute original full admission, getter, Action-ended getter, effective max and bulk remover instructions. Twelve rule3 controls execute the same path. Separate original base-stop fixtures record ActionStop and model POD handle clearing. The proof records all instruction bytes and hashes, immutable prior proof hashes, the captured jump table receipt, and its matching end capture. No live target calls, hooks or writes were used.

Incoming overlay setter view callbacks and old-context virtual stop callbacks are bounded stubs in admission fixtures; base stop is separately tested. Actual action insertion/removal ordering, query candidate/history/body filters, cross-route manager timing, and conditional-track re-entry/reset remain unresolved. Omitted HitDuration constructor defaults clear filterCurrentTarget272, notTriggerSameActor280 and recordHitTarget2a2, but those defaults alone do not prove full query acceptance.
