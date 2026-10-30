# Lian Po passive activation boundary

The [source ledger](../public/reference/native-kits/lian-po-passive-activation.json) joins the four retained configured passive programs to named event/condition IDs and exact native registrations. It preserves the distinction between configured activation and an actual native passive instance receiving its events.

Metadata names event1 `TimePassiveEvent`, condition15 `EnterBattlePassiveCondition`, condition6 `ExitBattlePassiveCondition`, and condition28 `SkillLevelUpCondition`. Native manager registration directly maps these IDs to `PassiveTimeEvent`, `EnterBattleCondition`, `ExitBattleCondition`, and `SkillLevelUpCondition`. This is positive source registration, not a class-name inference:25ccf10 registers15 after calling the exact EnterBattle class getter;25ccd3c registers6;25cd1e8 registers28;25cd820 registers event1.

Fresh capture `lian-po-passive-conditions-1028-b` resolves each exact class through the guarded current registry and retains its factory tail/source prefix. Every used byte was equal on the end reread. The initial diagnostic expected a class attribute and stopped at EnterBattleCondition's null attribute pointer. Those classes use explicit manager registrations, so the final collector records null honestly and leaves enum admission to the independently recovered registration consumer. No unsupported attribute layout was accepted.

Configured10500/P0 has event1, parameter2=1 and no condition;10501/P10 uses condition15 and parameter2=0;10502/P11 uses condition6 and parameter2=0;10510/P100 uses condition28 with condition parameter1=1 and parameter2=1. Their AGE programs and row hashes stay pinned to the original kit ledger. The full native passive-table installation/registered field binding remains unresolved, so these are configured source profiles.

EnterBattleCondition has an initialized/reset byte68 latch. Its matching owner/generation callbacks set or clear that latch after validating the owning passive-event handle and its source predicate. ExitBattleCondition also has an initial/controller state path: with the relevant zero optional parameters it compares controller3a4>=3a0, stores the result in68, and its ordinary predicate reads that latch. A nonzero parameter48 selects a different timed comparison. The source producers and units of those combat stamps, bus event delivery, removal/death resets, and event ordering remain unbound. Browser damage or movement does not independently prove one of these notifications occurred.

SkillLevelUpCondition matches the event owner pointer/generation, compares its stored parameter40 to event28, and has optional filters at44/48. Accepted events set latch68; reset clears it. The source config supplies parameter1=1, but the complete parameter installation and learned-skill event producer are still needed before treating it as a browser S1-learn callback.

The native time-event consumer copies its prepared delay/count/dependency values from base event18/1c/24 intoC0/C4/C8, replacing a nonpositive count with INT_MAX. Each update decrements shared cooldown, admits at most one execution request when its count, condition, elapsed delay and optional dependency gates pass, subtracts the delay, resets conditions unless source row byteA6 requests retention, then increments its count. An ineligible condition clears elapsedD0 and resets conditions. A requested execution is not proof of successful action/buff installation. This proof does not infer a catchup timer or seconds-based passive gain/healing schedule.

The new generated profile contains these exact configured passive rows/program identities with `runtimeActivationAdmitted:false`. No Game/view consumer was changed. The next admission joins are native table126 bridge/resident identity/registered offsets, combat and learn-event producer delivery, then action/buff lifecycle and function cadence.

Replay:

```
python tools/extraction/build_native_lian_po_passive_activation.py
node --test tests/native-lian-po-passive-activation.test.mjs
npx tsc --noEmit
```
