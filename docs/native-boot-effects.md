# Native boots movement effects and unique group

The retained native SkillCombine table proves Lightfoot Shoes1411 effect914110 is a **flat raw +300 to MOVESPD15**. It is not the equipment `dwMoveSpeed` percentage field (which is zero). Upgraded1411-group effects supply +500, except Boots of Deftness1426 supplies +700. These are native property units; the property-to-movement/UI conversion is a separate proof.

| Equipment | Combine | Raw flat MOVESPD | Price priority | Unique group |
|---|---:|---:|---:|---:|
|1411 Lightfoot Shoes|914110|300|250|1411|
|1421 Boots of Fortitude|914210|500|700|1411|
|1422 Boots of Resistance|914220|500|700|1411|
|1423 Boots of Tranquility|914230|500|700|1411|
|1424 Boots of the Arcane|914240|500|700|1411|
|1425 Boots of Dexterity|914250|500|700|1411|
|1426 Boots of Deftness|914260|700|700|1411|

`public/reference/native-equipment/boot-effects.json` contains the seven source rows, receipts, selected disassembly, enum defaults, full resident-byte equality and field-offset checks. Regenerate offline:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_boot_effect_evidence.py --reference /Users/teodev/Developer/hok-reference
```

## Table identity and layouts

Managed `skillCombineDatabin.FindByKey` at IL2CPP RVA0x53ef304 explicitly passes native table79 and copies1048-byte rows. The resident table79 object points at a15,020,808-byte buffer. Fifteen bounded passive reads reproduce source key `d87f9dff4a929959` byte for byte, SHA256 `7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052`. Its13,612 records have1048-byte stride. All98 actual `ResSkillCombineCfgInfo` field offsets match registered offsets with uniform+8 relative adjustment. Nested `ResDT_SkillFunc` and integer-node actual fields also match; their preceding static constants are excluded.

Row3334 is914110, prefab `Prefab_Gear/Movement/1411E1`, duration−1, overlay maximum1. Its first function has type6, parameter0=0, parameter1=300, all other parameters/growth coefficients/extras zero; remaining function slots are−1. Metadata enum defaults explicitly name6 `RES_SKILLFUNC_TYPE_ADDMOVESPD` and15 `RES_FUNCEFT_MOVESPD`.

## Native amount consumer

The registered `SGSkill::SkillFuncPropertyDelegator` first method has handler attribute6 and callback stub0x430ffe4. Its actual slot0x4bee340 resolves to0x430f6e8. That body checks function type6 and supplies property15/add=true to generic property handler0x430ed80 (slot0x4bee328). This follows live slot pointers, rather than assuming a function body follows its trampoline.

The generic handler obtains the amount through0x430e710; parameter0=0 selects its flat branch at0x430f17c..1a4. It selects ActorRoot+0x188's property15 entry, then calls flat-add0x2c2f8d0. That function decodes property+0x58, adds the input integer at0x2c2f98c and writes it back with no multiplication/division. The inverse path subtracts it.

Parameter1 supplies the base amount. The per-parameter growth helper0x2eacb94 reads the corresponding growth coefficient; its actual slot0x4addeb0 resolves to0x2eacba8, whose zero-coefficient branch returns0 at0x2eacbf0. The parameter getter can apply runtime overrides and overlay count. Thus300/500/700 are the selected rows' one-overlay baseline, not a claim that arbitrary runtime overrides cannot exist.

## Unique group selection

The equipment effect getter virtual+0xd0 resolves through0x431e888/slot0x4beee78 to0x431e848 and returns row+296+24×index. The consumer reads combine ID+0 and unique group ushort+16. It obtains priority via virtual+0xa0, actual0x431e6e8, which returns raw `dwBuyPrice` at row+64. The insertion path at0x36c0800..874 passes those values to0x36c2c88 through slot0x4b38da8.

Each group entry records price priority, an insertion sequence, combine ID, equipment ID, group ID, active flag and pending-removal flag. Sequence producer0x352e6dc returns a counter and increments it; it is not a clock. Group reconciliation0x36c3190 removes pending entries, then:

* group0 enables every entry;
* a nonzero group sorts entries ascending and disables all except the final entry, which it enables;
* enabling at0x36c331c returns early if active+17 is already set, passes combine ID to the actor's buff manager, then sets active;
* disabling at0x36c34c0 returns early if inactive and ultimately clears active.

The exact virtual+0x218/+0x220 callbacks resolve to stubs0x36c34b4/0x36c3754 and actual bodies0x36c331c/0x36c34c0 through slots0x4b38dd8/0x4b38de8. Comparator0x40d4718 first keeps an already-active entry after an inactive entry when both have the same combine ID. Otherwise it compares signed price priority, then unsigned insertion sequence. For distinct equal-price boots effects, the later inserted effect wins before sequence wrap. Thus this source path does not add all movement effects, and does not select the largest movement value independently of price/order. Other passives on the same boots have separate group IDs and remain separate.

## Boundaries

This establishes flat MOVESPD modification and this effect-combine group's arbitration. It does not establish purchase eligibility, recipe replacement, all buff lifecycle behavior, property aggregation, speed caps, display division or physical speed. No app source was changed. Native code/metadata match retained12.1.1.6; runtime assets may contain the startup-merged12.1.1.7 diff, while the selected table79 bytes are explicitly equal to retained source. Captures use authorized passive process reads without target calls, freezes or UI actions.
