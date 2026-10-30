# PvP16 jungle authored records

`src/native-jungle-profile.ts` exports `NATIVE_JUNGLE_SOURCE_PROFILE` and `NATIVE_JUNGLE_SOURCE_PROOF`. This is an authored-source inventory, **not an executable spawn schedule**. Every record has `runtimeSpawnAdmitted:false`.

Reproduce with `hok-reference/.venv/bin/python tools/reference/build_native_jungle_profile.py` from the repository. The generator reads retained original12.1.1.6 scene/configuration artifacts; it does not read or mutate the target. Run `node --test tests/native-jungle-profile.test.mjs`.

The selected scene is `a52159d957e9f607`, SHA256 `71f955fd299646df1d5d136c15b024852b42f3fe4368ffe8480d4445621a0d3d`. It contains22 CommonSpawnGroup,9 CommonSpawnPoint and2 monster SimpleSpawner records (33total/26distinctcfg IDs). Six other SimpleSpawners use ActorType7/config21 and are excluded without classifying them as monsters. Exactly32 monster records are enabled through their serialized hierarchy; UID94 is inactive. World positions are composed from all source Transform TRS ancestors. Point IDs are strings and linked NextPoint PPtrs remain exact; UID65 has three authored members and UID92 has two.

The named monster table74 identity and624-byte row layout come from the existing whole-resident/source equality and registered-field proof in `minion-stat-profile.json`; that identity applies to the complete table, not only minions. Candidate rows preserve HP, attack, magic, defenses, speed, dynamic-property IDs, ten skill IDs and passive IDs. For example, cfg266010/difficulty1 is localized Azure Golem with base6000HP/190ATT/210DEF/150RES/3000speed and dynamic config17; cfg1660221/difficulty1 is Tempest Dragon with39200baseHP. These are raw initial candidates; no current stat or growth result is asserted.

`jungle-resource-bindings.json` reuses the full64bit Shared ActorInfo/prefab namespace proof, never filename similarity.31 of33 records have exact available LOD4 bindings. No exported jungle template is assigned. Both cfg16410 records retain an unresolved literal ActorInfo path ending `.actorinfo`; the existing resolver adds its proven suffix and does not silently strip the already present extension. Native extension handling for this particular row needs a separate source join. LOD4 is only an explicit inspection slot.

The blocking scheduler boundaries are material:

- All authored monster metadata specifies `Difficuty=0`; matching table rows exist only at difficulty1. The runtime difficulty consumer must establish the conversion or override before selecting those rows for gameplay.
- Startup/interval fields are retained raw. For example, UID83 has startup596000/interval210000 and UID92 startup1196000/interval180000. No unit conversion, startup origin, death-to-respawn versus periodic recurrence, trigger activation or evolution switch is claimed. Major-objective records overlap in position and must not be spawned simultaneously by interpreting each record independently.
- NextPoint establishes authored member identity/order, not runtime queue order or simultaneous emission. Random/sequential settings, minimum/maximum difficulty, probability, groups and trigger fields stay in the ledger.
- Pursuit and range references remain source data. No roaming path, leash geometry or combat range is inferred from their names or numbers. Skill rows/native range consumers must be joined separately.

The profile is safe to inspect and compare against the five legacy proxy monsters. Promoting it into Game requires these missing scheduler/difficulty contracts; proxy substitution is not admitted by this inventory.
