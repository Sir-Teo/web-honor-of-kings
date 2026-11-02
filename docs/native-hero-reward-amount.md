# Hero reward amount getter

`nativeHeroRewardAmountPrepared` ports the amount arithmetic at `26afea4`. It returns a getter amount, before allocation, recipient selection and downstream income modifiers. It is not yet called by `Game.killUnit`, whose hero rewards remain practice constants.

The existing [XP progression proof](native-hero-xp-progression.md) retains complete source-equal table158 rows. Their other named fields provide defeated-hero reward inputs: group1 levels1–15 have base XP48–440, gold150–200, extra XP0 and extra gold75. The helper exports these rows without copying the large proof into the gameplay bundle.

The getter obtains a victim state from the valid controller reference's word664, searches the modifier vector with original `26b0224`, and defaults to coefficient10000 when no row matches. It reads XP at raw row0C/10 or unsigned16 gold at20/22. Multiplication keeps the low32 bits and divides them as **unsigned** by10000, rounding down. This differs from the signed ordinary creep getter. The extra field is added afterward with low32 wrap when the separate team-statistic branch sums team1 and team2 to exactly one. Original `3d9d99c→2c76c94` aggregates member word214. Its named statistic and update ordering remain unbound; the condition is not admitted as a generic solo-kill or last-hit bonus.

The reproducible proof is `public/reference/native-entities/hero-reward-amount.json`. Run:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hero_reward_amount.py
node --test tests/native-hero-reward-amount.test.mjs
```

The 147 local Unicorn fixtures execute original amount, state-reader/row lookup, manager-reference and team-statistic aggregation instructions. They cover 15 levels, both reward kinds, extra branch, modifier lookup fallback/negative keys/missing keys, invalid references, missing level rows, invalid kind, signed inputs and unsigned overflow. Logging and level getter/row lookup endpoints are prepared. State/controller references, team/member collections and statistic words are prepared memory. These are not observations of current native awards. No native target is executed.

The default IncomeProxy first callable statically traces through member-function pair49f1960, `2cdf6a0→2cdf658`, IncomeRule entry3 and `4a7de28→26afea4`. The alternate config928 branch and current selection remain unobserved. Candidate SoulAddition table174 source `73f85da641606be3` has not been bound to its installed DT table and registered offsets, so its rows are not admitted as current state modifiers. The retained recipient dispatcher data also needs independently initialized bytes; a plausible XOR decode is insufficient. Group4 hero allocation rows403/420 are authenticated configuration, but current hero selection, assist history, contribution selection and final modifier/setter behavior still need their own joins before changing the live hero payout.
