# Native UI font and glyph evidence

`public/assets/native/fonts/manifest.json` records recovered outline fonts, bitmap-number fonts, TextMeshPro font assets, atlas textures and exact UI-label references. The smaller `public/reference/native-fonts/bindings.json` contains font summaries and 114 selected bindings. All sources are from retained APK **12.1.1.6**; runtime asset patch .7 was not merged. Application source changes are separate from this extraction.

## Outline fonts and actual label bindings

The resource-volume catalog contains 19 `Font` objects: 16 have embedded SFNT outline data and three are bitmap-only. A further `Font` at object ID 10102 comes from the APK's `assets/bin/Data/unity default resources`. This exact file is 912,312 bytes, SHA-256 `274a7bb2a98872dd4e60fcf89bd2bbe27bfbd414ce341559fe86709b4788b6ca`. Native UI references explicitly name `Library/unity default resources` and object 10102; the recovered object is named `LegacyRuntime` and its embedded font parses as **Liberation Sans**. It was not replaced by a guessed Arial font.

Seventeen original TTF/OTF files and seventeen derived WOFF2 files were exported. The embedded bytes are retained unchanged; each derivative records its original SHA-256. The complete manifest preserves serialized file/object identities, source file hashes, native line/size/ascent/descent metrics, style flags, declared fallback references, character rectangles and kerning data.

| Native asset | Parsed SFNT family | Original bytes | WOFF2 bytes | Actual native association examples |
| --- | --- | ---: | ---: | --- |
| `EN` | HOK-text, Regular | 169,472 | 63,508 | Hero-selection skill cooldown/detail labels; battle monster-event timers |
| `EN_Bold` | HOK-title, Bold | 167,576 | 63,360 | Hero-selection skill names; battle signal labels `Enemy` and `Our side` |
| `EN_Art` | Radikal Medium | 62,696 | 22,128 | Additional native UI labels, preserved with exact source references |
| `LegacyRuntime` | Liberation Sans, Regular | 50,788 | 24,520 | Five labels explicitly referencing builtin Font 10102 |

For example, `Form_HeroSelectNormal/Center/Other/SkillList/JobSkillDetail/SkillNameTxt` points to `EN_Bold`; its `CDTxt` and `DetailTxt` siblings point to `EN`. The normal battle-state prefab's `TopCommon/GameEvents/bigMonsterEvent/zhuZai/die/Text` points to `EN`, with native size 16. These are component → Font object references, not font-name matches or guesses based on screenshots. The manifest retains the exact hierarchy paths, component IDs, font object IDs, font sizes, alignment, best-fit/overflow/rich-text flags, colors and serialized placeholder text.

The bounded selection covers four known battle prefabs, UI prefabs discovered through native hero-image associations, and files containing references to the recovered SDF font-asset IDs. It resolves **all 4,478 selected UI/TMP font references**, with zero export errors. It does not claim to enumerate every label in the entire game. Static defaults do not prove the active locale, font localization override, current UI variant or runtime text.

`GameFont`, `GameFontYaHei` and `EmptyFont` retain their own embedded source and fallback declarations. They are not silently equated with the English fonts. A general browser font policy remains an implementation choice beyond these individual bindings.

## Bitmap number fonts

Three fonts have no embedded outline data. Their actual chain is **Font → default Material → `_MainTex` → Texture2D**, with the material texture reference and checked stream bytes retained:

| Asset | Atlas size | Character rectangles | Observed native use |
| --- | --- | ---: | --- |
| `CustomFont_2` | 256×240 | 10 | `Form_Loading/.../TeamLV/TeamLevelText` |
| `CustomFont_3` | 96×88 | 10 | `Form_Battle/Center/PVPTopRightPanel/MultiCampTime/Extend/TxtTime` |
| `CustomFont_4_LBSRank` | 41×61 | 12 | Native hero/player rank-number labels |

The fonts declare ASCII start offset 48. Their original character indices, UV rectangles, vertex dimensions, advances, padding, case-conversion fields and flip flags remain in the manifest. Atlas bounds and output hashes were checked. No TTF was synthesized from these sprites, no glyph crop was guessed, and their loading/team/rank uses are not generalized into a claim about all battle health bars or hero-level labels.

## TextMeshPro SDF assets are separate

Two native `FloatText SDF` font assets contain 512×512 **Alpha8** atlases, materials and legacy glyph metrics: 118 glyph records at native point size 47, and 391 records at point size 15. Their `m_SourceFontFile` references are null and their source-font GUID strings are empty. A similarly named outline font was therefore not substituted.

The `FloatTextperformance/FloatText_Trans/Text` and its icon label explicitly reference the 118-record SDF asset, source key `2fdb5b151ddc82fb`, object `-570901110085578485`. Both associations are preserved. The second SDF asset is inventoried separately; its presence does not establish an active use in those labels.

The PNGs preserve the Alpha8 channel: RGB is black and glyph distance information is in alpha. An alpha-channel preview was visually inspected. Proper rendering requires the material/SDF interpretation; these files are neither ordinary outline webfonts nor ready-made colored text images. The manifest preserves material properties, glyph tables, legacy metrics, atlas size/padding/render-mode fields and exact texture references.

## Validation

- All 17 embedded SFNT files passed the already-installed `fc-scan` parser and `woff2_compress` encoder. Their command receipts, parsed family/style/PostScript names, exit codes and derivative hashes are retained. FontTools and OTS were unavailable; no global software was installed.
- All 120 referenced serialized source file hashes matched the retained catalog or original APK member. Every exported TTF/OTF, WOFF2 and all five atlas PNG hashes/local paths were rechecked.
- The browser inspector at `?inspectFonts=1`, implemented separately in `src/native-font-viewer.ts`, called `document.fonts.load` for regular `16px "Native HOK Text"` and bold `700 18px "Native HOK Text"`. Each returned one loaded face. The visible sample/status was checked; its screenshot is retained at `/Users/teodev/Developer/hok-reference/browser-proof/native-fonts.png`.

The browser check covers the two faces used by the browser implementation, rather than claiming browser rendering validation of all 17 exported fonts.

## Reproduce

The builtin file is the unchanged APK member named above. The extraction command reads retained local resources and exact packaged type trees; it does not load the 1.4 GB object inventory or execute target code.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_fonts.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/localization/portrait-prefab-associations.json public/assets/native/fonts --builtin-resources /Users/teodev/Developer/hok-reference/localization/unity-default-resources.bin
python3 tools/extraction/summarize_native_fonts.py public/assets/native/fonts/manifest.json public/reference/native-fonts/bindings.json
```

The complete manifest keeps outline fonts, bitmap atlases, SDF resources and their bindings distinct. Native layout/runtime selection and exact rasterization still require their own evidence.
