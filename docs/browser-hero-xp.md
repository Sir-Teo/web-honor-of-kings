# Recovered hero XP progression in Game

Configured Arthur, Angela and Hou Yi now initialize and progress with the recovered current XP profile. The first cost is160; level2 costs298 and level3 costs446, so reaching level4 from level1 requires904. The previous180-based estimated curve is removed from configured hero progression.

The [source proof](native-hero-xp-progression.md) joins named table158, registered48-byte record offsets, the complete current22,472-byte table,25 selected DataRefs, and the current hero169 scalar header. The actual selected rows have group1 and levels1–25; raw context selector0 and allocation Soul4 are separate values. Current hero169 has level1, cap15, XP0, threshold160 and growth enabled. The source default cap15 and unchanged max-level override0 for all three hero rows define the browser baseline. Per-actor remapping is disabled in the captured selector.

`advanceNativeHeroXpPrepared` preserves signed32 addition and comparisons, equality at the threshold, repeated subtraction and setter ordering. It emits same-cap refresh requests, including for zero awards when XP already equals the full bar. Reaching the cap refreshes the cap-level threshold before saturating XP. Negative scalar XP does not demote; signed overflow remains source arithmetic, rather than an invented clamp.

Game replays actual level changes through its existing stat growth, proportional damaged HP/mana rescaling and skill-point policy. Same-level cap requests update scalar XP without another point or stat increase. Unsupported fixture actors do not borrow a hero curve. Full native level-wrapper notifications and outer award shifts/reductions remain unfinished. The helper consumes the browser's prepared scalar delta; it does not turn the ordinary reward-share prefix into a certified native final XP award.

The four prepared ultimate/jungle scenes now request their level4 setup through the source cumulative utility. This keeps their intended actor levels stable when the normal curve changes. The prior2,262-test reward checkpoint remains an immutable historical record; its180-XP result of level2/XP0 is superseded by level2/XP20.

The [browser checkpoint](native-browser-hero-xp-validation.json) verifies:

| Scalar award from reset | Result | Skill points |
| --- | --- | --- |
| 160 | Level2, XP0/298 | 1 |
| 180 | Level2, XP20/298 | 1 |
| 904 | Level4, XP0/524 | 3 |
| 1,000,000,000 | Level15, XP2202/2202 | 14 |
| Additional1 at cap | Level15, XP2202/2202 | 14 |

The damaged Angela pools move from HP1331/3328 and mana224/640 to1409/3523 and240/685 at level2. At level4 they are1565/3915 and272/777. All three heroes pass targeted per-level ratio checks. The migrated prepared combat view still deals592 damage to configured266023:1 with the same two applied hurts. These are browser observations and source-formula checks, not paired native level-up execution.

All2,289 tests and the production build pass. Both final browser logs are empty. The [integration addendum](native-hero-xp-integration.md) preserves all earlier proof/checkpoint bytes and authenticates the changed Game and prepared-scene inputs.

After the production build, run `node tools/interaction/build-hero-xp-scene.mjs` and open `/dev-fixtures/hero-xp/` on the preview server to inspect scalar progression and damaged pools.
