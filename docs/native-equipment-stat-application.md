# Native equipment stat application

The retained ARM64 code establishes raw equipment fields, application arithmetic, and ActorProperty accumulator order. This extends the description-unit proof; no browser mechanics have been changed by this investigation.

The later [Savant integration](native-equipment-savant.md) applies the selected Property2 final68 modifier with separately cached raw equipment power, and adds source-bound active-getter/cap coverage. The retained investigation and historical evidence below keep their original scope.

Evidence: `public/reference/native-equipment/stat-application.json`. Reproduce its hash, source-relocation, jump-table and retained-capture validation with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/inspect_native_equipment_stats.py --reference /Users/teodev/Developer/hok-reference
```

The code package is 12.1.1.6, with passive bytes from its existing PID3236 after startup updates. The equipment table249 resident equality to source664a018b345c3281 is established separately. No battle interaction, target invocation or legal-gate action occurred.

## Raw selectors and application

CPVPEquipInfo vtable4999370 slotD8→431e894 reads the raw equipment row. Its jump table at10fc13c is encrypted in the offline ELF; a separate36-byte passive capture establishes the actual branches. Mapping relevant here:

| Property | Raw field | Row byte offset |
| --- | --- | --- |
| 1 | dwPhyAttack | 104 |
| 2 | dwMagicAttack | 120 |
| 3 | dwPhyDefence | 136 |
| 4 | dwMagicDefence | 140 |
| 5 | dwHealthPoint | 144 |
| 15 | dwMoveSpeed | 152 |
| 18 | dwAttackSpeed | 108 |
| 19 | dwCDReduce | 124 |
| 31 | dwMagicPoint | 128 |

SlotD8 argument2 chooses the alternate row when requested and available. Application derives this flag from actor static configuration+DC==2. The base/alternate distinction remains visible in the report. Property15 returns zero with argument3 false; argument3 true returns raw dwMoveSpeed. This is a percentage route, distinct from boots' SkillCombine flat movement contribution.

EquipComponent36c1b78 starts with a context ratio10000 that a context callback may replace, multiplies its caller ratio by that context ratio, and divides by10000. Source slot4BDFAE8 resolves to412581C. That function processes each stat independently: it multiplies raw value by the effective ratio using low32-bit arithmetic, skips signed products below10000, divides the positive product by10000, then multiplies by the signed count argument. Thus truncation occurs per item before count multiplication. Baseline ratio10000 preserves raw integer stats. A complete selected-mode ratio has not been observed at the legal gate.

Ordinary equipment contributions, including attack speed18 and CDR19, call2FA5E0C→2C2FA98. The dispatcher selects `[ActorRoot+188+propertyId*48+108]`. The adder reads the rotated integer at property+54, adds the delta, and calls2C2CA24; its store is ROR19(value) at+54. This differs from the flat buff accumulator+58 used by recovered boots.

HP5 and MP31 also have current-resource adjustment paths. In the ordinary HP branch, code4125F2C rescales current HP with signed rounded `oldCurrent*newMaximum/oldMaximum`, subject to actor-state and special item/camp conditions. A browser policy that merely adds the gained maximum to current HP does not follow that observed branch. These conditions are retained without claiming every hero/server state.

## Movement percentages and property order

Equipment movement percentage uses2C2FB84 to modify property+64. Flag+94 controls stacking. When true it adds the existing and incoming percentages; when false it compounds `(10000+old)*(10000+delta)/10000`, with a minimum incoming factor10, rounding offset5000 and native integer semantics. Initializer2C2C1C4 writes flag94 as the inverse of its ninth Boolean argument. The hero-data agent separately found the base movement initializer forwarding false; selecting that wrapper for an active hero remains a separate proof obligation.

Default accumulator60=10000 and64=0 are independently proven: initializer2C2C1F4 loads constant10F4468 and stores eight bytes at+60. The passive constant is `0000e20400000000`; decoding ROR19 gives10000 and0.

For the ordinary calculation branch in2C2E440, with no custom callback:

1. Truncate `extra54*ratio60/10000`.
2. Add flat58 and base48; subtract baseReduction50.
3. Multiply this subtotal by `(10000+percent64)/10000` and truncate.
4. Add postFlat5C and the optional inherited contribution.
5. When the getter enables it, multiply the result by `(10000+finalPercent68)/10000`.
6. Apply the native clamp and negative-value policy.

The outer getter2C2E208 additionally supports context overrides, an offset90 transformation and conversion hooks. A callback at property+B8 can replace the baseline. This establishes the accumulator ordering, while leaving selected-mode overrides, exact per-property caps and attack-speed/CDR timing consumers open. The report does not claim a universal combat-stat formula.

## Pool rescaling and setter qualification

For nonnegative current pools and positive old maximum, the native HP and MP rescale simplifies to:

```text
floor((oldCurrent * newMaximum + floor(oldMaximum / 2)) / oldMaximum)
```

The product uses signed64-bit arithmetic; the native signed form adds or subtracts a half-denominator according to numerator/denominator sign before signed division. HP code4125F40..4125F88 and MP4125C28..4125C6C retain the exact instructions. This rounds a half upward for ordinary positive pools.

HP setter2FCC214 can delegate to a linked actor for wrapper flags78/1BC. Its ordinary body2FD186C reads the new maximum and clamps `min(max(requested,0),newMaximum)` at2FD18CC..2FD18E4, then stores ROR19 at ValueComponent+B8. The MP setter2FCCFCC delegates resource wrapper virtual98. Native wrapper family476B030 (constructor2F72BD0) and18 additional vtables share virtual98 entry2F73510→slot4AE6F38→actual body2F733B4. This body clamps `min(max(requested,0),virtualB0Maximum)` at2F7344C..2F73460, then invokes virtual130 for the actual write. Hooks can alter the requested value before clamping.

Among that retained family, vtable476B4C8 has virtualE8→2F754A8→slot4AE7350→2F754A0 returning true; the other18 share the base false predicate2F73794. Its virtualB0 resolves through2F73678→slot4AE6F68→2F73658 to ActorRoot+188 property31 at+6F0 and the normal property getter. This ties the admitted branch's clamp maximum to MP31. The separate native-energy-factory.md and energy-factory.json now establish class476B4C8 as Magic, registered for type0, and its configured installation for Angela/HouYi. Type1 selects NoEnergy/vtable476B650 for Arthur and has a false E8 predicate, skipping the MP item branch. Actual write virtual130 and other special branches remain qualified. No active battle instance was observed.

The normal native purchase branch establishes sequential transitions. Code36C4260..36C42EC loops consumed scratch entries and counts, calling slot4B38C68→36C0010 for each successful ingredient removal. That calls component virtual1E8/base36BFC04→36C807C→normal36C6504→36C0F94. The latter calls signed removal adapter36C1B64 with count−1, which synchronously invokes virtual210/base36C1B78 and the property/pool rescaling path.

Only after that consumed-entry loop,36C4320 calls4B38A28→36BEFFC for the resulting item. The add path uses virtual1E0/base36BF998→virtual268/base36C7F38→36C6410→virtual208/base36C0634. The last calls36C1B50 with count+1→virtual210/base36C1B78. Thus the normal source branch removes each ingredient and rescales its pools before adding/rescaling the resulting item. A single whole-recipe net rescale can lose intermediate rounding. The ledger retains12 bounded instruction ranges from the hash-verified73KB capture and validates every named function-slot relocation.

This establishes the normal branch's code order, while concrete component overrides, actor delegation and special inventory types remain qualified. No active purchase was observed at the legal gate. Old maximum zero, special state skips, linked actor paths and resource type checks still require explicit policy until their branches are established.
