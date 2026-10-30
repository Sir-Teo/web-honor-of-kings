# Native roster and equipment reference data

`public/reference/native-roster/roster.json` is a compact, source-bound reference dataset from the retained global Android APK **12.1.1.6**. It is not a claim that every included row is released or playable. No game/UI source was changed to create it.

## Coverage and availability evidence

The dataset retains all 206 candidate `ResHeroCfgInfo` rows, 133 with localized hero-name variants, 154 `ResHeroShop` rows, 719 unique skill rows referenced by hero slots, and both separately labeled equipment candidates: A has 660 rows; B has 450. Native field names, raw units, localization identifiers, text offsets, source table hashes, row indices and row byte offsets remain available. The JSON is approximately 5.2 MB; full 93 MB intermediate localization output is not copied into the application.

Hero-shop source key `a908cdb91bbf1a89`, SHA-256 `496958695f7d59687c4b732994109094bd866d5a26c9315da906ceb4aa4e3b6e`, has 154 rows of 376 bytes and a fully consumed 116-entry appended dictionary. It is the only retained TDR matching the recovered `ResHeroShop` memory-row size. Its decoded fields include `bShowInShop`, `bIsTrainUse`, `bIsPkAIUse`, `bIsBanForFormalSvr`, `bIsBanForExperienceSvr`, `dwReleaseId`, and literal on/off date strings. These values constrain a useful reference list much more than whether a name exists.

A reproducible **static reference filter** requires:

1. A selector-zero English name from the packaged hero-name table.
2. A shop row with `bShowInShop == 1` and `bIsBanForFormalSvr == 0`.
3. Literal `YYYYMMDDhhmmss` strings bracketing `20261027235959`.

This yields **120 rows**, compared with 121 shop-show rows and 133 named hero candidates. Yaojin (144), for example, has a show flag but an on-time string of `20280101000000`, so it fails this date filter. The dataset retains that row and its raw evidence. Server release gates, region, ownership, experiments, current hot patches, timezone interpretation and live roster visibility were not resolved; the filter is named for exactly what it checks.

Equipment mode selection remains unresolved. Neither variant is silently substituted for the other. Item descriptions, prerequisite strings, icon identifiers, raw prices/stats/flags and nonzero nested passive/effect/active records are preserved. Skill templates retain numbered parameters, hero substitutions and grammar markup rather than inventing evaluated values.

## Independent registered field-offset checks

`public/reference/native-roster/field-offset-validation.json` records passive reads of the authorized Android process's registered field-offset arrays. It checks 170 hero fields, 170 skill fields, 82 equipment fields, 69 shop fields, and all 10 hero-name fields. Every registered offset equals the reconstructed TDR-relative offset plus a uniform **8**; there are no field-specific mismatches. The meaning of that bias is not assigned here. Constants are excluded from the relative-field comparison.

The active decoded library and metadata were separately hash-verified against the retained APK .6 inputs. The running application had already auto-updated its **asset patch to .7** before observation. Accordingly, these checks corroborate registered code/metadata layouts, not byte equality between live .7 table data and the static .6 sources used in this reference. The raw process captures and SHA receipts remain under `/Users/teodev/Developer/hok-reference/android-runtime/field-offsets/`. No ptrace attachment, target call, process freeze, memory write or UI action was used for these reads.

This narrows the earlier provisional-layout limitation substantially. Anonymous table-to-named-loader association, exact active mode selection and native formatting/calculation semantics remain separate questions.

## Packaged portrait candidates and stronger UI associations

`public/assets/native/roster/manifest.json` records **69 decoded PNGs covering 43 named hero candidates**, totaling approximately 1.8 MB. These are actual packaged textures, not generated artwork or website URLs. The manifest records serialized file hashes, string object IDs, exact Sprite → Texture references, texture formats, stream paths/keys/hashes, checked byte ranges, payload hashes, decoded PNG hashes and native sprite rectangles.

There are two clearly separated association levels:

- **25 candidates across 19 heroes** have actual packaged UI-image paths and component → Sprite → Texture references. The literal paths include the native `Assets/Art_Resources/HOK/UI/SystemRes/900_HeroIcon/...` families. Additional heroes include Xiao Qiao, Zilong, Lady Sun, Luban No.7, Gao, Arke, Zhou Yu, Dian Wei, Di Renjie, Mai Shiranui, Consort Yu, Kaizer and Arli. No hero name was guessed from the face artwork.
- Other candidates join a nonzero `ResHeroCfgInfo.strIdImagePath` to a named native Sprite and its exact Texture reference. These remain **candidates** because their exact source path, UI family or active variant has not been bound. A numeric name alone is not promoted to a proven portrait association.

The discovery scanned 117 serialized files with matching literal UI path families and recovered 328 UI-image component associations, with zero discovery errors. Generic image key `0` is explicitly excluded; it is not treated as a hero portrait. Asset export completed without decode errors. Every PNG path/hash was rechecked, and a contact sheet was visually inspected.

**Some identical image keys have visibly different source variants, not simply different resolutions.** The manifest retains all variants and does not choose one based on size. Consumers should prioritize exact prefab associations and keep remaining candidates labeled. The remaining named heroes lack a sufficiently bound embedded portrait in this bounded search; a native dynamic-path resolver or downloaded resource evidence is still needed. PNG cropping metadata is retained, but packed rotation and polygon clipping are not guessed.

## Reproduction

All tools use retained local sources. Unity extraction uses the external task environment and packaged exact type trees; it does not load the 1.4 GB object inventory.

```sh
python3 tools/extraction/recover_tdr_layout.py /Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat /Users/teodev/Developer/hok-reference/recovered/tdr-file-inventory.json /Users/teodev/Developer/hok-reference/recovered/hero-shop-layout.json --type ResHeroShop
python3 tools/extraction/decode_tdr_rows.py /Users/teodev/Developer/hok-reference/recovered/hero-shop-layout.json /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/hero-shop-rows.json --table ResHeroShop=a908cdb91bbf1a89
python3 tools/extraction/recover_tdr_layout.py /Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat /Users/teodev/Developer/hok-reference/recovered/tdr-file-inventory.json /Users/teodev/Developer/hok-reference/recovered/hero-name-layout.json --type ResHeroNickNameInfo
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/discover_roster_image_associations.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/localization/portrait-prefab-associations.json
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_roster_assets.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/localization/localized-tdr-tables.json /Users/teodev/Developer/hok-reference/localization/portrait-prefab-associations.json public/assets/native/roster
python3 tools/extraction/build_native_roster_reference.py /Users/teodev/Developer/hok-reference public/assets/native/roster/manifest.json public/reference/native-roster
```

The last command reuses retained process-read receipts rather than touching a new process. Its validation fails if registered relative offsets disagree. Original resource acquisition, table recovery and localization framing are documented in `reverse-engineering.md`, `table-recovery.md` and `localization-recovery.md`.
