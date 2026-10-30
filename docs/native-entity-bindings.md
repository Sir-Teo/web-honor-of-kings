# Native entity camp and role bindings

`public/reference/native-entities/entity-bindings.json` joins the two recovered scene variants to candidate native tables without choosing a live mode. Each scene has six SoldierRegion components, eighteen recursively reachable waves, and twenty-four ActorConfig structures. All starting scene camps agree with the joined wave camps; every referenced soldier and structure configuration resolves. Difficulty variants remain explicit.

The candidate schemas derive from packaged IL2CPP metadata. `ResMonsterCfgInfo` matches resource `03ce4d2871099f4d`, 624-byte records, 2,807 rows; `ResOrganCfgInfo` matches `19449db6ab285176`, 280-byte records, 475 rows. Their IDs are composite `(iCfgID,iDifficultyLevel)`, not unique by the first field alone. `ResSoldierWaveInfo` matches `c39d02f131c34d4f`, 156-byte records, 994 unique wave IDs. Static string references validate against their exact appended dictionaries, and the dictionaries consume EOF. Named native loader association remains unverified; this limitation is retained in the browser ledger.

## Source camp evidence

Primary scene SoldierRegion starts:

| Camp | Wave | Route | First fighter ID | First mage ID |
|---|---:|---:|---:|---:|
| 1 | 162320 | 4 | 166000 | 1660014 |
| 1 | 162322 | 5 | 1660000 | 1660012 |
| 1 | 162324 | 6 | 16600010 | 1660013 |
| 2 | 162326 | 1 | 166003 | 1660043 |
| 2 | 162328 | 2 | 1660030 | 1660041 |
| 2 | 162330 | 3 | 1660031 | 1660042 |

The table's literal ActorInfo paths establish camp families through actual ID joins:

- Camp 1 fighters: `Mst_Bingxianwarrior02/Mst_BxWarrior_5%_Blue_{Top,Mid,Bot}_actorinfo`.
- Camp 2 fighters: corresponding `Mst_Bingxianwarrior01/...Red...` paths.
- Camp 1 mages: `Mst_Bingxianwizard02/...Blue...`; bottom-lane path uses directory `Mst_Bingxianwizard02_1`.
- Camp 2 mages: corresponding `01/...Red...`; bottom-lane directory is `Mst_Bingxianwizard01_1`.

These are literal native source labels, not colors inferred from texture appearance. The English packaged text-index join independently labels configuration 166000 “Blue Team Fighter”, 1660014 “Blue EXP Mage”, and 166002 “Blue Team Ballista”. Each localized entry retains its exact ID and index/text byte offsets; unresolved entries remain null. The ledger links the exact localization source and validates its input raw-table hash.

Eighteen reachable waves reference thirty-one unique soldier IDs. Later ballista rows use `Prefab_Soldier/Mst_Truck3` for camp 1 and `Mst_Truck4` for camp 2; other reachable rows reference Truck1/2. **Do not substitute the exported SuperCannon templates for these source ballista rows.**

Structure joins independently establish camp 1 tower configurations 1690/1691/1696/1697 → `Tower_newstyle_Blue_Actorinfo`, and camp 2 configurations 1693/1694/1699/16101 → `Tower_newstyle_Red_Actorinfo`. Crystals 92/95 point to `Crystal_newstyle_Blue_Actorinfo`/Red. The scene supplies exact camps, positions, battle-order dependencies, organ branch and position indices. Additional spring/other organ rows are also retained.

## Exact render join

The logical ActorInfo → XML → prefab-object chain is now resolved. Native Shared scope hashes lowercase `/RawAssets/Shared/` + the exact table path + `.actorinfo` to the raw XML key. The object registry hashes lowercase `Shared/` + the exact ArtPrefabLOD path without an extension. `resource-path-proof.json` verifies ten complete 64-bit oracles; `resolved-resources.json` resolves all 26 referenced ActorInfo paths. No low-32-only match is admitted.

`render-template-bindings.json` joins each registry target by **both file key and root GameObject ID** to exported geometry. The enriched main `entity-bindings.json` now carries `exactRenderTemplate` objects per structure and per soldier configuration row, with every LOD slot and `selectedRuntimeLodSlot: null`. Current browser LOW assets correspond to slot 4; choosing that slot is separate from proving the native runtime quality setting. Registered higher LODs absent from the package remain identified and unavailable.

Source lane variants matter. Exact slot-4 normal minion targets are:

| Source camp / lane | Fighter prefab file | Mage prefab file |
|---|---|---|
| 1 / Top | 674b14cdd5f7fdbb | 777dfae7c56714bf |
| 1 / Mid | d74447a82546902d | dd523d962fa07c6a |
| 1 / Bot | 98dec148ca977869 | 5314c5c6216db207 |
| 2 / Top | 6e21ababbc239dd2 | 7e8206956c9321c8 |
| 2 / Mid | 3098a1f662afa2a6 | bf3c6e908d872ef8 |
| 2 / Bot | 11113b74e36aec04 | 5b551a5969299296 |

The 2023 model numeric suffixes do **not** identify camp: a camp-1 Top path pointing to the logical `warrior02` ActorInfo selects a `warrior01_2023` model in its Blue directory. Exact Shared registry joins disambiguate the duplicate prefab names and folders.

Top/Mid camp-1 ballistas use Truck3 → exported `mst_thrower2_lod4-efb25fcf5d139344`; camp 2 uses Truck4 → `mst_thrower1_lod4-80b935929253f240`. Bot-lane reachable waves instead use Truck2 → `mst_truck2_lowlow-135bb699e1af0e43` for camp 1 and Truck1 → `mst_truck1_mid-5e06df79cce34be4` for camp 2. Preserve the configuration ID and wave slot instead of selecting by camp alone.

Source mode, current difficulty, selected skins, account-side camp flipping and active runtime quality remain separate facts. No application rendering source was changed by this recovery.

## Reproduce

`recover_tdr_layout.py` now accepts repeated `--type` selections while preserving its original default selection. Recover the entity layouts using `--type ResMonsterCfgInfo --type ResOrganCfgInfo`, and the wave layout using `--type ResSoldierWaveInfo`. Pass the table keys above through `decode_tdr_rows.py --table Type=Key`. Then run:

```sh
python3 tools/extraction/join_native_entities.py /Users/teodev/Developer/hok-reference/recovered public/reference/native-entities/entity-source-bindings.json --localized /Users/teodev/Developer/hok-reference/localization/localized-entity-tables.json
# Resolve exact Shared paths with resolve_actorinfo_resources.py, then match
# registry roots with join_entity_render_templates.py. Finally enrich the ledger:
python3 tools/extraction/join_native_entities.py /Users/teodev/Developer/hok-reference/recovered public/reference/native-entities/entity-bindings.json --localized /Users/teodev/Developer/hok-reference/localization/localized-entity-tables.json --render-bindings public/reference/native-entities/render-template-bindings.json
```

All source file hashes and schema limitations are included in the resulting ledger. Tick values are retained as raw ticks; their units and transition semantics are not guessed.
