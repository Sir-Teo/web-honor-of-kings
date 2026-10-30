# Ordinary S2 pool category gates

Pool17/18 are not disjoint for ordinary native Hero0. Both omit property12 `bFilterHero`, whose template254 default is false. The actual category consumer reads false and returns category-pass for both under the admitted ordinary state. This says nothing by itself about active track18, candidate selection, accepted dispatch or HP damage.

For Monster1, raw `bFileterMonter` is not a universal rejection boolean. Track17 omits it (false), while18 explicitly sets it true. The true branch reaches specialized subtype/configuration predicates. For admitted subtypes1/2/3, omitted specialized flags, filterSoldierType150=0, filterMonsterConfigId154=0 and a nonzero ActorRoot+50 operand,17 passes and18 rejects. A zero ActorRoot+50 is an explicit counterexample: both pass. Special subtypes6/7 are excluded from the ordinary helper; their constructor flags264/265 defaulttrue and must not be modeled as zero.

The retained named table74 source and existing minion profile join all selected rows' byte205=1 through native static builder `2a1c2cc`→`2a1c2d4` to static-data byte172. This is separate from bSoldierType at206. Applying it to a current lane actor still requires the source-built static provider installed unchanged at ActorRoot+c8, plus its actual nonzero ActorRoot+50 create value. The helper makes those admissions explicit rather than claiming observed installed runtime state.

`src/native-angela-s2-pool-role-gates.ts` exports `nativeS2PoolOrdinaryCategoryGates(target,admission)` and combine associations. `public/reference/native-combat/angela-s2-pool-role-gates.json` retains source tracks, native schema fields, constructor and predicate instructions, source rows and 24 actual host ARM64 fixtures. The fixture special-hero and special-monster predicates are explicitly stubbed false. Reproduce with `tools/extraction/build_native_angela_s2_pool_role_gates.py`; it makes no target calls.

## Effects and the outer gate

Source/resident-equal table79 joins142101 to S1E11/program13bbc3c921c9bfd3: only function28 ADDMARK in ordinary SkillFuncDuration, with no HURT or TRIGGERMARK. Thus hero category overlap does not prove a second base damage packet. Track17's142200 maps to S2E1, with HURT1 and the separately gated ADDMARK28/TRIGGERMARK29 pair. Its additional142290 maps to S2E9/program49f8575f3b10eeaf: only duration function7, no direct HURT/mark function.

Outer S2B1 track15 filters **source action targetId0**, testing buff225416 layers>=1, and true track16 stops18. It does not test the candidate's passive mark14200 layers. Ordinary absence on the source actor makes this predicate false under the retained mark-gate proof. Existing track18 state and other predicates must still be admitted; the category helper does not reset or resurrect a stopped track.

The outer source order17 before18 is retained, but synchronous/asynchronous combine activation, the resulting passive mark count/order and buff225416 lifecycle remain unresolved here. Row225416 names225_PangTong/P1E16, duration−1, with no direct table functions; its full program/lifecycle is outside this proof. Keep separate query/counter/track states, and do not add damage by counting category overlap alone.

No Game, renderer or UI code changed. This refines the earlier collision ledger's shorthand “monster exclusion”: field25a alone does not establish all-monster rejection. Full role filtering, target state, shield/CALL branches, candidate budgets/order, geometry and effect lifecycle remain separate obligations.
