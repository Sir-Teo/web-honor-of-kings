# Default Angela S1 skin-track admission

For the explicit original default inputs `contextId=142`, `localSkin=0`, the special provider branch is excluded by the actual native table lookup. The ordinary kind11 blacklist therefore permits S1B1 track4 with list `[14211]`, because the effective key is14200. This closes the dimension-table blocker identified in the earlier skin-track subset. It does not observe an active Angela cast, establish how an active AGE context was populated, or select a particle quality/LOD.

The reproducible ledger is [dimension-hero-admission.json](../public/reference/native-projectiles/dimension-hero-admission.json). Rebuild and validate it without device access:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_dimension_hero_admission.py
node --test tests/native-dimension-hero-admission.test.mjs tests/native-skin-track-subset.test.mjs tests/native-angela-s1-visual.test.mjs
```

## Exact named table

Managed `ResDimensionHeroCfgDatabin.FindByKey`, metadata method167173/token0x060052d8, is registered at IL2CPP RVA0x53f0dac. Its actual instructions pass native tableID0x35f (863) to `_DatabinTableFuncs.DT_FindByKey_Wrapper`, then copy0x70 (112) bytes. Fresh passive loader bytes equal the retained original library.

The table consumed through native global0x49b0488 is independently named `Databin/Public_Client/Actor/ResDimensionHeroCfg.bytes`. The wrapper stores nativeID863 at+0x20 and stride112 at+0x18. Its C++ filename string length53 and capacity216 at+8/+0xc are separate fields and must not be mistaken for tableID/stride.

Its entire1648-byte resident buffer equals retained original `.6` volume key `b4c49d14065425bb`, SHA256 `0c1af19a4174e73b32b8d3c2106685f60446c46d39e7e777a82d08fa75cd96ce`. The source TDR header declares112-byte records and10 rows. Native registered field offsets for metadata type15329 match all17 recovered raw offsets with the established8-byte value-type prefix. In particular, `dwID` is raw+0 and `dwHeroID` is raw+4.

## What the native predicate compares

Native predicate0x22f3390 saves its incoming contextID, obtains the table count through virtual0x18, then iterates indexed rows. The count getter0x2955620 initializes the wrapper and reads its count at+0xb4. Indexed wrapper0x29c0868 dispatches virtual0x20 to actual0x295567c; that routine reads a16-byte entry from the backing array at wrapper+0x98 and returns its row pointer at entry+8. All ten retained entry pointers and row byte ranges were checked individually against the original source buffer.

The predicate explicitly loads `row+4` at0x22f33d8 and compares it with the incoming contextID. It tests `dwHeroID`, not `dwID`.

| Indexed row | dwID | dwHeroID |
| --- | ---: | ---: |
| 0 | 2 | 581 |
| 1 | 5 | 581 |
| 2 | 8 | 582 |
| 3 | 11 | 582 |
| 4 | 13 | 584 |
| 5 | 14 | 584 |
| 6 | 15 | 585 |
| 7 | 16 | 585 |
| 8 | 19 | 583 |
| 9 | 20 | 583 |

Consequently predicate142 is false. For context types0/4, the earlier eligibility branch evaluates the predicate but cannot select its special provider path. Other context types skip that special test. The supplied default context therefore reaches the ordinary membership rule in either case.

The original all-low-ID kind11/list`[14211]` rule allows14200. The other retained kind11 list`[14208,14211]` also allows14200; kind9/list`[14211]` rejects it. Positive fixtures for context581 and a negative context2 fixture distinguish the actual hero-ID field from a mistaken primary-key lookup.

## Admission boundary

The predecessor visual export and skin-track subset preserve their original, narrower scope and source hashes. This companion closes their table-membership blocker for the explicit default142/0 profile. It does not generalize to mixed high-ID lists, avatar categories, other kind bits, later table replacement/provider overrides, or a live selected particle quality. Other runtime assets received the startup `.7` diff, but no `.7` resource substitutes for this proof: the complete consumed table equals retained `.6` bytes.

The four new tests verify the named table versus string fields, original buffer and all indexed rows, actual compared field, positive/negative special-branch fixtures, default membership, predecessor hashes, and native instruction/capture hashes. All ten focused tests pass. No application, renderer, Game code, native calls, hooks, writes or UI actions changed in this task.
