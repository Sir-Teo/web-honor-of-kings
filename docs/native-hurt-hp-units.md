# Normal hurt amount and stored HP units

The ordinary native final damage integer is subtracted directly from the current HP integer. The standard setter encodes the resulting integer using a bit rotation; it does not multiply or divide its numeric unit. This closes the **final damage→stored HP count** edge. Numerical HUD presentation and every earlier damage modifier remain separate.

The reproducible ledger is `public/reference/native-combat/hurt-hp-units.json`. Its10 bounded ranges, six resolved callback slots and five arithmetic fixtures are verified by:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hurt_hp_units.py --reference /Users/teodev/Developer/hok-reference
```

At `0x2fed2d4–0x2fed2e8`, normal hurt forwards the final stage's returned integer unchanged through slot `0x4aece30 → 0x2ff1798`. The apply function obtains current HP through `0x4aeb690 → 0x2fcc1cc`, preserving it in `w20` and incoming damage in `w22`. The ordinary path at `0x2ff1910–0x2ff1938` selects `min(damage,currentHP)`, computes `currentHP−appliedDamage` and calls the HP setter. A separate actor flag path can preserve oneHP; it is excluded from the ordinary fixture.

Setter `0x4aeb6a0 → 0x2fcc214` forwards desired HP through `0x4aebcc8 → 0x2fd186c` on the standard path. The latter clamps desired HP to `0..maxHP`, rotates the integer right19 bits at `0x2fd1928`, and stores it at property wrapper `+0xb8`. The standard current getter `0x2fd185c` reads this same field through `0x4bdadb0 → 0x40d46cc`, rotating right13 bits. The two rotations sum to32 and recover the integer exactly, including zero; they change representation rather than units.

For example, an ordinary final damage count280 applied to current HP3628 stores a decoded HP count3348. This is a code-derived fixture, not an observed cast or a claim that Angela's complete final damage always equals280. Damage output rates, armor, crit, shield handling, callbacks and target state occur before this final subtraction. Alternate/mock wrappers can replace the standard getter/setter.

The separate `ResBattleParam.iHurtRateMin=1000` must not be treated as a minimum damage of1000. At `0x2fecf48–0x2fecf78`, the code multiplies this value by pre-stage damage and divides by10000 before selecting the greater result. It is a rate floor with the source default10%, not evidence for HP units scaled by1000.

Original code/metadata are12.1.1.6; the runtime may have merged the startup12.1.1.7 resource diff. Captures are passive, scoped and non-atomic. No target function was invoked, no active battle was observed and no Game source was changed.
