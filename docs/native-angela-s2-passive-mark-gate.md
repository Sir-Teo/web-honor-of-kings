# Angela S2 passive mark gate

An ordinary valid target without buff225416 produces **false** for S2E1's FilterTargetDuration track4. The authored ADDMARK28 and TRIGGERMARK29 tracks5/6 require condition4=false, so this absence admits the passive pair. The existing coverage ledger remains unchanged.

The native factory selected by the registered AGE descriptor creates component vtable4758c60. Its virtual0xd0 resolves through2e89728 and slot4adce40 to evaluator2e89298. Registered template offsets bind targetId0 at90, buff225416 at94, operator5 at98, threshold1 at9c, and enabled buffer-layer check at bytea6.

The evaluator calls query4a4a9b8→22cc51c. That follows the valid target's ActorRoot+200 BuffComponent and calls4aec210→2fd9f08. This scan matches valid buff-context IDs and returns context+70 layers; absence returns0 at2fd9f6c. These are buff-context layers, distinct from passive mark14200 layers.

Comparator4a4aa18→22cd330 uses the retained initialized byte jump table at10f8ac5. Operator5 selects22cd3ac, whose `cset ge` means signed **actualLayers ≥1**. Zero therefore fails. The evaluator clears component+50 at2e8950c when this query is false. All other predicate branches only clear the initialized true result, so no omitted-default assumption is needed to conclude ordinary absence is false. The component's virtual0xf8 getter resolves to2e89734 and returns this result in its low byte.

Having one or more layers passes this particular check; aggregate filter truth still depends on any other predicates and runtime overrides. The proof does not infer buff225416's lifecycle or gameplay meaning. Generic AGE track construction, simultaneous dispatch ordering and observed HP damage remain separate.

[Evidence](../public/reference/native-combat/angela-s2-passive-mark-gate.json) includes exact retained bytes, hashes, source schema, factory binding and comparator table. Reproduce offline with `tools/extraction/build_native_angela_s2_mark_gate.py` using the reference Python environment; verify with `node --test tests/native-angela-s2-passive-mark-gate.test.mjs`. No app implementation changed.
