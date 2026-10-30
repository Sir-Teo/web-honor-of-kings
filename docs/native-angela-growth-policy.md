# Angela source growth and AP input policy

For the original base-provider construction of Angela's slots1–3, `resolvedNativeGrowthLevel` equals the originating slot's integer level at `SkillSlot+0x10`. Her source `bIsUsableZeroLevel=0` removes the possible +1 adjustment, and the constructor starts the wrapped-level flag `+0xa4` at zero. This supports mapping browser learned skill ranks1–6 to that native integer **under the original ordinary slot state**. It does not equate skill rank with hero soul level or establish the state of a replacement/wrapped slot.

The source-bound S1 ordinary baseline can therefore be expressed as:

```text
280 + 56 × (learnedSlotLevel − 1) + trunc(effectiveMagicAttackCount × 3000 / 10000)
```

This remains a baseline before output rates, repeat-hit/overlay handling, armor, crit, shields, hooks and target modifiers. No Game amount was changed. The upstream amount copy and downstream stored-HP subtraction have their separate ledgers; neither turns this expression into a claim about complete observed damage.

`public/reference/native-combat/angela-growth-policy.json` retains25 bounded code ranges, actual callback pointers, selected source bytes, registered nested offsets and the full table22 equality check. Reproduce with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_growth_policy.py --reference /Users/teodev/Developer/hok-reference
```

## Original initialization path

Base registration routine `0x26c051c` allocates an `ActorStaticDataProvider` through slot `0x4b6c870 → 0x39c4614`. Its actual pool callback is followed through `0x49e2df0 → 0x3a6cae4 → [0x4b75928] → 0x3a6cad4 → placement0x49fcc30 → constructor0x2a1b85c`. The constructor writes vtable `0x46d9090`. Registration then supplies this handle to root `+0x430` manager, key2, at `0x26c0598–0x26c05a8`. Generic registration `0x264a7d4` stores the key/handle pair, and getter `0x264a620` retrieves that same key.

SkillComponent initialization requests key2 at `0x3683ef4–0x3683f0c`, then calls provider virtual `+0x78` for each requested slot. The recovered concrete provider's virtual `+0x78 → 0x2a1bb44 → [0x4aab4d8] → 0x2a1baf4` selects the hero-row path through virtual `+0x100 → 0x2a1ce18 → [0x4aab648] → 0x2a1cd80` for ActorMeta type0. This routine copies `row+0xc8+slot×20+11` into descriptor byte `+0x10`.

That raw byte is named `ResDT_SkillInfo.bIsUsableZeroLevel`. Its seven registered field offsets all match the recovered20-byte structure with the previously verified uniform+8 adjustment; its raw offset is11. Whole native table22 bytes match source `02cdbf7c50706834`, SHA256 `2120e789fbed0e185bf7a00a85dd01ca2d5b43459406e90aed4e0bb2ffffe627`. Source14210,14220 and14230 all store zero in this byte.

Native DataMgr `+0x48` is now independently bound to table22. Base installer `0x26c1da4–0x26c1dc0` loads global `0x49b11c8 → cell0x72ff9f60f8 → object0x72ffbca9b8`, whose native ID22 and stride960 match the complete table capture. Setter `0x409aef8` installs it as the wrapper's base at `+8`. Lookup `0x409af4c` can prioritize a separate override before falling back to this base; an unchanged base row is an explicit condition of the source baseline.

Descriptor consumer `0x2f82cfc` forwards `(slot!=0) && descriptor.byte10` in creation argument `w5`. Creator `0x2f823fc` forwards its low bit in initialization argument `w6`; `0x2fa68b4` stores it at `SkillSlot+0x36`. Constructor `0x2fac468` explicitly clears `+0xa4`. Consequently the ordinary selected source slots start both adjustments at zero.

For combine142100 `bGrowthType=0`, the growth getter resolves the originating slot. At `0x2eac8e8–0x2eac908` it checks `+0x36/+0xa4`; the zero/zero branch reaches `0x2eacaf8`, reading `SkillSlot+0x10` directly. If `+0xa4` is set, it uses the wrapped getter at inline `+0x3c`; if `+0x36` is set, it adds1. Those alternatives remain valid native behavior and must not be collapsed into a universal displayed-rank formula.

## AP count basis

The AP operand is the effective native property2 integer. Raw `HeroCfg.iBaseINT+0x6c` copies unchanged to ActorStaticData `+0x58`, and ordinary property initialization passes that integer as property2's base. The standard property-entry layout places its final object pointer at wrapper `+0x180`; the attacker snapshot reads the value without scaling into snapshot `+0x10`, subsequently copied to damage payload `+0x80`.

The independent equipment stat-application ledger maps property2 to raw `dwMagicAttack`. With effective equipment ratio10000 and the default extra ratio10000, the raw equipment integer contributes the same integer to the AP accumulator. Damage uses coefficient3000 divided by10000. There is no additional /1000 conversion on this AP input path. A browser's AP total matches this operand only for the aggregation/modifier rules the browser actually implements.

## Limits

These are original ordinary construction paths, not a captured active battle. Other native mode routines can register alternate providers; override rows, dynamic skill replacement, linked/wrapped levels and later slot mutations can change the result. There is no completed native output-notification→rendered rank-label join here. Code/metadata are12.1.1.6; runtime startup may include the12.1.1.7 resource diff, while the selected table22 resident bytes match retained source exactly. All reads were passive and scoped; no target function was invoked.
