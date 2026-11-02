# Ordinary hero critical hits

Critical-rate equipment now affects ordinary Arthur166000, Angela142000 and Hou Yi169000 basic attacks against heroes. Buying, consuming recipe ingredients and selling update the source Property6 equipment accumulator. A released ranged arrow retains its prepared rate/effect when its item is sold; Arthur retains the query-time snapshot in its deferred hurt request. These snapshot phases follow the existing browser physical-amount phases; native snapshot timing is still unjoined.

The three source hero rows have critical rate0 and critical effect8500. Property6 has no upper row in the selected Map20011 policy0; Property12 caps at15000. VirtualA8 returns Property12 total unchanged, while virtualA0 returns the separately initialized Property45. With the admitted neutral Property45/11/23/24 values, absent event hooks and ordinary status filter, the original probability reduces to `rate > returnedU16`. A successful ordinary critical returns the nonnegative effect as an additional basis factor. Thus8500 scales172 to318 and333 to616 before armor, shield and HP processing. It does not imply a universal double-damage multiplier.

The runtime uses a browser uniform draw over0..9999, seeded by the existing simulation session. The native RNG algorithm and consumption sequence are unbound. Zero-rate packets keep the browser's no-draw policy. The diagnostic `criticalHits` block reports equipment extra54, roll/hit counts and the latest input/output. There is no per-frame inventory scan; item transactions update the accumulator, and zero-rate attacks return before creating a snapshot.

This checkpoint admits ordinary hero-versus-hero basics only. Strengthened/volley/charged packets, nonhero targets, equipment passives, resistance/keyed modifiers, forced critical flags, status/event overrides and complete final damage parity remain separate. Source auxiliary mode1 is established for some additional physical packets, but that flag alone does not establish their complete consumers.

## Reproduce

Open `/tools/interaction/simulation-lab.html?scenario=hero-duel&hero=angela&seed=42`, buy the critical gauntlet with the starting300gold, hold attack and advance180frames. Release attack, sell the gauntlet and compare the saved replay. Purchases/sales use the real Game price, inventory and stat path. The lab displays roll counts and current equipment rate. These commands also survive rewind and run through `npm run sim -- --replay /absolute/path/to/replay.json`.

```sh
npm run check
npm run test:game -- critical-hit-game hero-duel runtime-profiles
node --test tests/native-critical-hit.test.mjs tests/native-critical-stats.test.mjs
```

## Source evidence

- `public/reference/native-combat/critical-hit.json`:28 original ARM64 fixtures covering whole probability, whole ordinary critical-effect dispatch and the factor/flat stage. Exact auxiliary1259 rows, table208 parameters,18 relocation bindings and explicit fixture endpoints are retained. Builder: `tools/extraction/build_native_critical_hit.py`.
- `public/reference/native-combat/critical-stats.json`:19 original outer getter fixtures for source Property6/12, cap/overflow boundaries and neutral11/23/24/45. Exact hero scalar copy and initializer ranges are retained. Builder: `tools/extraction/build_native_critical_stats.py`.
- `public/reference/native-equipment/stat-application.json`:Property6 selects `dwCriticalHit`; ordinary per-item scaling adds to encoded extra54. The delivery projection adds only this consumed raw field; full source assets remain authoritative.

The initial equipment-regeneration audit found that all117 admitted shop rows have zero `dwHealthRecover` and `dwMagicRecover`. Nonzero source rows belong to excluded catalog entries. No unused regeneration delivery fields or runtime path were added.

These are retained-source arithmetic executions with prepared memory and external endpoints, not observed native battle hits or physical-phone benchmarks. Existing historical source seals remain unchanged.
