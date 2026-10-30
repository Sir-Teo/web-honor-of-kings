# Native armor mitigation stage

The shipped armor stage supports a600-coefficient baseline from the sole packaged battle-parameter row, with flat penetration applied before percentage penetration and effective armor clamped to zero. This replaces neither the complete damage pipeline nor an observed live battle state. The config-handle selection still has a specific unresolved join.

`public/reference/native-combat/mitigation.json` contains the selected table row, complete resident equality, registered offsets, named metadata enums, bounded native instructions and examples. Reproduce offline:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_mitigation_evidence.py --reference /Users/teodev/Developer/hok-reference
```

The generated `src/native-mitigation.ts` exposes `nativeArmorReductionBasis(NativeArmorInput)` without any damage amount, and a separate `nativeArmorStage` for raw signed integer damage. `targetLevel` means the defender's level. Neither helper establishes raw HurtData damage→displayed HP conversion. The browser can apply the reduction factor to its explicitly qualified damage pipeline without using the raw integer helper. `tools/reference/build_native_mitigation.py` binds both to the proof SHA and records the original configuration installation as joined.

The generator checks24 registered fields, captured-byte hashes and decisive instructions, and verifies10,009 signed divide-by10000 cases against the recovered reciprocal sequence.

## Named source coefficient

Managed `battleParam.FindByKey`0x53fe228 explicitly passes native table208 and copies88 bytes. The resident table208 buffer is240 bytes and matches source key `2903ea52db98459f` byte for byte, SHA256 `a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf`. It contains one `ResBattleParam` row:

| Field | Raw offset | Value |
|---|---:|---:|
|dwID|0|1|
|dwM_PhysicsDefend|4|0|
|dwN_PhysicsDefend|8|600|
|dwM_MagicDefend|12|0|
|dwN_MagicDefend|16|600|
|iHurtRateMin|80|1000|

All24 actual fields match registered offsets with the previously verified uniform+8 relative adjustment. This is a named table association and complete equality check, rather than choosing a table because its values resemble a public formula.

Native `HurtComponent` is independently joined through its registered factory, member initializer and constructor0x2fea364. The constructor writes vtable0x4773140. Initialization0x2fea444 copies a config handle from root+0x358 object's+0x728..0x740 into component+0x48..0x60. The armor helper reads coefficient offsets4/8 for physical and12/16 for magic from that handle. The installer `0x3a97f50` constructs `GameDeskStaticMembers` and initializes it through `0x3dcc1c0`. That initializer passes its nested block at `+0x6f0` to `0x2c4f9bc`, which selects index0 from global native table wrapper `0x4d0d188` through `0x29ce440` and stores the returned32-byte DataRef at nested `+0x38` (context `+0x728`). The wrapper identifies table208; its index0 entry has key1 and an88-byte row equal to the packaged source row. Thus the original installer selects row1 with600 physical/magic N andzero M. This proves the original installation path; an active battle and subsequent runtime overrides remain unobserved.

## Armor and penetration inputs

Registered `SGSkill::SkillFuncHurtDelegator` methods have attributes0/1/2. Metadata names them `RES_SKILLFUNC_TYPE_PHYSHURT`, `MAGICHURT`, `REALHURT`. Their actual callback bodies forward type0/1/2 through common0x41310e8 to the damage-data constructor. Constructor0x412e348 preserves its incoming type and stores it at payload+0xfc. A separate explicit override can convert the payload type to2.

Metadata enums and actor-property pointers join these inputs:

| Input | Property ID | Snapshot offset | Damage payload offset |
|---|---:|---:|---:|
|Physical defense|3|target property read|—|
|Magic defense|4|target property read|—|
|Physical flat penetration|7|0x18|0x88|
|Magic flat penetration|8|0x1c|0x8c|
|Physical percentage penetration|33|0x20|0x90|
|Magic percentage penetration|34|0x24|0x94|

Attacker snapshot0x2c7abf4 reads those penetration properties through the native value getter and stores them at the listed offsets. Damage-data builder0x412e4fc..52c copies the snapshot starting at payload+0x70. The target defense reads are through ActorRoot+0x188 container pointers+0x1b0/+0x1e0, matching property3/4 positions in its property-entry layout. The source getter has dynamic override/recompute behavior; this proof does not replace final actor-property aggregation.

The original hero-value UI also preserves raw defense counts: `CUICommonSystem.SetHeroValueArr` writes raw hero output struct at sp+0x60, loads physical defense at sp+0xd0 (relative112) and magical defense at sp+0xd4 (relative116), and forwards them unchanged to `SetBaseValue` for value-array elements3/4. This supports raw PDEF150 as150 in that count basis; final live combat defense still includes growth/equipment/other modifiers.

## Native formula and integer order

HurtComponent virtual+0x98 enters stub0x2fe8b34, follows actual slot0x4aecbd0 to helper0x2fe8820. For type0 it reads physical defense, flat and percentage penetration; type1 uses the parallel magical fields. Other types return zero armor reduction. Payload byte+0x1d bit2 also bypasses the armor reduction. The semantic name of that bypass bit is not asserted.

The helper can add keyed damage-payload extras: keys50/51 add physical/magical flat penetration and48/49 add the corresponding percentage penetration. With the extras included:

```text
A = max(0, truncTowardZero((DEF - flatPen - extraFlatPen)
                         * (10000 - percentPen - extraPercentPen) / 10000))
R = truncTowardZero(A * 10000 / (A + M * targetLevel + N))
armorStageDamage = truncTowardZero(inputStageDamage * (10000 - R) / 10000)
```

A zero denominator returns zero reduction. Percent values use basis10000. The low-level arithmetic shown uses signed32-bit intermediate multiplication; the examples below stay within its range. The source clamps only the final effective armor to nonnegative at this stage. Thus penetration beyond armor does not itself amplify damage here. There is no negative-armor bonus branch in this helper.

For row1, M=0 and N=600 for both types. The continuous approximation is `damage*600/(600+A)`, but replacing the two integer divisions with one float formula loses source rounding. For example:

| DEF | Flat pen | Percent basis | Input | Effective armor | Reduction basis | Armor-stage output |
|---:|---:|---:|---:|---:|---:|---:|
|150|0|0|100|150|2000|80|
|600|0|0|100|600|5000|50|
|150|200|0|100|0|0|100|
|150|50|5000|100|50|769|92|
|151|0|0|100|151|2010|79|

The examples are raw stage inputs/outputs, not displayed HP. The last row demonstrates quantization: reduction2010 leaves7990basis, so integer input100 becomes79.

## Damage caller and remaining modifiers

The recovered normal damage stage0x2fecc04 calls the armor helper with payload damage type at+0xfc, subtracts its result from10000 at0x2fece78 and multiplies the current damage-stage input by that remainder at0x2fece88. It then performs signed divide-by10000 using reciprocal0x68db8bad/shift44. Subsequent code applies further output/reduction modifiers, flat reduction, crit and hooks. A parallel stage at0x2feddd4 repeats this armor call pattern.

Later0x2fecf48..f78 reads `iHurtRateMin` and takes a maximum against an already transformed stage value. This is not sufficient to impose an overall90% armor-reduction cap in the browser. Nor does this bounded stage prove a universal±7% random factor or skill×1.18 multiplier. Random crit/earlier amount generation and the full surrounding pipeline are separate questions; no negative claim about every random mechanic is made.

A narrow port can use the source row1 armor stage as an explicitly selected baseline, preserve separate physical/magical defense and penetration properties, and remove the invented100/(100+armor) denominator from that baseline. It must retain qualifications around active config selection and all remaining modifiers. No Game source was changed by this task.

Code/metadata match retained12.1.1.6; runtime may have merged12.1.1.7 asset content. Table208 bytes explicitly match retained source. Observations were bounded passive reads, without target invocation, UI interaction or a new Hopper provider.
