# Passive battle gold in Game

Ordinary heroes keep their initial300 gold before passive income starts. The prepared normal match profile now uses the recovered global interval clock instead of adding3×deltaSeconds to every hero on each Actor update. At the selected66ms logical step, the first nonzero award arrives at30.03seconds:300→303. The next pulse gives306 at31.02seconds.

The [source proof](native-passive-battle-gold.md) binds default dynamic rule1, its31 selected type2 rows, source logical-clock initialization, strict future-row selection and the ordinary gold consumer. The clock accumulates unsigned32 elapsed time, subtracts one interval per eligible update and retains the remainder or backlog. A gated update retains both clock words. The clock belongs to the manager; hero count and individual eligibility do not create independent timers.

Game advances this clock once during logical delivery. The later Actor phase cannot award the same pulse again. Every ordinary hero receives the integer amount, including dead heroes; non-heroes receive none. Game pause stops logical time, and a pending Actor flush while paused does not create another award. Raw automatic XP remains diagnostic metadata because its compensation and final delivery path are separate.

Map20011/default dynamic rule1, scale1000, ordinary hero ValueProperty byte0xAD clear and absent income modifiers define the explicit browser baseline. Byte0xAD is the gold growth disable flag, not attack damage. The current installed native manager/profile was not captured. Optional compensation, double-gold/buff effects, per-actor property overrides and complete gold setter observers remain unfinished.

The [browser checkpoint](native-browser-passive-gold-validation.json) records two heroes at300 before startup,303 at30.03seconds,306 at31.02seconds and333 at40.062seconds. One hero is marked dead before the second pulse; both continue receiving the same income. A non-hero control remains unchanged, both XP values remain0, and the paused receipt equals the previous receipt. These observations use a prepared scene with AI, waves and camp births disabled.

The [integration addendum](native-passive-battle-gold-integration.md) preserves the XP and earlier checkpoints as historical records and authenticates the new Game terminal hash. Build the inspection scene with `node tools/interaction/build-battle-gold-scene.mjs`, then open `/dev-fixtures/battle-gold/` on the local preview server.

All2,319 tests and the production build pass. The saved browser log is empty, and the rebuilt inspection bundle matches the bundle used for the captured observations.
