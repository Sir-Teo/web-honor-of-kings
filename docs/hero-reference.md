# Official hero reference and implementation boundary

Captured on 2026-10-27. This replaces the invented Aureon, Lyra, and Kael kits with observed Honor of Kings hero identities and qualitative behavior. It does not establish numerical or visual parity with the downloaded APK.

## Global publisher evidence

The publisher's [`heroes.json`](https://www.honorofkings.com/data/heroes.json?v=1.1) and homepage JavaScript link the roster to the official CAMP encyclopedia. The actual browser visit redirects each entry into the current `/h5/app/index.html` application.

| Hero | ID | Official entry | Observed lane / role |
| --- | --- | --- | --- |
| Arthur / 亚瑟 | 166 | [CAMP Arthur](https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=166) | Clash Lane / Fighter |
| Angela / 安琪拉 | 142 | [CAMP Angela](https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=142) | Mid Lane / Mage |
| Hou Yi / 后羿 | 169 | [CAMP Hou Yi](https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=169) | Farm Lane / Marksman |

`public/reference/official-heroes/global-hero-facts.json` retains the names, selected descriptions, tags, observed image URLs, source URLs, region, and version-match status. All four skill selectors were visited for all three heroes. Skill-panel screenshots are saved outside the source tree at `/Users/teodev/Developer/hok-reference/hero-screenshots/{arthur,angela,hou-yi}-{0,1,2,3}.png`. The zero-index panel is the passive. These are direct DOM/screenshot observations, separate from REA package evidence.

CAMP exposes broad descriptions, not numerical cooldown/mana/damage/rank tables in these panels. The visible Basic selector did not expose more numerical fields. A direct unauthenticated POST to the public page's `getherodataall` / `getherointro` endpoints returned HTTP 403. The normal browser page loaded successfully; no access control was bypassed and no account was used.

## Qualitative gameplay changes

- Arthur now gains a temporary speed boost and an enhanced next basic attack that closes the gap and silences; his second skill follows him with repeated nearby damage, and his ultimate targets an enemy hero for a leap and crowd control. His passive adds health recovery, with increased recovery while slowed.
- Angela now launches several fireballs, follows a cinder projectile with stun and a slowing area, and channels a directional damage beam while gaining a shield and control immunity. Skill hits build damage and movement bonuses. The invented gravity well is removed.
- Hou Yi now builds attack-speed stacks and multi-shot attacks. Arrow Volley enhances basic attacks and adds targets; Afterglow is an area slow; Burning Sun Arrow travels through minions to hit and stun an enemy hero, with an explosion. The invented binding arrow and arrow-rain ultimate are removed.

The beam's direction, timers, damage tick cadence, shield amount, durations, counts, movement bonuses, slow strength, stacking caps, and travel-distance-to-stun relationship remain simulator choices pending exact build data. `src/heroes.ts` labels numerical fields as `uncalibrated`; `src/game.ts` groups timing choices in `UNC` and comments on uncalibrated formulas. Arthur's invented mana model was removed after official global demonstration frames showed no MP bar; the China official page independently corroborates zero resource costs. This is cross-source evidence, still not exact APK-version proof. Other constants were not silently copied from the China website.

## Image acquisition

`public/reference/official-heroes/asset-manifest.json` records 27 retained images with source URLs, sizes, SHA-256, hero IDs, source pages, region, and asset purpose.

- Global homepage portraits: `https://www.honorofkings.com/img/hero/{id}.jpg` and `/img/hero/m/{id}.png`, paths constructed exactly by the published homepage script. The mobile `.png` URLs serve JPEG bytes, so saved files use `.jpg`.
- Global CAMP skill icons: URLs observed in the actual DOM under `/Global/Common/UGUI/SystemRes/902_HeroSkillIcon/`.
- Global CAMP hero covers: exact DOM-observed cover image URLs.
- Official World of Honor of Kings hero pages provide full-size splash images and framed circular hero compositions. The latter have some transparent edges but are **not** clean full-body character cutouts. They are named `*-render.png` for existing source integration, with their actual purpose recorded in the manifest.

Raw publisher page and script snapshots used during discovery are retained at `/Users/teodev/Developer/hok-reference/official-hero-source/`. They are not shipped in the browser application's public tree.

Verify retained image integrity with `node scripts/verify-hero-references.mjs`. This checks saved bytes against acquisition hashes; it does not prove the images match a particular installed build or native screen composition.

## Separately retained China evidence

`public/reference/official-heroes/china-hero-facts.json` records the skill names, descriptions, cooldown strings, and mana strings published on the [China Arthur](https://pvp.qq.com/web201605/herodetail/166.shtml), [Angela](https://pvp.qq.com/web201605/herodetail/142.shtml), and [Hou Yi](https://pvp.qq.com/web201605/herodetail/169.shtml) pages. These are explicitly tagged `China public website`, with global APK-version match unverified. They are a separate comparison source and are not treated as authoritative global 12.1.1.6 balance data.

## Verification boundary

Twenty-one simulation tests currently pass, including qualitative checks for each kit, status effects, beam geometry, minion-skipping ultimate collision, and utility behavior. TypeScript compilation passes. These are browser implementation regression tests, not differential tests against the native game. Full fidelity still requires build-specific numerical data, native runtime measurements, models/animations, effects, exact map geometry, and side-by-side screen/behavior comparisons.

## Official native demonstration videos

The CAMP Skills video card and its four skill selectors were visited through the normal publisher UI. Each selector exposed a `<video src>` under `https://res.sgameglobal.com/Global/EN/Video/HeroSkill/{heroId}/{skillId}.mp4`. All twelve observed URLs were downloaded into `/Users/teodev/Developer/hok-reference/hero-videos/`; the source/hash/byte/path ledger is `/Users/teodev/Developer/hok-reference/official-hero-videos.json`.

Arthur's global demonstration has no MP bar under the hero's HP; frame 2.0 s of `arthur-1.mp4` is retained as `arthur-charge-frame.png`. This supports removing the invented mana display/model, with China official zero-cost rows as corroborating evidence. A level-15 charge cooldown label of 5 is visible, but skill rank and cooldown reduction are not proven, so it is not used to infer rank-one cooldown. The video is publisher-recorded native gameplay; its build identity is not bound to the downloaded APK. See the separate native-video measurements ledger for timing observations.

The overhead HUD now follows this source's green player HP, blue allied HP, red enemy HP, segmented bar, and black circular level badge. MP is shown only for heroes with a resource. Geometry and tick segmentation remain pending exact HUD calibration. Procedural character models and map geometry remain unresolved fidelity gaps.

## Equipment source boundary

The observed global CAMP pages for all three heroes expose Skills and Basic views but no Equipment/Build view. The downloaded page renderer includes the Equipment section only when its `strategyData.suitStrategy` list is nonempty. No global equipment names, costs, or stat rows were exposed through these visits. Invented equipment remains a known gap pending global native table/localization recovery; China item values are not used as substitutes.
