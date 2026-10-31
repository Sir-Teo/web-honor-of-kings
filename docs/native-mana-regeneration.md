# Ordinary Magic mana recovery

The browser now uses the configured Magic resource countdown and integer recovery packets for Angela and Hou Yi. Arthur's configured NoEnergy class is excluded. This replaces continuous outside-base `9 + level` mana per second. Fountain and Recovery utility healing remain separate provisional effects.

ValueProperty update `2fcbebc` forwards the unchanged Actor delta to the generation-valid resource handle at `48`, virtual `110`, after the HP update at virtual `100`. Magic vtable `476b4c8` selects `2f73920 → 4ae7038 → 2f738e8`. That routine invokes recovery `2f73c84` and the independent extra-energy/drain half `2f73d04`. The configured Magic class/factory join is retained in [energy-factory.json](../public/reference/native-equipment/energy-factory.json).

Recovery decrements its signed timer `60` only while positive. Its predicate requires timer ≤ 0, controller state other than 1, and recovery-forbid counter `260` ≤ 0. An accepted pass adds interval `68` once, then reads Property32. If that property is nonzero, the request is `currentMana + trunc(Property32 / 5)`, with notify argument zero. A zero quotient can still request an unchanged amount. Zero Property32 consumes the interval without invoking the setter. There is no catch-up loop. A late positive countdown can become negative; subsequent eligible passes each add one interval without subtracting their delta while the countdown remains nonpositive.

BaseEnergy reset `2f73020` clears `60/64/68`; initialization `2f731a4` copies source energy-row `74 = 1000` into `68`. The fresh selected resource clock therefore starts at zero and can recover on its first Actor pass. This routine continues decreasing a positive timer while dead or forbidden, then holds its nonpositive value until eligible. Complete death/respawn transition callbacks are not established; Game explicitly retains its selected resource clock across those transitions.

Hero row `20c/210` copies to static `3c/40`, and the ordinary property initializer selects Property32 with function3. The retained selector and calculator-object bindings select `2fcf678 → 4aebb38 → 2fcf628`. With neutral modifiers, valid soul level and no conversion hit, the original getter calculates:

```text
trunc(baseRaw / 10000) + trunc(growthRaw * (soulLevel - 1) / 10000)
```

The two truncations are independent. Angela uses base160000/growth11429; Hou Yi uses150000/10715. Their level1 Property32 values16/15 both yield3 per packet; level15 values32/30 both yield6. The recovered source uses soul level, including the native optional energy-growth cap. These three hero rows have cap0. Arthur's raw values are0/0 and his NoEnergy resource is excluded from Game's Magic adapter.

[mana-regeneration.json](../public/reference/native-combat/mana-regeneration.json) retains19 original ARM64 update executions with supplied property inputs and a setter recorder. Twelve separate fixtures execute the complete original Property32 getter, callback, level resolver, integer decoder and conversion-miss branch without getter stubs. These are offline executions over retained code, not live native mana observations. Reproduce with `hok-reference/.venv/bin/python tools/extraction/build_native_mana_regeneration.py`.

Game advances the clock in Actor delivery after ordinary HP regeneration. Pause preserves it; Action and rendering alone cannot advance it. The integer setter bridge truncates existing fractional browser current/maximum mana and applies the ordinary clamp. Native setter hooks, the full resource gain/drain policy, energy Forbid producers, equipment/buff recovery modifiers and fountain behavior remain unfinished. Stun and silence are not substituted for the native energy-recovery counter.

The [browser validation](native-browser-mana-regeneration-validation.json) records actual rendered Game observations: both mana heroes100→103 at66ms, still103 at1056ms, then106 at1122ms with remaining944ms. Angela S1 spends40 without resetting the clock. Pause preserves the entire receipt; prepared level15 Angela gains6 per packet while dead Hou Yi gains nothing. Arthur remains at0. The captured warning/error log is empty. The fixture disables AI, waves and camps, and moves fully configured heroes outside their fountains; it is not a normal-match or paired native runtime comparison.

The explicit [integration successor](../public/reference/native-combat/mana-regeneration-integration.json) authenticates the current Game without rewriting prior source proofs or checkpoints. Historical attack-generator replay now uses the exact compressed pre-change Game in an isolated source tree, with the original Mac repository prefix relocated for portability. Every historical digest check remains active; the frozen chain verifier is unchanged. All2,380 tests, the production build, the Pages build and the Pages asset verifier pass.
