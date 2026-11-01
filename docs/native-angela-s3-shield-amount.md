# Angela U1 shield amount successor

The original ordinary amount path for source self-effect142310 produces850,1300 and1750 at originating skill-slot ranks1,2 and3 with zero AP. Rank2 with effectiveAP100 produces1388; rank3 withAP1000 produces2630. This closes an **amount-only prepared baseline**. It does not establish installed shield capacity for an active battle, overlay arbitration, depletion, or the lifetime of the independent SuperArmor Action.

The source row, registration and separate3300ms self-Action are retained unchanged in `angela-s3-self-effect.json`. This successor executes the full normal packet builder `0x412ffa8`, including original `HurtInfo` constructor `0x3000ffc`, reset `0x3001118` and snapshot initialization `0x2c7b2f4`. Its parameter calls execute original reader `0x2eaccdc`, growth selector `0x2eac5f0` and coefficient path `0x2eacb94 → 0x2eacba8`. The actual142310 row has growth type0, so a prepared originating context slot3 is requested; the supplied valid slot has rank at`+0x10` and zero`+0x36/+0xa4` adjustment flags. The getter returns that rank, producing flat parameter1=`850+450×(rank−1)`. This uses skill rank, with the ordinary provider qualifications in `native-angela-growth-policy.md`.

The snapshot-provider stub supplies an effective native AP integer at snapshot`+0x10`. Original packet copy places it at`+0x80`, flat at`+0x104`, AP coefficient8800 at`+0x10c`, and ordinary selector0 at`+0x100`. The original ordinary calculator `0x2fea76c` and coefficient helpers execute. For ordinary small values the result is:

```text
850 + 450 × (originating skill rank − 1) + trunc(effective AP × 8800 / 10000)
```

Do not use that unbounded expression as exact native arithmetic. Packet builder then applies two signed32 multiplying stages. With the prepared neutral factors both equal10000:

```text
scale(v, factor) = trunc(signed32(v × factor) / 10000)
packetAmount = scale(scale(ordinaryAmount, 10000), 10000)
```

The negative AP fixture confirms truncation toward zero. Artificial rank1/AP250000 yields−208646, andAP1000000 yields21856 after the low32 stages. Those are arithmetic coverage cases, not assertions that such AP is reachable in the game.

Function27 caller `0x4131ed4` binds the ordered endpoints through original GOT slots:

| Slot | Endpoint | Bounded result |
| --- | --- | --- |
| `0x4be0288` | `0x412ffa8` | Common shield packet amount |
| `0x4be02a0` | `0x4130dfc` | Source shield property adjustment |
| `0x4be04c8` | `0x413b514` | Packed contribution added to adjusted amount |
| `0x4be02a8` | `0x4130f5c` | Contextual reduction after packed addition |

The complete property modifier executes with actual rotate decoder `0x40d46cc` (`0x4bdadb0`). It reads source wrapper`+0x810` and encoded fields`54/60/58/64/5c/70`. All-zero contribution preserves the input. Nonzero fixtures distinguish this from simply ignoring the stage: rank2/AP100 with fields54=100,60=5000,58=25,64=2000,5c=10000,70=1000 produces1740 from1388. Separate64/70 comparison fixtures are retained without naming either field a cap or assigning an unproved default construction policy.

The caller reads `SSF+0xf8` and resolved parameter17 into a two-word tuple for packed calculator `0x413b514`. The context growth array starts at`+0xb4`, making`+0xf8` growth17. Both raw source entries are zero for142310. The full original calculator runs against this zero tuple, skips each zero word before property/layer resolution and returns0. This zero-word path is independent of property values and layer selection; dynamic parameter overrides would require separate admission. Caller adds the result at`0x4132440` before reduction. The complete `0x4130f5c` executes against a prepared empty function201 collection and preserves its input.

The proof deliberately supplies the effective AP snapshot, originating slot handle/rank, zero optional execution metadata and keyed packet fields, and empty reduction collection. Logging, map setters and retained reference-release helpers are inert fixtures. It does not prove live actor properties, default shield-property construction, successful full caller admission, or downstream installation. No native target was launched or invoked and no Game code changed.

Reproduce and check:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_s3_shield_amount.py
node --test tests/native-angela-s3-shield-amount.test.mjs
```

`angela-s3-shield-amount.json` retains original code bytes/hashes, the reconstructed native image hash, exact GOT bindings,13 host fixtures, and dependencies on the unchanged row/growth-policy seals. The portable tests verify those dependencies and arithmetic fixtures; regeneration additionally executes the original ARM64 under Unicorn on the host.
