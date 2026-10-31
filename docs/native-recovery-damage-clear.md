# Recovery interruption by ordinary incoming damage

Recovery combine90019 stores `bClearRule=6`. Metadata names this value `RES_SKILLFUNC_CLEAR_DAMAGE_NOMONSTER`. Its meaning is established by the actual ordinary hurt gate and clear-list consumer, rather than the enum name alone.

The ordinary BuffComponent hurt handler is `2fda0a4`, reached through relocation slot `4aec240` from multiple physical/magical hurt calculations. At `2fda12c`, a nonzero packet byte13b skips the clear path. With byte13b zero, `2fda1b0..208` validates the target's counted Buff helper handle and dispatches `4ab7400 → 2b1c654` with incoming clear rule1 and the source handle at packet40. The caller then continues the post-armor factors and amount return. This clearing point precedes the final shield/HP application; an actual HP loss is not its condition.

For incoming rule1, consumer `2b1c654` validates the source pointer/generation. A valid source whose ActorRoot58 type differs from1 adds clear rule6 to the ordinary rule1. A type1 source, null source or stale source adds sentinel8 instead. The consumer walks counted target contexts backwards and calls matching context virtual78 with both flags zero. It has no `effectType=3` exemption; that exemption belongs to the separate lifecycle keep-mask cleanup.

The metadata ActorTypeDef values are HERO0, MONSTER1 and ORGAN2. Lane minions and jungle monsters use the source Monster actor family; they must both map to1 in the browser adapter. Browser towers/crystals map to source Organ2. A browser-only `minion` label must not be assigned a fictional native type2, which would wrongly interrupt Recovery.

`nativeRecoveryDamageClearPrepared` requires an admitted ordinary hurt path, incoming rule1, packet13b and source validity/type. It returns whether Recovery's rule6 is cleared. It intentionally takes no damage, shield or HP-loss value. A positive accepted hit that is later fully absorbed by a shield can clear Recovery, and a chosen Game zero-output case is not rejected by this local source predicate. This does not prove that every attempted zero-damage, immune or dodged hit reaches the native clearing point. The accepted-hit admission remains mandatory.

[recovery-damage-clear.json](../public/reference/native-combat/recovery-damage-clear.json) retains exact metadata/source-row bindings, original instruction bytes and10 offline ARM64 executions of the original gate plus full clear-list consumer. Cases vary source type, source null/stale generation, packet suppression and target-helper validity. Profiles are inert and context-stop calls are recorded instead of executing AGE teardown. No native process calls, writes or live hit observations occur.

The practical ordinary Game bridge clears the active Recovery effect before shield deduction, preserving its root and cooldown. Non-monster damage under the declared packet13b=false policy can clear it; source Monster-family damage preserves it. Full native packet construction, immunity/dodge admission, source substitutions, stop callbacks and final damage processing remain separate.

Reproduce with `hok-reference/.venv/bin/python tools/extraction/build_native_recovery_damage_clear.py`; run `node --test tests/native-recovery-damage-clear.test.mjs`. Two focused tests pass.
