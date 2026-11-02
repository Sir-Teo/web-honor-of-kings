# Hero basic-attack critical hits

Critical-rate equipment now affects ordinary Arthur166000, Angela142000 and Hou Yi169000 basic attacks against heroes, plus Arthur's charged base packet and Hou Yi's strengthened, volley and extra physical arrows. Buying, consuming recipe ingredients and selling update the source Property6 equipment accumulator. A released ranged arrow retains its prepared rate/effect when its item is sold; Arthur retains the query-time snapshot in its ordinary deferred hurt request. Charged166100 samples at its positive amount tick. These snapshot phases follow the existing browser physical-amount phases; native snapshot timing is still unjoined.

The three source hero rows have critical rate0 and critical effect8500. Property6 has no upper row in the selected Map20011 policy0; Property12 caps at15000. VirtualA8 returns Property12 total unchanged, while virtualA0 returns the separately initialized Property45. With the admitted neutral Property45/11/23/24 values, absent event hooks and ordinary status filter, the original probability reduces to `rate > returnedU16`. A successful ordinary critical returns the nonnegative effect as an additional basis factor. Thus8500 scales172 to318 and333 to616 before armor, shield and HP processing. It does not imply a universal double-damage multiplier.

The runtime uses a browser uniform draw over0..9999, seeded by the existing simulation session. The native RNG algorithm and consumption sequence are unbound. Zero-rate packets keep the browser's no-draw policy. The diagnostic `criticalHits` block reports equipment extra54, roll/hit counts and the latest input/output. There is no per-frame inventory scan; item transactions update the accumulator, and zero-rate attacks return before creating a snapshot.

## Separate packet rules

Auxiliary source byte+0x16 selects two different critical-rate paths. Mode1 uses Property6+45; mode0 uses Property38, named `RES_PROPERTY_SKILLCRITRATE`. Property38 initializes tozero. Under the admitted neutral modifiers, ordinary equipment critical chance therefore cannot make a mode0 skill packet critical. Mode0 does not universally disable critical hits: nonzero skill-critical rate can change its result.

| Packet family | Combines | Browser rule |
| --- | --- | --- |
| Ordinary basics |142000,166000,169000|Equipment critical rate, one roll per accepted packet|
| Arthur charged base |166100|Equipment critical rate; separate integer armor stage|
| Arthur charged skill bonus |166101|Skill-critical rate38, prepared0; unchanged bonus|
| Hou Yi strengthened |169010,169012|Separate physical roll for each of the three arrows|
| Hou Yi volley main/extra |169020,169030,169040,169042,169050|Separate physical roll for each accepted arrow|
| Hou Yi magical secondary |169011,169021,169031,169041|Own mode0 packet; unchanged magical amount/armor path|

Hou Yi's shared release/query snapshot travels through the existing fanout and child lifetimes. Each physical impact draws separately; a critical result is not copied across a volley. Magical requests stay separate, including AP0 requests. All three Hou Yi impact paths share one small packet application helper for critical scaling, armor and HP delivery.

The mode0 fallback also differs from mode1's forced-critical flag handling. The new complete original-effect fixtures cover both choices and the source-rate divergence. This does not enable forced/keyed runtime modifiers. Both native prepared branches still consume an RNG call even when chance iszero; the browser retains the explicit no-draw policy for zero or unimplemented skill-critical rate.

This checkpoint admits configured hero-versus-hero basic packet families. Nonhero targets, equipment passives, resistance/keyed modifiers, nonzero skill-critical rate, forced critical flags, status/event overrides and complete final damage parity remain separate.

## Reproduce

Open `/tools/interaction/simulation-lab.html?scenario=hero-duel&hero=angela&seed=42`, buy the critical gauntlet with the starting300gold, hold attack and advance180frames. Release attack, sell the gauntlet and compare the saved replay. Purchases/sales use the real Game price, inventory and stat path. The lab displays roll counts and current equipment rate. These commands also survive rewind and run through `npm run sim -- --replay /absolute/path/to/replay.json`.

```sh
npm run check
npm run test:game -- critical-hit-game hero-duel runtime-profiles
npm run test:game -- critical-packets-game
node --test tests/native-critical-hit.test.mjs tests/native-critical-stats.test.mjs
```

## Source evidence

- `public/reference/native-combat/critical-hit.json`:28 original ARM64 fixtures covering whole probability, whole ordinary critical-effect dispatch and the factor/flat stage. Exact auxiliary1259 rows, table208 parameters,18 relocation bindings and explicit fixture endpoints are retained. Builder: `tools/extraction/build_native_critical_hit.py`.
- `public/reference/native-combat/critical-stats.json`:19 original outer getter fixtures for source Property6/12, cap/overflow boundaries and neutral11/23/24/45. Exact hero scalar copy and initializer ranges are retained. Builder: `tools/extraction/build_native_critical_stats.py`.
- `public/reference/native-equipment/stat-application.json`:Property6 selects `dwCriticalHit`; ordinary per-item scaling adds to encoded extra54. The delivery projection adds only this consumed raw field; full source assets remain authoritative.
- `public/reference/native-combat/critical-packet-modes.json`:17 selected auxiliary rows and15 complete original critical-effect fixtures distinguish the mode0 Property38 fallback from mode1 Property6+45. Property38's initializer/snapshot/HurtD8 copy and metadata enum identity are retained. Builder: `tools/extraction/build_native_critical_packet_modes.py`. Prior proofs remain unchanged.

The initial equipment-regeneration audit found that all117 admitted shop rows have zero `dwHealthRecover` and `dwMagicRecover`. Nonzero source rows belong to excluded catalog entries. No unused regeneration delivery fields or runtime path were added.

These are retained-source arithmetic executions with prepared memory and external endpoints, not observed native battle hits or physical-phone benchmarks. Existing historical source seals remain unchanged.
