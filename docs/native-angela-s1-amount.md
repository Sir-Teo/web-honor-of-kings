# Angela S1 amount: source record and ordinary calculation

The packaged combine142100 contains flat280, flat growth56, physical coefficient0 and magic coefficient3000. Native hurt construction places parameters1/2/3 at payload`+104/+108/+10c`. The ordinary amount calculator independently divides each attack-stat×coefficient product by10000 and adds the flat term. These observations support the conditional source baseline:

```text
280 + 56 × (resolvedNativeGrowthLevel − 1)
    + trunc(magicAttackSnapshot × 3000 / 10000)
```

The **original source record installation is now joined** through the native table binding, actual `AGE::SkillFuncInstant` factory, record selection and 176-byte context copy. Final raw HurtData amount→displayed HP delta remains unjoined; no Game helper or damage amount was changed.

[`angela-s1-amount.json`](../public/reference/native-combat/angela-s1-amount.json) preserves the selected source row, raw parameters/growth,32 bounded native instruction ranges, passive capture receipts, pointer slots and explicit gaps. `tools/extraction/build_native_angela_amount_evidence.py` reproduces the report offline and checks10,008 signed64-bit reciprocal-division cases. Table79's full resident equality and all relative field offsets are established by the boots ledger; the selected AGE→combine142100 branch is retained by the skill damage-type graph.

The native table installer `0x26c1cbc`, at `0x26c1d24–0x26c1d40`, loads global `0x49b11a8` and installs its table through `0x409d458` into DataMgr wrapper `+18`. The captured global points through `0x72ff9f6348` to table object `0x72ffbcd428`, whose native table ID is79 and stride1048. This is the same object and buffer used by the whole-table equality capture; the reproducer rechecks every retained chunk against the 15,020,808-byte source. Buff-context setup `0x36ad638` uses this wrapper to look up the incoming combine ID and copies its DataRef to `+b0`.

The selected S1E1 program (`820bcbe4705acd79`, SHA256 `abba5e70049de1c0efd35aacc77e72e35935413b3ef76086447bedd654125cab`) has unconditional track5 `AGE::SkillFuncInstant`, storing `SkillFuncType=1`. Its omitted `effectParamIndex` is proved −1: native template initialization `0x28dfae8` writes `0xffffffff00000000` across fields `+48/+4c`, and the program overwrites only the low field. Schema property offsets and source bytes are preserved in the ledger.

The actual runtime factory is followed through its pointer slots: descriptor `+160 → 0x39fd61c → [0x4b6ee10] → 0x39fd564`, pool `0x49e6c10`, callback `0x3a7601c → [0x4b79990] → 0x3a7600c`, placement data `0x4a05980 → constructor 0x2aac5b8`, and concrete vtable `0x47000b0`. Its virtual `+78` reaches `0x2aab7a0`, which constructs a stack `SSkillFuncContext` and calls setup `0x2aaba24`. That setup reads type1 and index−1, selecting the first matching function through `0x36ad990`: row `+b8 + 176×index`. At `0x2aabf5c–0x2aabf98`, it copies all176 bytes directly to context `+60…+10f`. The common hurt callback receives this context and type1. Adjacent factory bodies and the separate Duration owner were excluded after resolving the real trampoline targets.

At the legal gate, DataMgr wrapper base and override pointers are NULL; this is an original code and static table identity proof, not an observed active cast. A separate installer can install an override through `0x409d498`, and later context replacement remains possible. The formula therefore states the unchanged original source baseline.

The key original path is hurt builder`0x412e348`, reading parameters through`0x2eaccdc`, then normal damage`0x2fecc04` calling slot`0x4aecca0→0x2fea76c`. The latter calls slot`0x4aeccb0→0x2fea98c`. Its ordinary branch at`0x2feab68` reads physical snapshot`+74` and magic snapshot`+80`, multiplies by payload`+108/+10c`, uses signed64-bit division by10000 for each term, and adds payload`+104`. The amount then passes through an outer numerator/denominator whose selector0 baseline is1/1; other selectors, keyed additions and callbacks remain separate.

The magic snapshot path is positive code evidence. Snapshot helper`0x2c7abf4` reads the standard property container's pointer`+180` and stores its value at snapshot`+10`. Builder`0x412e4fc` copies that snapshot at payload`+70`, so the value lands at payload`+80`. Standard property initialization`0x2fd0af0` computes entry`+108 + propertyID×48`; creator`0x280c970` aliases the same property object into entry`+18`. Property2 therefore has final pointer`+180`. This is a standard-wrapper layout proof; concrete actor wrapper selection remains in the independent factory investigation.

Parameter growth is conditional. `0x2eaccdc` reads context`+68 + 4×parameterIndex`, adds group growth from`+b4 + 4×parameterIndex`, and can multiply by an overlay count or replace parameters from context. `0x2eacba8` computes `trunc((resolvedGrowthLevel−1)/growthDivisor) × groupCoefficient`. For source `bGrowthType=0`, the divisor is1 and the growth getter resolves the originating skill slot. Slot byte`+36` can add1; byte`+a4` chooses a wrapped level getter. Consequently the formula names `resolvedNativeGrowthLevel` instead of silently equating every native state with displayed rank.

The later [growth-policy proof](native-angela-growth-policy.md) closes the original ordinary slot initialization: selected Angela source slots have `bIsUsableZeroLevel=0`, which initializes `Slot+36=0`, while the constructor clears `+a4`. In that unchanged ordinary state, `resolvedNativeGrowthLevel` is exactly the originating `Slot+10` learned skill level, so learned ranks1–6 need no +1 adjustment. Wrapped/replacement states and active-mode selection remain qualified.

A single-overlay, unchanged selected record with no optional additions and resolved level1/AP0 has baseline280; level1/AP201 gives340; level6/AP201 gives620. These are arithmetic fixtures, not observed HP changes. Source S1 has five configured child branches, but this report establishes neither five successful hits nor repeated-hit/overlay reduction semantics. Armor, output modifiers, crit/splitting flags, target category modifiers, shields and hooks remain outside this baseline. Final raw HurtData amount→displayed HP delta is also unjoined.

Reproduce with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_amount_evidence.py --reference /Users/teodev/Developer/hok-reference
```

Original code/metadata are12.1.1.6. Runtime resources may include the startup12.1.1.7 diff; the selected table79 bytes match retained source exactly. No active cast was observed and no target function invoked. All selected factory targets above were resolved from their actual retained pointer slots; adjacent bodies were not substituted. Native runtime code rewriting prevents interpreting a missed static reference as absence.

## Conditional browser arithmetic helper

`src/native-angela-damage.ts` now implements this selected ordinary rank/AP count formula and the separate signed32 factor158→154 stage. The generated profile pins the amount, growth, repeat, completion and stored-HP-unit ledgers. Tests replay the source fixtures and independent signed arithmetic cases. The helper does not yet replace Game's provisional S1 damage path; passive marks and dispatch/state integration remain separate. The later stored-HP-unit ledger closes direct final-integer subtraction, without proving every intervening modifier or numerical HUD presentation.
