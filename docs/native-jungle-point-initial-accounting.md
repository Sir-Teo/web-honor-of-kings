# Initial point accounting and current selection

The [new ledger](../public/reference/native-entities/jungle-point-initial-accounting.json) separates explicit initialization from current counter values.

The typed CommonSpawnGroup creator supplies size `2A8` and its constructor pair to the generic pool factory. On the new-object branch, the factory zeroes that entire size before construction. Its typed placement constructor also explicitly zeroes `2A8` before calling the original CommonSpawnGroup constructor. An original-code fixture starts with `A5` bytes and verifies pending `78` is zero at the constructor-entry recorder.

After new or reused retrieval, the generic initialization wrapper branches on its initialization input. Null invokes virtual `28`; the original CommonSpawnGroup reset chain reaches `36b34dc`, whose instruction `36b3630` zeros pending and whose adjacent source clears selected, child and tracked vectors. Nonnull invokes virtual `30`, whose original CommonSpawnGroup implementation is a return leaf. Two original wrapper fixtures preserve that distinction. The actual scene caller's input remains unjoined; reuse must not silently imply reset.

Fresh guarded GJ reads bind the current Jaguar group to selection `[-1,0]`, one child point, one own tracked actor, and pending two. Under the admitted SpawnStyle-0 source branch, these indices mean self followed by child 0. This agrees with the original increment-per-request loop. It is not an observation of the initial reset or spawning history.

The selected design's exact group PPtr, UID 74, points to CommonSpawnPoint UID 75. Its authored single metadata row is actor type 1, config `2660081`, difficulty byte zero, DisplayDelay zero, and no further NextPoint. That serialized child join does not yet identify the live child handle or its actors. The queued collector will validate the child's class/completion source family and back-reference before following its fields.

Three new ARM64 fixtures pass. No runtime gameplay helper or camp lifecycle is admitted by this ledger. The preceding [death-stage](native-jungle-death-respawn-stages.md) and [completion propagation](native-jungle-completion-propagation.md) limits remain applicable.
