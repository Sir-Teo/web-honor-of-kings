# Jungle death and respawn stage boundary

The [new source ledger](../public/reference/native-entities/jungle-death-respawn-stages.json) corrects a composition hazard in the sealed member-dispatch proof. It does not admit a complete death-to-respawn adapter.

The actual selected Jaguar controller virtual `2F0` is `359fc24`. Its ordinary source path calls `3598154`, which sends event 14. Fresh FS/FY receipts bind the event payload's first handle supplier to an unchanged-return leaf: this handle is the controller's owner ActorRoot. This proves the source payload role and selected callback identity. It does not prove the upstream death transition, delivery, or a current listener invocation.

The initialized point's event-14 handler removes the first matching tracked wrapper, using the complete pointer/generation pair. Tracked entries have stride 24. It then invokes virtual `100`. For CommonSpawnGroup, that virtual selects `36b8a80`, a conditional countdown modifier. **The old helper's `groupCompletionRequested` result must not be composed as a pending-counter decrement.**

Only a transition from an initially nonempty tracked list to an empty list calls `36b49b8`, which invokes virtual `F8`. That selects `36b911c`, whose base callback decrements pending field `78`. The group enables its ordinary countdown only when that counter reaches zero, under the admitted SpawnStyle 0, IntervalRule 0 and unlimited-spawn branches. It preserves countdown `240`; it does not reset the interval on death. The `100` modifier can change that preserved value based on killer property 202, including flat/percentage and filter branches.

Pending `78` is not the tracked actor count. Original ARM64 `36b2870` iterates selected indices at `80`/`9C`: `−1` requests self spawning; another index selects a child handle at `38`, stride 24. It increments pending **after each request**, retaining any prior value and preserving duplicate indices. Seven offline original-code fixtures cover empty, self, child, mixed, duplicate, preexisting-counter and ordered-child cases. Callees are explicit recorders; subsequent completion observers are outside these fixtures.

The fresh paused Jaguar snapshot GD has one tracked actor, pending 2, countdown 70,000, enabled false, and spawn count 1. Its event-14 record has 194 primary listeners, but no listener entry has yet been selected for this group. These are current fields, not a reconstruction of their history.

For integration, the caller still needs the actual subscription/lifetime, upstream controller death-transition admission, selected-point counter initialization and completion propagation, and the countdown-modifier query state. Nested event dispatch uses depth-specific visited bits, so it does not supply a universal reentrancy guard. Death delivery and timer ordering within a frame must remain explicit. The existing timer proof supplies millisecond updates and expiry gates only after these stage inputs are admitted.

No gameplay helper is exported from this addendum. Existing sealed proofs and helpers remain unchanged.
