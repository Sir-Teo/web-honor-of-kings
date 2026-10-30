# Lian Po packed amounts and growth

The separate [source ledger](../public/reference/native-kits/lian-po-packed-amounts.json) extends the immutable original kit inventory. It admits conditional S1 main105100 and third ultimate105302 prepared physical amounts, a shield105250 packed component, and ordinary growth modes0/2/4. It does not admit final damage, effective shield absorption, or the complete kit.

For unchanged source rows, one overlay, no optional keyed/attack-intensity/override terms, and a standard property5 resolver with both special-form predicates false, the prepared S1 amount is `wrap32(55 + 11*(resolvedGrowth−1) + trunc(extraPhysicalAttack*1500/10000) + floor(max(0,targetProperty5Total)*500/10000))`. The third ultimate packet is `wrap32(600 + 300*(resolvedGrowth−1) + trunc(extraPhysicalAttack*15000/10000) + floor(max(0,targetProperty5Total)*1000/10000))`. Physical armor, damage reduction/output/category/fade and final HP stages remain separate.

This is a positive native consumer join: the primary physical path calls normal calculator2fea76c, then packed calculator2fead44, then adds their results at2fec14c. The initialized mode12 dispatch table reaches2feaebc. Source parameters6/7 become payload160/164. Packed high byte5 is independently named `RES_FUNCEFT_MAXHP` by metadata field102815 and its compressed default0a. Bit16set selects the target handle; mode0 requests total; low16 supplies500/1000. The positive routine uses unsigned64 multiplication after a signed nonnegative clamp. The supplied total must be the value returned for the actual target `ValueProperty + 48*5 + 0x120` wrapper. That address differs from the standard property base/total wrapper used by the shield; arbitrary current-HP/cache substitution is excluded.

The complete property resolver2fcf8c4 also supports special forms through22f2480/22f25dc, including skill-slot9/23/31 state. The helper explicitly excludes these branches. Naming property5 MAXHP does not prove every current cache or special-form result equals a browser maximum-HP variable.

The shield handler was independently registered: native method attributes bind function27 to4134914, trampoline4be02f8 to4131ed4. Its parameter17 goes to the **different** packed calculator413b514. `85984082` selects property5, total-minus-base mode2, the caller-supplied recipient handle, coefficient850, and no coefficient growth. Its component is `trunc(wrap32(wrap32(total−base)*850*resolvedLayer)/10000)`, with no nonnegative clamp. The actual source uses the recipient `ValueProperty + 48*5 + 0x108` wrapper for both getters. The helper exposes only this component; source baseline/property810 modifiers precede its addition, and buff200 output reduction follows. Self-recipient identity, effective capacity, absorption, expiry and successful installation remain unadmitted.

The source growth switch preserves `w1=mode−1` for modes2/4, then performs the real SkillComponent slot lookup368638c. They select native slots1/3. Mode0 instead reloads originating executionContext+c8. In the guarded ordinary branch, selected slot+a4 is zero, learned level comes from+10, and flag+36 adds one only when set. Original Hero105 source slot flags0..3 are all zero. Linked/wrapped levels, alternate providers, absent-slot fallback, special-form overrides and actual learned-rank limits remain excluded. This closes the previously unresolved fixed-slot growth mapping without assuming that all packets grow from their originating slot.

Fresh bounded passive captures `lian-po-amount-methods-1028-b` and `lian-po-growth-switch-1028-a` rederive root/hero169/gen14, module identities, source instructions and registry binary-search entries, then reread every used byte. All used bytes matched at the end. This is sequential equality, not an atomic snapshot or ABA exclusion; it does not observe Lian Po gameplay. The failed earlier amount-methods-a diagnostic is not an admission source.

The same registered method capture binds function58 ADDEP to431161c and116 ENERGY_CHANGE_AFFECT_PROPERTY to4313224. Handler116 registers/removes a conversion through ValueProperty48→PropertyComponent70 using source property29 and coefficient2000. Handler58 verifies configured energy-kind305 against the energy component before its amount dispatch. Their downstream energy arithmetic, passive event/condition activation, native passive-table loader and heal selector17 are still unclosed. These source facts do not authorize a guessed passive regen/damage-reduction implementation.

Replay with the reference venv:

```
python tools/extraction/build_native_lian_po_packed_amounts.py
node --test tests/native-lian-po-packed-amounts.test.mjs
npx tsc --noEmit
```

There are24 complete native packed-calculator fixtures and18 original growth-switch/slot-lookup fixtures, all executed in host Unicorn ARM64. The standard property total/base values and excluded special-form predicates are explicit external stubs; debug and reference-release stubs do not affect selected arithmetic. No target function was invoked and no Game/view consumer changed.
