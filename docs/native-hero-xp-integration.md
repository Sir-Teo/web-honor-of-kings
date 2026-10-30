# Hero XP integration provenance

The [XP integration addendum](../public/reference/native-entities/hero-xp-integration.json) is sealed after explicit source freeze, SHA `4ae1c6430be133371eba507dd78675231646ee2214ebcc3c71edc5a100b054fc`.

The addendum preserves `0da78eb4…`, `83160891…`, `ade74d16…`, and reward integration `3f666b6b…`. Only reward Game `9beac37e…` gains the successor `2b00fd1e…`. The five reward helpers, main `59968ef5…`, battlefield `4440cb89…`, all camp source bindings and 29 historical terminal bindings remain unchanged. Historical 2,228-pass camp and 2,262-pass reward checkpoints remain recorded under their original file digests.

Six Game terminal checks across four historical integration tests now include one explicit XP successor stage. Alternate/monster chains are `0da or 8316 → ade → 3f66 → XP`; camp chains are `ade → 3f66 → XP`; reward checks retain the archived `9beac37e…` row while verifying its current XP successor. The existing authenticated-chain utility stays byte-identical and continues verifying every predecessor collection and exact row before checking the actual terminal file.

The parent owns production Game changes and four behavior/fixture migrations, including the reward test's now source-backed XP carry. This provenance task does not rewrite the historical observation or replace behavioral tests. Final XP source proof `79fc22e1…`, helper `cbea8895…`, generated profile `70ce5d56…`, its `NATIVE_HERO_XP_SOURCE` binding and all four prepared-level fixture helpers are separately authenticated. A source curve adapter does not certify every native level-up stat/skill/UI side effect or native payout delivery.

Focused validation uses `tests/native-hero-xp-integration.test.mjs` together with `integration-chain.test.mjs` and the four historical integration test files. Regeneration requires explicit `--source-frozen`, frozen Game digest, final `--xp-proof name=path=sha256`, helper paths and explicit helper digests, `--profile-binding xpProfile=NATIVE_HERO_XP_SOURCE`, and all four frozen fixture-helper bindings. A differing existing seal is rejected. No production files are edited by the provenance task.
