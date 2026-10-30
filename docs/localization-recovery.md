# Packaged English localization recovery

The global Android APK's separate resource volume `2000000000` contains the actual English text index. This resolves the previously missing language join; it was not stored in the main volume's appended TDR dictionaries. Recovery is static and build-bound. No application code was executed or edited.

## Source chain and checked framing

The official APK is SHA-256 `1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f`. Its `assets/bin/Data/Package/builtin/2000000000/` pair was extracted and reconstructed with `tools/extraction/qtsk_db.py`:

| Source | SHA-256 |
| --- | --- |
| `2000000000.db` | `48fe774138765358a5d69576c51e6137459a73d54e7f1d17e42be0b497fb873b` |
| `2000000000_0.db` | `884d4d3c42f04c0a7d465b349fc553d3fdfb7b28f288c442e716b9054c08fbe8` |
| Reconstructed `3cd364534e742e9d.bin` | `9e7f905ccddb6fe516c68d0510f85b0d26a55f83772055e6ed39f6c7ad90e363` |

The volume reconstructs 129 ordinary files; its one remaining index record is the separately identified special record. The text resource is 8,112,482 bytes. Five little-endian `u32`s contain `[fileLength, 10002, entryCount, poolEnd, extraCount]`, observed as `[8112482, 10002, 170676, 8112482, 0]`. Starting at byte 20, 170,676 twelve-byte entries contain a `u64` identifier and absolute `u32` text offset. Identifiers are strictly increasing and unique. Every offset is in the text pool, every referenced string terminates before EOF, and every string decodes as UTF-8. The pool starts at byte 2,048,132; 82,427 distinct text offsets are referenced. Shared offsets explain repeated translations.

`tools/extraction/decode_localization_table.py` checks exact file digests, supported framing, index bounds/order, complete hero-name dictionary framing, native string references and metadata field declarations. It retains index row, index byte offset, and text byte offset with each resolved `StaticStringId2`. It does not need to reverse the identifier hash to perform this exact identifier join.

## Hero-name indirection

`ResHeroCfgInfo.strIdName` commonly resolves to a placeholder such as `{Hero_142}`, rather than the final display name. A separate TDR at key `4a4e9ecd98a6e614`, SHA-256 `89a38342b1cab88f76fa7dd6a53be44b98182564fd4a1c7297b5a016d417c5c5`, supplies the second join.

Its 220 rows have stride 72. The field declarations match `ResData.ResHeroNickNameInfo` in the retained IL2CPP v29 metadata: `dwHeroLabelID`, `bLanguageID`, then eight string identifiers. Reconstructed offsets are 0, 4, and 8 through 64 in eight-byte steps. The first two identifiers are localized; the remaining six are ordinary appended-dictionary identifiers. Every nonzero identifier validates against the appropriate text source. The appended dictionary has 80 entries and consumes EOF exactly. Native explicit field-offset arrays remain unrecovered, so the field layout is still labeled a validated candidate.

There are 137 selector-zero rows and 83 selector-three rows. Both variants are preserved; no runtime language-enum meaning or selector precedence is asserted. Selector-zero rows establish these exact joins:

| Hero ID | Internal Pinyin from hero table | English name | English nickname |
| --- | --- | --- | --- |
| 142 | `CaiWenJi` | Angela | Scorchette |
| 166 | `YaSeWang` | Arthur | Paladin |
| 169 | `HouYi` | Hou Yi | Solarus |

This is a package-derived identity association, not a translation guessed from Pinyin. Name variants cover 133 of the 206 candidate hero rows; this does not establish that all 206 are playable in the active mode.

## Skills, equipment and parameter labels

The language join resolves all nonzero localized fields in the selected three heroes, their twelve passive/active skill rows, and equipment IDs 1111–1113. [Selected inspectable rows](localization-selected-rows.json) retain source table hashes, row indices/offsets, text index provenance, the original templates and nested parameter descriptions.

| Hero | Passive | Skill 1 | Skill 2 | Ultimate |
| --- | --- | --- | --- | --- |
| Angela | Flame Incantation | Scorching Barrage | Chaos Cinder | Blazing Brilliance |
| Arthur | Holy Vanguard | Valiant Charge | Whirling Strike | Might of Excalibur |
| Hou Yi | Chastising Shot | Arrow Volley | Afterglow | Burning Sun Arrow |

Equipment 1111 resolves to **Iron Sword**, with the literal description `PATK +20`. This names the candidate row but does not select between equipment table variants with different prices.

Numbered placeholders, hero placeholders, `<color>` markup and `[Grm:Qty ...]` expressions are preserved. They are templates, not formatted live UI. Nested `astSkillPropertyDescInfo_bytes` records now join real labels. For example, Arthur skill 16610 pairs **Cooldown** with base string `800` and growth string `-60`; another entry is **Base Damage**, backed by named parameter references. The skill scalar fields separately contain `8000` and `-600`. The label is established; exact scaling, rank arithmetic and native formatter behavior still require code tracing.

Across the primary decoded hero/skill/equipment candidates, 20,693 of 21,493 nonzero localized references resolve. There are 744 distinct unresolved identifiers, retained explicitly. Per-table resolved/reference counts are 16,208/16,756 skills, 1,477/1,523 heroes, and 3,008/3,214 equipment. Missing text does not prove a row is unused. Runtime patch/language selection remains unobserved.

## Reproduce and reuse

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/qtsk_db.py /Users/teodev/Developer/hok-reference/localization/2000000000.db /Users/teodev/Developer/hok-reference/localization/2000000000_0.db /Users/teodev/Developer/hok-reference/localization/volume-2000000000
python3 tools/extraction/decode_localization_table.py /Users/teodev/Developer/hok-reference/localization/volume-2000000000 /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat /Users/teodev/Developer/hok-reference/recovered/tdr-decoded-candidates.json /Users/teodev/Developer/hok-reference/localization/localized-tdr-tables.json --selected-output docs/localization-selected-rows.json
```

The reconstruction command requires a fresh output directory; reuse the retained volume for subsequent joins. Complete joined tables remain outside the repository in `localization/localized-tdr-tables.json` (about 93 MB). An alternative equipment output is `localized-tdr-alternative-equipment.json`. Entity candidate joins are in `localized-entity-tables.json`; only 1,758/3,282 entity references resolve and 1,524 distinct identifiers remain missing. These outputs retain native fields, templates and unresolved IDs. They should be read selectively rather than copied wholesale into browser startup data.

Additional small packaged volumes yielded English mail-text overrides using the same version marker; they did not resolve the selected hero/skill identifiers. The catalog's 23 `LocalText` TextAssets are bootstrap/update/error strings, not the main combat localization source. No 1.4 GB object inventory was loaded.
