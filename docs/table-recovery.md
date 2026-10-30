# Packaged TDR table recovery

Recovered from the retained global Android package resource volume and decoded IL2CPP metadata on 2026-10-27. This is build-bound artifact evidence, separate from publisher website values and historical skill videos. No China website balance data was imported. These results recover candidate native schemas and raw rows; they do not establish active-mode selection or full gameplay parity.

## Reproducible artifacts

- `tools/extraction/recover_tdr_layout.py` reads metadata v29 declarations, compressed field constants and FixedBuffer attributes, reconstructs candidate layouts and lists anonymous TDRs with matching memory record sizes.
- `tools/extraction/decode_tdr_rows.py` validates selected source SHA-256 hashes, fixed row extents, complete appended dictionaries, unique row IDs and every nonzero decoded StaticStringId reference, including nested records. `--table NAME=KEY` selects an alternative candidate of the same memory size.
- [Selected raw evidence](table-recovery-selected-rows.json) includes the three target hero rows, their twelve basic/active skill rows, equipment examples from both candidate tables, source hashes, row indices and byte offsets. Values retain native field names and raw units.
- Complete outputs remain outside the repository: `/Users/teodev/Developer/hok-reference/recovered/tdr-layout-candidates.json`, `tdr-decoded-candidates.json`, and `tdr-decoded-alternative-equipment.json`. The original 1,424-file header ledger is `tdr-file-inventory.json` in that directory.

The metadata SHA-256 is `e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204`. The retained resource acquisition chain and independently checked package decoding are described in `docs/reverse-engineering.md`. Both scripts use standard-library Python; ELF inspection additionally used the task-local pyelftools and Capstone, without installing global toolchains or executing the libraries.

## Corrected table framing

The `stdr` header has a fixed 152-byte prefix. Observed little-endian fields are:

| Offset | Width | Meaning / evidence |
| --- | --- | --- |
| 0 | 4 | Magic `stdr` |
| 4 | 4 | Schema/type CRC-like value; algorithm and name association unresolved |
| 8 | 4 | **Appended dictionary entry count**, not a demonstrated version number |
| 12 | 4 | `MSES` marker |
| 16 | 4 | Observed value 8 in selected tables |
| 20 | 4 | Memory row size |
| 24 | 4 | Row count |
| 108 | 32 | ASCII MD5 text retained in the original ledger |
| 144 | 8 | Dictionary start: exactly `152 + rowSize × rowCount` in selected tables |

Rows occupy fixed strides immediately after byte 152. A file larger than the offset-144 value can therefore contain an ordinary fixed record table followed by strings; larger size alone does not imply variable record encoding. Each appended dictionary entry is an 8-byte value, a NUL-terminated UTF-8 string, then padding to the next absolute 4-byte boundary. All selected dictionaries consume EOF exactly. Across the original 1,424-file ledger, this framing consumes EOF for 1,404 files; the remaining 20 require separate investigation.

A nonzero `StaticStringId` field stores its dictionary entry byte offset as `((id >> 40) & 0xffffff) * 4`; text begins eight bytes after that offset. The lower 40 bits have not been assigned semantics. For example, hero row 105's Pinyin ID `0x00c14600aea2bbe4` points to byte 197912, exactly that file's dictionary start, and resolves to `Lianpo`. The next ID points four words farther, matching the preceding entry's 16-byte extent. This rule validates all nonzero decoded references across the selected tables, including nested skill description and equipment records.

`StaticStringId2` is a separate 64-bit localization identifier and is **not** decoded using that offset rule. The initial search of main-volume appended dictionaries found no selected ID matches. A later inspection of the separate packaged resource volume `2000000000` recovered the actual English text index and hero-name indirection; see [localization recovery](localization-recovery.md) and its selected joined rows. The raw table export here remains unchanged.

## Schema and identity evidence

The metadata declares `ResHeroCfgInfo` (176 fields), `ResSkillCfgInfo` (176) and `ResEquipInBattle` (85). FixedBuffer attributes encode the real byte/element counts, and accessors identify their logical record types. Examples: six `ResDT_SkillInfo` records occupy 120 bytes; equipment passive/effect/active buffers occupy 128/96/64 bytes. The declared primitive types and `StaticStringId`/`StaticStringId2` each have their own metadata declarations; the latter contain a 64-bit ID.

The generated ResData types have **ExplicitLayout** flags. Exact native field-offset tables were not recovered. The tool therefore labels offsets as reconstructed candidates: it resolves native type-attribute variants provisionally to the nearest lower declared `byvalTypeIndex`, applies metadata packing and logical accessor-record alignment, then checks actual rows. A plain byte-buffer alignment was insufficient for the nested skill-description buffer; its logical 8-byte record alignment places it at offset 352 rather than 348. The corrected layout passes all nested string-reference checks. These caveats matter even though the resulting sizes, resource paths and cross-table joins give strong structural evidence.

| Candidate schema | Source key | Row size | Rows | Dictionary entries | Evidence |
| --- | --- | --- | --- | --- | --- |
| ResHeroCfgInfo | `02cdbf7c50706834` | 960 | 206 | 1029 | Unique hero IDs; resolved Pinyin, character and model paths; six skill slots join skill rows |
| ResSkillCfgInfo | `d98d347e2b0c0ac5` | 1088 | 3422 | 10006 | Unique skill IDs; hero slot joins; resolved matching hero/skill prefab paths; nested formula strings |
| ResEquipInBattle candidate A | `664a018b345c3281` | 584 | 660 | 544 | Unique item IDs; decoded icon/prerequisite paths; nested effect/skill records |
| ResEquipInBattle candidate B | `7fb95793cd97c71e` | 584 | 450 | 427 | Same candidate layout passes all reference checks; overlapping IDs have different prices |

All 1,041 nonzero hero skill-slot IDs join the selected skill table. The decoder also validates 32,014 skill, 4,004 hero and 1,393 equipment static string references, including nested records. These checks constrain the layout far beyond matching a few numerical patterns.

A later passive native table-vector capture now binds normal equipment table ID 249 to candidate A exactly: its complete resident 402,620-byte resource equals source key `664a018b345c3281` byte for byte. Managed normal/default lookups pass 249; herotest lookups pass 612. Candidate B is not assigned to 612 without its own source proof. Candidate A item 1111 has buy/sale values 275/165 and physical attack 20; candidate B has 250/150 and physical attack 20. The binding comes from native callsites and full resident-byte equality, not those price differences. See [native equipment recovery](native-equipment-reference.md) for source profile, category filters, icons, display units and unresolved purchase mechanics.

The native export `GameCoreInfo_TDRGUIDHash` is not a per-name hash routine. Its ARM64 wrapper at VA `0x3e87efc` calls through relocated slot `0x4bbdb28` to VA `0x3e87ef0`, which returns constant `0xa7d14769`. It therefore does not associate a schema name with a header CRC. Standard zlib CRC32 of simple/full/lowercase type names also did not match the anonymous header values.

## Selected raw observations

| Hero ID | Internal Pinyin | Base HP | Base attack | Defense / resistance | Raw speed | Raw energy |
| --- | --- | --- | --- | --- | --- | --- |
| 142 | `CaiWenJi` | 3328 | 172 | 150 / 75 | 3600 | 640 |
| 166 | `YaSeWang` | 3628 | 175 | 150 / 75 | 3850 | 0 |
| 169 | `HouYi` | 3362 | 166 | 150 / 75 | 3700 | 600 |

Internal path names can be historical. The `142_CaiWenJi` prefab paths do not justify renaming user-facing Angela or identifying this internal name as the modern Chinese hero Cai Wenji. Public hero IDs and actual package asset associations remain separate evidence.

| Skill ID | Raw iCoolDown | Raw iCoolDownGrowth | Raw iEnergyCost | Raw iEnergyCostGrowth |
| --- | --- | --- | --- | --- |
| 14210 | 5000 | -200 | 40 | 0 |
| 14220 | 10000 | -400 | 60 | 10 |
| 14230 | 25000 | -2500 | 90 | 0 |
| 16610 | 8000 | -600 | 0 | 0 |
| 16620 | 12000 | -600 | 0 | 0 |
| 16630 | 42000 | -7000 | 0 | 0 |
| 16910 | 10000 | 0 | 50 | 0 |
| 16920 | 7000 | -300 | 40 | 0 |
| 16930 | 45000 | -5000 | 130 | 15 |

These values are raw integers, not a proven seconds/rank table. Description records contain corresponding scaled-looking strings (for example Arthur skill 1 has `800` and `-60`, versus scalar `8000`/`-600`), but the formatter and active gameplay calculation remain untraced. No exact conversion or skill-rank formula is asserted.

The nested description buffers also retain real expressions, such as `[142100p1q2+142100p1g2*sl-142100p1g2+142100p1q4*k2/10000]`, plus named parameter references. This establishes the expression text, not the numerical meaning of `sl`, `k2`, or the `p1q2` tokens. Skill-combine/passive/effect parameter tables and localization labels must be joined before interpreting these as damage, shield, duration or crowd-control formulas. Zero `iBaseDamage` values in these skill rows do not imply zero skill damage.

## Reproduction and remaining work

```sh
python3 tools/extraction/recover_tdr_layout.py /Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat /Users/teodev/Developer/hok-reference/recovered/tdr-file-inventory.json /Users/teodev/Developer/hok-reference/recovered/tdr-layout-candidates.json
python3 tools/extraction/decode_tdr_rows.py /Users/teodev/Developer/hok-reference/recovered/tdr-layout-candidates.json /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/tdr-decoded-candidates.json
python3 tools/extraction/decode_tdr_rows.py /Users/teodev/Developer/hok-reference/recovered/tdr-layout-candidates.json /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/tdr-decoded-alternative-equipment.json --table ResEquipInBattle=7fb95793cd97c71e
```

Metadata layout/attribute framing follows the primary [Il2CppDumper metadata declarations](https://github.com/Perfare/Il2CppDumper/blob/master/Il2CppDumper/Il2Cpp/MetadataClass.cs) and [attribute reader](https://github.com/Perfare/Il2CppDumper/blob/master/Il2CppDumper/Utils/CustomAttributeDataReader.cs). The tools independently read retained bytes and fail on mismatched extents, IDs or string references.

Remaining requirements are exact native field-offset verification, named table/path association and active mode selection, unresolved language coverage and runtime text selection, parameter/effect joins, and the native calculations that establish units and rank growth. No game/UI source was edited during this recovery.
