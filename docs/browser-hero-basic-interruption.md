# Ordinary hero basic interruption

Delivered Arthur knockup reactions now stop the current ordinary basic root for Angela (14200/14201/14202), Arthur (16600/16601), and Hou Yi (16900/16901). An interrupted wind-up cannot release later. A projectile or Arthur hurt accepted before the stop keeps its independent lifetime, target and damage. Accepted cooldown and replacement state survive the stop.

Game tracks the latest accepted ordinary root by identity. Older completion cannot clear a newer owner. A successful other skill invalidates this prepared producer; rejected input leaves it intact. Death ends every old basic parent before possible revival. This does not establish cancellation behavior for charged attacks, strengthened attacks, S1 volleys, beams or other abilities.

Ranged parents now remain alive after release through their declared Action lifetime: 1166 ms for 14200/14201, 1233 ms for 14202 and 1300 ms for 16900/16901. Arthur retains its existing 1500 ms parent. Ranged movement locks use the authored 0..350 Action-ms window; Arthur uses 0..500. Entry is positive, the endpoint is inclusive, and completion requires crossing the declared lifetime. Installed root rate controls these clocks; children retain their own clocks. No additional timer or dependency was added.

`public/reference/native-combat/hero-basic-interruption.json` associates the seven exact source table rows (kind at 0x60 is zero), authored Forbid records and lifetimes with existing ordinary Skill factory and executed reaction-stop evidence. Regenerate using `tools/extraction/build_native_hero_basic_interruption.py`; unchanged output is reused. This is a source association, not a new native execution capture. Historical validation documents continue to describe their captured revisions.

The admitted Game profile supplies current ordinary slot 0 and no external delaySkillAbort (AD) contributor. All seven authored Forbid records omit that flag. The separate forbidSkillAbort mask does not prevent this reaction stop. The existing delayed AD-true/AC path, actual native current-slot publication, observer mutation/reentrancy, dynamic overrides and cross-family global scheduling remain outside this profile.

Focused regression: `npm run test:game -- hero-basic-interruption`. The tests cover all seven roots before and after child acceptance, strict lifetime and movement boundaries, stale completion, accepted/rejected later skills, immunity/death and actual incoming Arthur ultimate delivery. This change makes no mobile performance claim; physical-phone benchmarking remains separate.

## Verification

All 3,186 tests, smoke/TypeScript and the Pages production build pass. The affected gameplay batch passes 64 tests. Regenerating the source association writes zero files; preparation reuses all 237 meshes. Delivery contains 5,322 files / 769,252,961 bytes, including the 22,315-byte association outside gameplay imports. Entry is `index-CYyi2t0K.js`, with runtime `match-runtime-CebUPsWW.js`.

Owned desktop Chrome runs actual incoming Arthur casts against all three ordinary hero wind-ups through Vite Game modules. Each stops once before release, enters Stun at height 495 raw and leaves the original attack victim undamaged. Separate post-release checks for all seven roots retain their accepted damage (333). These checks use isolated prepared positions and disabled unrelated systems; they are not native captures or UI recordings. There are no page errors, and the owned browser and temporary profile are cleaned up.

All 15 earlier saved minion/jungle recipes still match through the shared replay engine. Three 180-second seed-42 full worlds complete 2,728 paired frames each, with 81/79/83 actors for Arthur/Angela/Hou Yi. Ignored receipts use `artifacts/performance/hero-basic-interruption-*`. Changed world outcomes are expected from the new ranged movement locks; these runs establish completion, not native equivalence or a CPU improvement.
