# Prepared path queue and reset defaults

`src/native-navigation-path-queue.ts` ports the native open-list leaves. The proof at`public/reference/native-navigation/path-queue.json` contains80 isolated ARM64 queue sequences, totaling4758 operations. It includes ties, unsigned32 wrap, repeated pointers and deliberately updated records.

3553374 stores a priority snapshot of record cost10+heuristic14.3552d7c binary-inserts entries in descending unsigned priority, then descending unsigned heuristic. Exact ties insert after existing entries.3553334 removes the final entry, so pop order is minimum priority, minimum heuristic, then newest exact tie. Old priority snapshots and duplicate record pointers remain. Insertion reads the current heuristic through the record pointer; it does not refresh old priority snapshots or implement decrease-key.3553324 means the queue has entries.

The fresh request constructor3df25ec and explicit reset3df38d0 copy the same16-byte source constant from102cbb0 into140..14f. That establishes heuristicMode14c=2; constructor also clears alternativeCostMode34 and campPenaltyTag150. Mode2's consumer uses integer3D floor Euclidean distance.

This default is qualified. The selected factory's NULL-owner checkout enters inherited virtual28, which is a no-op; NULLowner alone does not establish that a reused request has reset defaults. The helper exports the fresh/reset defaults so a prepared host caller can state that admission explicitly. Current request execution and arbitrary reuse lifecycle remain separate.

Queue storage and memmove run only in isolated Unicorn scratch memory. No target query, native call, hook, process mutation or UI action was used. This source leaf does not establish a complete path search, funnel or bot producer.

Replay with the task Python environment:

```
python tools/extraction/build_native_navigation_path_queue.py --replay
node --test tests/native-navigation-path-queue.test.mjs
```
