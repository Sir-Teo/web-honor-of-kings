# Prepared income allocation arithmetic

The new additive proof `public/reference/native-entities/income-share-kernel.json` binds the retained resident-equal allocation rows to original ARM arithmetic at `0x2cdd97c..0x2cdda20`. It preserves the previous income-allocation and level-policy proofs. No current process was read and no Game code changed.

`nativeIncomeSharePrepared` receives a prepared uint32 base reward, recipient count, divide type1/2/3, five nonnegative authored count rates, and nonnegative authored income rate. With count positive, the selected rate is `rates[min(count,5)-1]`; divide3 replaces this with10000. The arithmetic is:

1. `a = floor(uint32(base * countRate) / 10000)`
2. `b = floor(uint32(a * incomeRate) / 10000)`
3. Divide1 returns `floor(b/count)`; divide2/3 return `b`.

Each uint32 product wraps before unsigned division. A single combined fraction changes rounding and can conceal overflow. Zero recipients exit the original routine before arithmetic; the helper returns zero diagnostics for that case. Divide4 contribution is outside this API.

The original arithmetic slices run without callee stubs in10 offline Unicorn fixtures. They intentionally skip the external word observer between the slices; the earlier observer is also external. The helper explicitly requires both observers to preserve the supplied words. This is an arithmetic prefix, not a complete payout.

The caller provides a stronger ordinary-member admission than assuming an absent modifier: `0x2ce0be4` loads selected `wMemberChooseType` into w20; `0x2ce0b70..0x2ce0b88` creates `memberType == 6`, and `0x2ce0bac` passes that byte at stack+0x10. It becomes share-function local+0x290, whose bit0 gates the later getter. Four original ARM caller slices prove RANGE2/LAST_KILL3 flags0, member6 flag1, and member12 flag0 with a separate flag1. Thus the ordinary two members do not execute that override on this source route.

For completeness, `nativeIncomeRecipientOverridePrepared` separately implements the member6 arithmetic with an explicitly supplied getter value. Positive getter replaces the prefix with low32 of signed64 division of wrapped64 `(countRate * base * incomeRate * getter)` by wrapped64 `1000000000000 * (divide1 ? count : 1)` (SDIV zero denominator returns0). Nonpositive getter preserves the prefix. Five further original ARM slices prove the replacement, including factor10000 producing1 where the staged prefix produces0. Getter execution/producer and all later policy remain external.

`nativeRule4OrdinaryIncomeSharePrepared` is the compact browser-selected wrapper for lane402/419 and jungle404/421, member0 RANGE2 and member1 LAST_KILL3. The required `attackerType:2|3|4` selects jungle authored row1/2/3 (Organ/Soldier/Hero respectively); lane uses authored row0 for these ordinary categories. XP404 Organ has income rates0 for both members, while gold421 retains ordinary rates. Jungle row0 is empty and must not be selected by index analogy. XP uses EQUAL1 for RANGE, COPY2/2000 for LAST_KILL, all count rates10000. Gold uses COPY2, rates `[10000,8000,5500,4300,3700]`, LAST_KILL rate5000. The wrapper returns attackerType, attackRuleIndex and member metadata beside the result.

Rule4 remains an explicit browser mode choice. These functions do not select recipients, infer distance units, calculate the underlying reward, add stat/equipment/hunter adjustments, or perform the award setter. The full later per-recipient loop and award path are not executed by these fixtures.
