The passive diagnostic [capture_native_target_selection.py](../tools/extraction/capture_native_target_selection.py) resolves current host target **intents** to source actor IDs and generation-checked actors. It does not equate a HUD highlight, target intent, projectile collision and damage recipient. The production stat collector continues to leave `lockedTarget` unadmitted.

ActorRoot`+158/+160` supplies the controller handle. The current virtual`+1d8` must equal the guarded HeroControler method `35a5dd0` or its `35a5dd8` dispatch trampoline: this method returns controller`+418`. That handle must be generation-valid; the mode's owner handle`+10/+18` must match the current host. Only the exact DefaultAttackMode constructor's compiled vtable`4772360` or its fresh unconditional field0 relocation mapping is accepted. Conditional layouts, subobject adjustments and other overrides stop the diagnostic. The named constructor mapping is checked; global uniqueness across every engine class is not claimed.

AttackMode getter `2fc1fbc` reads the manual target ID at`+48`. Its setter `2fc1f44` sends the owner's object ID and chosen target ID when the field changes; historical`+4c` is recorded separately. DefaultAttackMode setter `2fc65dc` separately stores selection ID`+1f0`, with flag`+1e8`. It emits virtual`+c8` through trampoline `2fc6334`, dispatch slot `4aeb1a0`, actual `2fc62d4`. This also resolves the apparent adjacent-function ambiguity: relocation slot values, rather than the address immediately following a trampoline, establish the actual dispatch.

The same source selection route resolves manual ID through root`+388` ActorManager `3dd4f08`. Its map begins at`+2e70`, with32-byte entries (key0, actor handle8, generation16). Native search `3dcce0c` uses unsigned binary search; an active remap uses count`+3c` and physical index `mid+array20[mid]` modulo32, otherwise count`+1c`. The diagnostic bounds physical indices by the source physical storage count`+1c` and stops on implausible counts. ActorRoot`+c` must match the map handle generation and `+34` the searched object ID. Null/absent IDs are recorded without choosing another actor.

Root can run this separate diagnostic with a fresh label and its current source-resolved host identity:

```sh
python3 tools/extraction/capture_native_target_selection.py \
  --label UNIQUE-LABEL --expected-actor CURRENT_ACTOR \
  --expected-generation CURRENT_GENERATION
```

Source code/dispatch guards run before the layout traversal. Every used map entry, remap entry, descriptor, field record, identity handle and source range is reread after the sample, including class-map contents rather than only pointer/count. Frame and clock endpoints are recorded. Stable results establish source target-intent identities only; sequential equality cannot exclude intermediate or ABA changes. Effective enemy stats still require their own property/getter identity and branch checks. No live diagnostic was performed by this worker.

[The generated proof](../public/reference/native-combat/current-target-selection.json) pins source ranges, dispatch slots and the diagnostic. Eight independent host ARM64 executions of the exact native search cover present/absent keys in direct and remapped maps; pure traversal tests reproduce those results and reject invalid generation, oversized maps, conditional layouts, nonzero adjustments and unrelated vptrs. Three tests pass.

Root ran private diagnostic `angela-target-selection-1028-a` during the tutorial movement lesson: manual ID48 and selected ID1f0 were both0, selection flag1e8 was0, every used byte revalidated, and no changed ranges were reported. No enemy actor handle was admitted. This null observation says nothing about future combat selection or skill recipients; the diagnostic remains available for a later source-resolved combat state without repeated scans or guessed targets.
