# Hou Yi ordinary strengthened bullet selection

The original12.1.1.6 ordinary16900/16901 SpawnBulletTick has `bStrengthenBullet=true`, normal `A1B1`, strengthened `A1B10`, and separate special `A1B2`. With execution-context1e8 false and the authored random-action flag false, source2a611a8..2a6122c queries actor SkillComponent170's list-manager48 using the requested slot from execution-contextc8. It passes normal and strengthened name pairs into3d81d2c.

Fresh bracketed passive reads bind4bb1670 to3d81d2c and4bb1558 to3d80bcc. The latter validates actor/buff/logic-map handles, queries function113, and checks each stored integer. It returns true for zero, or when signed `(mask & (1 << slot)) > 0`. The exact signed comparison matters at bit31. Function113's configured value1 therefore admits the strengthened name at ordinary slot0.3d81d2c selects that pair only when an alternate exists.

This closes the direct consumer of function113 without requiring a SkillUseContext.ea write. The execution1e8 true route selects SpecialActionName separately; it must not be conflated with the passive's ordinary strengthened route. The older passive-stage proof is immutable and its consumer gap is superseded only by this separate proof.

Eight host Unicorn fixtures execute the original mask-query and pair-selector instructions. Only the logic-map output and variant-to-int address are prepared stubs. No target call, write, active buff observation or UI action was used. The prepared helper is not an inventory of live buff ownership. Full169910 self/buff>=3 aggregate, accepted-hit selfcombine dispatch order and A1B10 downstream graph remain separate obligations.

Evidence: [hou-yi-strengthened-selection.json](/Users/teodev/Developer/web-honor-of-kings/public/reference/native-combat/hou-yi-strengthened-selection.json). Regenerate using `tools/extraction/build_native_hou_yi_strengthened_selection.py` with retained external sources.
