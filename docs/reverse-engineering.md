# Honor of Kings reference investigation

Inspected 2026-10-27 with [morluto/rea](https://github.com/morluto/rea), REA 6.4.0. This ledger separates package observations from published gameplay descriptions and original browser design.

## Acquisition

The [iOS listing](https://apps.apple.com/us/app/honor-of-kings/id1619254071) was accessible. No public IPA URL was obtained from that listing; no Apple account, device extraction, decryption, or modified IPA was used. Android was the fallback.

The [publisher homepage](https://www.honorofkings.com/global-en/) loads `/scripts/apk-download.js`, whose `ApkInfo.EN` supplied this [official APK](https://www.honorofkings.com/download/HonorOfKings_App_Android_12.1.1.6_r5193994_4101_EN_rw.apk). It was downloaded without executing or installing it.

| Property | Observed value |
| --- | --- |
| Local file | `/Users/teodev/Developer/hok-reference/HonorOfKings_App_Android_12.1.1.6_r5193994_4101_EN_rw.apk` |
| Size | 670,177,797 bytes |
| SHA-256 | `1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f` |
| Manifest package | `com.levelinfinite.sgameGlobal.midaspay` |
| Manifest version | `12.1.1.6`, code `970101066` |
| SDK declarations | minimum 22, target 36 |
| Internal resource revision | `5193994` |

The older APKPure artifact in ignored `artifacts/` is a different distribution: 650,109,777 bytes, SHA-256 `b53aec36880d36121fd965071e834feea6f0cce2d3132b7e97115617c5c9a56d`. Matching version labels do **not** establish byte or signature equivalence. The official download is the preferred reference.

## REA evidence and coverage

- Official artifact inspection: `ev_c9e060f084efa8cbd306c5f42035e278de50626b1a639f4012c72afab9e26d6b`.
- Nested inventory: `ev_82702e8a06da9146ce7ecc55d0fad95dc1b5d212e226941fb88e86ddcf38fbf3`.
- Inventory contains 2,130 content nodes, 2,206 occurrences, 2,205 edges. ARM64 and ARMv7 `libunity_cp.so` / `libil2cpp_cp.so`, Unity data, Android manifest, and configuration entries are present.
- Complete retained evidence bundle: `/Users/teodev/Developer/hok-reference/rea-official-evidence.bundle.json` (two records).

REA verified selected archive-member hashes. A separate local, bounds-checked binary XML reader decoded the manifest attributes above; these semantic values were **not** produced by REA's Android decompiler. Reader and JSON result are under `/Users/teodev/Developer/hok-reference/tools/manifest_summary.py` and `/Users/teodev/Developer/hok-reference/official-manifest-summary.json`.

Direct inspection of hash-verified resource bytes found:

| Member | Finding | SHA-256 |
| --- | --- | --- |
| `assets/Config/Version_hok.txt` | code 12.1.1, resource 6, build 6 | `ba33efd3c511a3b0ace2a9eae43d5269ad6626e441a4aa315d4e5a7091454bff` |
| `assets/Config/Revision.txt` | revision 5193994 | `b44620a366bfc1fad75d84238112978724ffd871b66bdf8b6098e6a82b06a217` |
| `assets/bin/Data/boot.config` | fullscreen startup declared | `f8ae22996830fe4342d709aced9d3f9ac06c49463c56ad2c44f2d73f380dbfa0` |
| `assets/hok_only/Common/Config/GlobalLanguage.json` | English default; includes simplified/traditional Chinese and other language identifiers | `af7c7287fba7b49a0f8dd474065f378940e11a4ce78c4b73088408a83d708edf` |

These observations support package identity and technology/layout only. They do not establish combat rules, economics, camera behavior, network protocols, or exact visual appearance.

## Gameplay references for the browser implementation

The publisher [homepage](https://www.honorofkings.com/global-en/) describes five-player teams, lane roles, defensive towers, jungle monsters, river bushes, and the enemy crystal objective. Its [App Store description](https://apps.apple.com/us/app/honor-of-kings/id1619254071) corroborates the three-lane format.

The distributor's [Epic Games Store beginner guide](https://store.epicgames.com/news/honor-of-kings-guide-tips-beginning-mobile-moba-players?lang=en-US) describes gold-funded equipment during matches, skill points on leveling, two normal skills and an ultimate, tower progression with minion support, and recall/recovery/base healing. Those descriptions guide the broad feature set. They are published guidance, not APK-derived behavior or runtime observations.

The browser game's hero kits, item identities/stats, prices, cooldowns, recall duration, skill-rank thresholds, level-four ultimate gate, AI, structure protection formulas, and rendering are original implementation choices. Exact parity has not been established. No proprietary models, textures, sounds, code, or server connections were imported.

## Remaining limits

REA reports Android class/method/resource decoding unavailable because its JADX/Apktool providers and Java runtime are not configured. That earlier session did not establish a native provider. The subsequent fidelity investigation found Hopper available; see [the current fidelity ledger](fidelity.md). No unrelated engine/toolchain installation was performed. Static ZIP inventory excludes APK Signing Block bytes from member occurrences; APK signatures were not verified. The package was never installed or run. Authentication, online multiplayer, full roster/assets, and live-game timing/balance were not covered by that static investigation. They remain required, unverified areas of the active fidelity goal. The REA target was closed after evidence export.
