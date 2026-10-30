# Configured creep income in Game

Configured lane minions and ordinary jungle monsters now use the recovered reward getter amounts and the first two ordinary allocation members. The former fixed35/48 lane and85/100 jungle gold/XP amounts remain only on unsupported fixture/legacy targets. Hero and structure rewards are separate unfinished consumers.

The shared [getter proof](../public/reference/native-entities/creep-reward-getters.json) covers31 exact lane identities and16 ordinary jungle identities. It uses each static row's gold, experience and `dwDynamicPropertyCfg`, including the native timed coefficient rows and strict-preceding boundary. It deliberately does not substitute `dwRewardDynamicPropertyCfg`, even where that field is nonzero. Multiplication wraps to signed low32 before division; it does not reuse the wider stat-growth multiplication. These are getter amounts, not final payouts.

The browser selects ordinary allocation group4: rules402/404 for lane/jungle XP and419/421 for gold. The [current native observation](native-income-current-allocation.md) independently validates those four installed default-grid cells and all392 bytes of each row. This establishes the captured reference manager's selection; the settings supplier and every normal-match mode remain separate questions.

The [share kernel](native-income-share-kernel.md) preserves separate unsigned low32 products and division: count adjustment, member income rate, then recipient-count division for EQUAL. COPY retains the per-recipient result. RANGE and LAST_KILL have independent recipient counts, so the killer's bonus is not reduced using the nearby group size. Their actual source dispatcher disables the optional member6 getter override.

The [recipient correction](native-creep-reward-recipients.md) establishes victim-centered strict10000-raw XZ enumeration for other heroes. An eligible credited hero is pre-appended before this distance test, so it can retain RANGE as well as LAST_KILL outside that radius. Game uses direct unowned hero credit, its living/team flags, stable unit order and common-coordinate conversion as browser bridges. Native credit redirection, full eligibility callbacks and equipment/hunter members remain unfinished.

Game applies each resulting integer gold/XP award once, feeds XP into its existing progression consumer and retains a bounded latest-award diagnostic. Its kill entry now rejects an already-dead actor, preventing duplicate awards. The native final award setter and remaining observers/modifiers are not claimed. Game still has provisional passive3-gold/second income and guessed level-up thresholds; those are separate next integration targets.

The [browser checkpoint](native-browser-creep-income-validation.json) uses normal Game spawning at31.02seconds followed by a diagnostic lethal hurt. It verifies:

| Scenario | Killer gold/XP | Each other recipient gold/XP |
| --- | --- | --- |
| Azure Golem, solo | 106 /180 | — |
| Azure Golem, one ally | 91 /105 | 56 /75 |
| Azure Golem, four allies | 61 /60 | 26 /30 |
| Azure Golem, credited hero outside radius | 106 /180 | — |
| Selected red lane fighter, solo | 76 /99 | — |
| Selected red lane fighter, one ally | 65 /57 | 40 /41 |

The solo Azure award advances the existing player progression to level2. That observes the commit path, not native XP-threshold parity. All2262 tests and the production build pass; the final browser log is empty. Source callbacks and native payout events were not invoked by verification.

Build the prepared view with `node tools/interaction/build-creep-income-scene.mjs` after the production build, then open `/dev-fixtures/creep-income/` on the preview server. The [integration addendum](native-creep-reward-integration.md) authenticates the changed Game source through the preserved historical camp/HUD proof chain.
