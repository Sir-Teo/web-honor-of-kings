# Shared lane and jungle reward getters

The [immutable source proof](../public/reference/native-entities/creep-reward-getters.json), SHA `da2b5de60ad03b505742f49d67c6f17e08ce6affc0d34a8793f8c4537ebcaf17`, binds the ordinary reward amount getter for 31 lane and 16 ordinary-jungle configured keys. It supplies getter amounts, not final kill payouts.

The monster static builder copies base gold/XP and gold random range into ActorStatic fields `84/80/88`, and dynamic ID into `98`. Ordinary getter `26B08F4` accepts actor type 1, reads those fields, and selects XP helper `260C5A4` or gold helper `260C5EC`. Both multiply into **low 32 bits before signed division by 10,000**. This differs from the shared 64-bit stat-growth multiplier. Gold additionally clamps negative results to zero. All selected rows have random range zero, so the RNG branch is skipped.

The 16 jungle keys use dynamic ID 17. Their first selected row has XP coefficient 10,400 and gold coefficient 10,650: Azure's configured base 67 gold/145 XP becomes ordinary getter 71/150. This is neither the raw base nor a final allocated award. Twelve jungle rows carry separate raw reward-dynamic ID 4; this ordinary getter explicitly reads static `98` rather than that separate field. Its other consumers are not inferred.

The pure helper `src/native-creep-reward-getters.ts` requires exact configured keys and explicit prepared static, ordinary-getter, clock and no-remap inputs. It applies strict-preceding table86 row selection with first-row clamping, and returns `payoutCommitted:false`. Its caller supplies those assumptions; the helper does not observe a native battle.

The proof retains 376 original ARM64 getter cases across keys/time boundaries, plus five missing-row/overflow/invalid-kind cases. Three Node tests replay the prepared helper and verify source inputs, distinct dynamic IDs, guards and absence of a final-payout claim.

Kill credit, recipient eligibility, allocation rules, optional reduction type 79, equipment/hunter effects and final award setters remain separate stages. Rule group 4 can be an explicit browser policy while actual native mode selection is unresolved. These files do not change Game or the sealed source-camp integration.
