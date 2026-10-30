# Native structure placement profile

`src/native-structure-profile.ts` exports `NATIVE_STRUCTURE_PROFILE` for all24 authored organ ActorConfigs in scene `a52159d957e9f607`, `NATIVE_TOWER_PROFILES` for its18 lane towers, and `NATIVE_BASE_PROFILES` for its2 crystals. The remaining4 records preserve the2 spring actors and2 spring towers. No record is selected or classified from a filename.

Each record includes native UnityY-up world position, camp/team, configID, selected difficulty1, native organ type, lane/position enum tags, BattleOrder and dependencies, source flags, actorScale, source component/GameObject/Transform IDs, full ActorInfo key and canonical prefab resource binding. Browser quality4 is explicit. All18 towers and2 crystals join to the available four static templates `tower-blue`, `tower-red`, `station-blue`, `station-red`. Spring tower prefab roots exist in the package but are not exported; the invisible spring actor prefab registry paths are unresolved. Those4 records keep `templateId`/`manifest` null and preserve their distinct availability statuses.

The independently read native ActorConfig reflection metadata binds `theOrganPos` at+0x268 to value type `OrganPos`, `theOrganBranch` at+0x26c to `OrganBranch`, ActorType at+0x228 to CoreDef::ActorTypeDef, and CmpType at+0x230 to CSProtocol::COM_PLAYERCAMP. The exact member headers/name bytes and original passive capture hashes are retained in `public/reference/native-entities/structure-actorconfig-schema.json`.

Packaged enum declarations establish OrganBranch Up1/Mid2/Down3, exposed as browser lane aliases top/mid/bottom. OrganPos is OutSide0/Middle1/InSide2/Base3. Table organType1=DEFENSE and4=HighTower identify lane towers;2=BASE identifies crystals;12=SPRING and13=SPRINGTOWER preserve the helpers. The source's localized names corroborate outside/middle/high-ground tiers, but do not determine classification.

The source BattleOrder values are1..9 for blue lane towers and11..19 for red, with crystals10/20. These values are retained without treating them as a proven native protection algorithm. `protectionOrderForCurrentSimulator` is explicitly the compatibility derivation `2−OrganPos`, preserving the existing simulator's outer2/middle1/inner0 convention. The source BattleOrderDepend arrays are retained independently. Combat stats, invulnerability and protection behavior remain outside this placement profile.

`public/reference/native-entities/structure-profile.json` additionally stores each original ActorConfig payload, complete Transform ancestry and composed world matrix. The generator asserts its positions agree exactly with the prior entity source ledger; the tests independently recompose them through Three matrices and pin all18 tower coordinates/configIDs. Coordinates are not projected or reflected by this module. Existing `sourceToSimulation`/renderer conventions remain separate. ActorConfig.Scale retains raw source values without assigning its native scaling convention.

Regenerate with:

```sh
python3 tools/reference/build_native_structure_profile.py
node --test tests/native-structure-profile.test.mjs
```

The generator accepts explicit scene, metadata and schema-directory overrides. Input hashes bind the selected authored scene, original metadata, native reflection declarations and source resource/asset manifests. This work does not edit Game or rendering code, select the native runtime quality/difficulty, or claim observed active runtime placement.
