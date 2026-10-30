# Native Map startup request order

The offline fixture executes the complete retained original `MapStartUp` body at `3d68cd0` (0xb80 bytes), with its original enable predicate at `36b8018` (0x60 bytes). Ten scenarios compare its requests with the prepared browser helper. This closes request ordering under the stated providers, rather than replacing actual scene construction or camp startup.

| Source vector offset | Request policy |
| --- | --- |
| 120 | Nonnull, generation-matched entries receive C8 in stored order. |
| 240, then300 | C8 in stored order, without source null/generation checks. Prepared entries must be nonnull. |
| 140 | Nonnull, generation-matched entries pass the enable check before C8. Failed checks queue deferred removal. |
| 160 | Nonnull, generation-matched entries receive C8. |
| Deferred140 removals | Requested in rejection order, after160 callbacks. |
| 2a0 | C8 in stored order, without source null/generation checks. |
| 1a0 | Empty in this admitted fixture domain. |
| 1c0 | Nonnull, generation-matched entries receive C8. |

The140 predicate bypasses RNG when BattleLogic38A is false or signed EnableProb230 is nonpositive. Otherwise it requests an integer with range argument10000 and compares probability against the result's low16 unsigned bits. Equality passes. The fixture supplies exact integers; it does not establish the real generator's distribution, seed or output range. Source reloads probability after the RNG call, so the helper requires a provider that leaves probability unchanged.

Map marks byte380 started and zeroes shared configuration438/43c before these requests. Fixtures begin with nonzero sentinel values and observe both resets. Temporary rejection storage has a valid positive capacity, allowing the original final storage-release branch to execute; append/remove/storage operations themselves remain explicit providers.

Providers must have only the declared fixture effects. Nonreentrancy alone would be insufficient: a provider could still mutate a vector, generation, probability or reset field. C8 callbacks record requests without executing their bodies. Other setup lists320/260/1a0 are empty, Map logging2c and initial delegate flag4d0 are zero, mode predicate is false, and map timer fields3d0/3d4/3d8 are zero. Prepared object identities are unique across vectors; aliases require a separate fixture. Assertion-bearing1a0 setup and nonzero timer settings are not admitted.

The current native140 vector is a later paused snapshot. It does not establish the initial vector, startup order, omitted groups' history or the construction/registration algorithm. This helper is not connected to the normal Game scheduler. Actual CommonSpawnGroup C8 execution, member creation, born actions, AI and respawn remain separate integration requirements.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_map_startup.py` and `node --test tests/native-jungle-map-startup.test.mjs`. The [source receipt](../public/reference/native-entities/jungle-map-startup.json) stores the original instruction bytes, all ten results, declared providers and dependency hashes. No native calls, writes, hooks, reset or input occurred.
