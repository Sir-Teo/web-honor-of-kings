# Native rank changes and cooldown cache refresh

The ordinary native rank setter synchronously refreshes the calculated cooldown cache after writing the new rank. Its own running cooldown fields are preserved by the composed setter/cache path, under explicit nonmutating notification/state endpoints.

`2fa9b0c`, reached through GOT `4ae9cd8`, compares the requested rank with raw `SkillSlot+10`. An equal rank returns immediately. A changed rank writes `Slot+10` at `2fa9b5c`, then reaches `2fa9b98..bb4`: loads the cooldown object from `Slot+f8` and calls GOT `4ac62a0 → 2c48988` with `notify=1`, `override=0`. The existing cache proof executes that worker and GetCD: the calculated cache `CD+44` changes; remaining `CD+3c`, total `CD+40`, and ready `Slot+35` do not.

The setter also has other effects. For actor field `+58` equal to 0 or 4, it sends an actor-rank bridge through `4bc1ac8 → 3ee3a88` and calls `Slot+110`'s state updater `4ac61a8 → 2c47540` before the cache refresh. The retained complete state-updater source reads slot ready/rank and writes its own state byte `+28`, then may notify listeners. It contains no direct cooldown remaining/total or slot-ready write. After the cache refresh, the rank setter publishes event 538 with old rank, new rank, slot index and current config ID; a transition from rank 0 to positive additionally publishes event 539.

The new fixtures execute the complete original setter, cache worker, GetCD and ordinary property-19 getter. The actor-rank bridge, state updater and generic notification dispatcher are declared nonmutating fixture boundaries. They are not classified as universally harmless. Dynamic listeners or other external callback behavior remain capable of additional changes outside this proof.

The retained selected-slot caller is `SkillComponent` body `368ba64`. Its inputs are skill ID in `w1`, slot index in `w2` and rank in `w3`. It resolves the selected slot through `4b35b08`, reuses a matching configured skill or replaces the context when needed, then invokes the rank setter at `368bd18..30` with all three boolean flags zero. Component vtable thunks `368bde4` resolve this body through `4b360f0`. Another retained component path clears ranks of slots 1–4. These callers are source traces; player upgrade-command admission, available points, maximum-rank policy and complete caller execution are not established here.

The proof covers Angela, Arthur and Hou Yi's nine configured skills, in slots 1/2/3, with raw rank / ordinary `Slot36=false`, `A4=false`, source level-growth selector zero and gear property 19 equal to 0 or 750. Its 180 cases include learned/unlearned transitions, unchanged rank, rank increases/decrease and both ready states. Every running remaining/total/ready value survives; changed rank always reaches the original cache worker, while equal rank reaches none of the recorded effects. Decrease/rank-zero cases characterize this setter and do not assert that ordinary player input accepts those requests.

Artifacts:

- `public/reference/native-combat/skill-rank-cache-refresh.json`: source bytes, pointer bindings, dependency hashes and all 180 outcomes.
- `tools/extraction/build_native_skill_rank_cache_refresh.py`: loads only the existing harness definitions, then executes this new composition without its old fixtures or publishing code.
- `tests/native-skill-rank-cache-refresh.test.mjs`: portable receipt, arithmetic, ordering and preservation checks.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_skill_rank_cache_refresh.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-skill-rank-cache-refresh.test.mjs
```

This investigation uses retained offline code only. It performs no runtime reads, target calls, UI interaction, hooks or process writes, and does not change Game or frozen proofs.
