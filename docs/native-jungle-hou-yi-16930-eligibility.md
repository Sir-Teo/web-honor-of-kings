# PvP16 jungle categories and Solarus ultimate eligibility

All 26 exact selected cfg/difficulty rows have **bMonsterGrade=3** at raw CC and **bMonsterType=2** at raw CD. Their scene ActorType is1. Soldier type at CE and boss at101 vary. These are three separate classification inputs; a small camp or river sprite does not become an ordinary lane minion because it lacks the boss flag. Unknown geometry for16410 does not prevent reading its category fields.

The original ordinary static loader2a1c2b4..d4 copies CE→ActorStaticData170 and CD→172. Monster controller setup359ce68 prepares its658 destination;359cefc..cf28 requests the owner cfg with difficulty1 through3795274 and stores the returned32-byte row packet there. The getter forms a cfg/difficulty composite key. This proves the selected ordinary setup, subject to actual controller/static installation and subsequent overrides. It does not infer current spawn or difficulty from authored data.

The advanced-monster receiver flag has a different consumer: FilterTargetType2c573a8..b8 reads the valid MonsterController658 row's **CC grade**, rejecting when it equals3. It does not test CD subtype3. A synthetic positive control changes only grade3→2, leaves subtype2 unchanged, and passes the same original aggregate.

| Stage | All26 selected rows | Evidence boundary |
|---|---|---|
| Flight U1B1 track4 | Category rejects | Original HitTrigger category predicate, all seven event records' literal monster/shield/organ flags |
| Conditional burst track11 | Category passes | Same original predicate, omitted monster flags and explicit organ flag |
| Control U1E9 | Aggregate rejects | Whole original FilterTargetType, literal advanced/organ flags109/10e and operator0 |
| Damage169300 U1E1 | Adds no authored category filter | Unconditional SkillFuncInstant0; actual hurt/mitigation/HP pipeline remains separate |
| Slow169310 U1E2 | Adds no authored category filter | Unconditional SkillFuncDuration7; actual snapshot/controller immunity and slow receiver remain separate |

Thus an admitted jungle unit does not itself cause ordinary flight impact success. A burst caused by another admitted target may query jungle. The category proof alone never establishes accepted geometry, candidate enumeration/order, camp/visibility gates, accepted combine, damage or slow mutation. In particular, slow state7 suppression remains an actual controller counter/context input; grade3 does not prove either suppression or permission.

`nativeJungleHouYi16930CategoryPrepared` requires the exact cfg/difficulty and explicit admission of current ActorType1, selected unchanged static/controller row, original filters/defaults and no overrides. It returns only the category-stage results plus the raw classification fields. It rejects unknown IDs and difficulty0 rather than mapping them to1. Existing Game, jungle profile and battlefield files are untouched.

Proof: `/reference/native-combat/jungle-hou-yi-16930-eligibility.json`. The generator validates all raw row hashes and retains original code. There are78 exact-row ARM64 host fixtures (flight, burst and control for each row), plus the independent synthetic grade positive control. The hit predicate executes its original special-hero helper with an empty fallback; control fixtures reuse the existing original aggregate harness with the actual raw row and only its existing logger no-op. No target invocation, live read, hook, write or UI input occurred.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_hou_yi_eligibility.py`, then `node --test tests/native-jungle-hou-yi-16930-eligibility.test.mjs`.

For parent integration, `NATIVE_JUNGLE_CATEGORY_BY_KEY` and `nativeJungleCategoryForKey(key)` expose the exact `cfgId:difficulty` identity, `rawActorType`, `controllerGrade`, `staticMonsterType`, `staticSoldierType`, category `'advanced-monster'`, and the three predicate results. Unknown/noncanonical keys return undefined, including prototype names. The immutable metadata lookup has no runtime-spawn admission. Grade is deliberately named `controllerGrade`: this proof establishes controller-row CC consumption, whereas the proved static copies are only170/172. Assigning an optional exact nativeJungleKey therefore need not classify unrelated generic monsters.
