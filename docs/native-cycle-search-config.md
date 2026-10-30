# Configured search fields for alternate basic skills

The separate original table62 profile independently pins every selected base/alternate row:14200/14201/14202 each have search6500 and greater distance8500;16600/16601 each2800/4000;16900/16901 each8250/9450. These equalities come from each row's actual bytes, not a base-value fallback.

`src/native-cycle-search-config.ts` exports `NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG`, indexed by skillID, with `configuredSearchRangeRaw` and `greaterAttackDistanceRaw`. An unknown ID is undefined. Configured greater distance is retained separately and does not become search or attack-start reach. Current slot config overrides and native per-slot extensions remain separate from these original base fields.

The proof retains all seven1088-byte rows, their exact offsets/indexes and hashes, and the named/registered field offsets244/248. The original source table hash is verified; its header declares3422 records followed by separate trailing data. Existing attack-metric proof and search-predicate proof remain unchanged. Selection of each alternate root is established by the separate basic-cycle ledger; this profile supplies its actual row fields.

Proof `/reference/native-combat/cycle-search-config.json`; generator `tools/extraction/build_native_cycle_search_config.py`; tests `tests/native-cycle-search-config.test.mjs`. No Game/UI code or native target state was changed.
