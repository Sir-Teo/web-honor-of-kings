# Calculated cooldown inputs for cycle and charged basics

The supplemental original table62 profile independently pins14200/14201/14202,16600/16601/16603 and16900/16901. Angela's three rows and Arthur's ordinary/alternate/charged rows each declare1000ms base cooldown. Hou Yi's two rows declare950ms. All eight have `iCoolDownGrowthWithLevel=0`, `iCoolDownGrowth=0`, `bAtkSpeedNoInfluenceCD=0` and raw config-kind byte60=0.

The generator verifies the registered raw offsets192/336/340/345 and retains each complete row/hash. No alternate borrows its base row. The compact module `src/native-cycle-cooldown-config.ts` exports `NATIVE_CYCLE_BASIC_ATTACK_COOLDOWN_CONFIG` indexed by skillID; an unknown ID is undefined.

These values feed the independently proved calculated-CD consumer under its ordinary slot0/source conditions. They do not establish whole attack cadence. Upstream CD modifiers, effective property18, native frame interval, request/target/animation/cancellation gates and countdown lifecycle remain separate. Original cooldown and cycle proofs remain unchanged.

Proof `/reference/native-combat/cycle-cooldown-config.json`; generator `tools/extraction/build_native_cycle_cooldown_config.py`; tests `tests/native-cycle-cooldown-config.test.mjs`. No Game/UI or native target mutation.
