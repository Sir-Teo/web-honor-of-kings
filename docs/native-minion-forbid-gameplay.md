# Normal-minion decisions under Angela S2 restriction

Normal minions now keep their admitted decision clocks running while the selected Angela S2 initial control142291 blocks movement and new skill requests. Previously, Game's shared stunned-input check froze the entire bot. The change applies to the23 configured normal keys. Other controls, hero input, siege AI and complete taunt/fear behavior remain qualified.

The existing Cinder control model owns entry, strict-after1000ms completion, rule4 replacement and deferred own-contribution removal. The bot's outer period2 and inner gate3 keep their existing source ordering. Movement remains held even when a chase already has a destination. Once the restriction leaves, physical movement can resume on an Actor frame whose tree step is skipped. The later [reaction-stop integration](native-minion-reaction-stop-gameplay.md) adds the preceding authored stop Tick: an active basic root stops at positive entry, while released projectiles keep their independent clocks. This corrects the earlier counter-only checkpoint's accepted-root-survival assumption.

## Original instruction evidence

`public/reference/native-minion-behavior/forbid-admission.json` records72 original-code sessions and312 admission observations. The sessions compose:

- Controller358e244/358e2b0 movement-counter add/remove; type1 changes240.
- Controller358e034/358e0b8 slot0 forwarding through3685640 to SkillComponent274.
- Complete ObjAgent CanMove2d05574, CanUseSkill2d0ecb4, its helper3592204 and original forbidden-slot query36853d0.
- Original named method registrations, CRC constants and exact thunk/relocation chains.

Movement fails with positive240 or a generation-valid owner whose entityF4 is zero. A positive slot0 counter rejects a new skill request; unrelated readiness stays separately prepared. Independent movement/slot restrictions, nested contributions, balanced leave ordering, entity flags0/1/2 and owner-generation boundaries are covered. Reference counts remain balanced. The movement notification recorder observes the updated counter after each mutation.

The retained metadata independently names Attack_Path6 and State_OutOfControl25. GetCurBehavior returns controller50. Separate AddOutOfControl35963e8 requests25 and maintains a control-priority list; its recorded code is a locator for subsequent work, not a completed taunt/fear integration. These fixtures do not translate every restriction into that behavior mode.

Important admissions remain explicit. Profiling is neutral, the movement redirection dictionary is empty, the slot exemption mask is zero, the BT-only exemption producer is false and unrelated skill readiness is supplied. Counter notifications record without mutating state. Behavior starts at Attack_Path6 and remains unchanged with those producers. Complete ForbidAbility event execution, reentrant observers, agent resource replacement, dynamic exemptions and other state/control mappings are not proved by unchanged fields in these sessions. The earlier142291 ledgers separately bind its actual event template, movement/slot calls and lifetime.

Regenerate with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_forbid.py`. It reuses unchanged output. The full220KB proof is not imported into gameplay JavaScript. No new runtime dependency or controller abstraction is added.

## Quick reproduction

In **Lane-minion attacks**, choose a normal wizard, place the target at1 metre, enable AI and click **Restrict source for 1 second**. This prepares the existing142291 receiver path at Action time zero; it does not simulate a complete Angela projectile hit. The next positive Action enters the restriction.

Seek15:10 Action ms remain, eight tree steps have completed and no root is accepted. At16 the restriction releases while the tree is held. At17 the next tree step accepts an attack. For a retained melee chase, apply the restriction at8; movement holds through23 and resumes on the skipped tree frame24.

Reapply at15 to inspect replacement: the old contribution survives until its stop drain, the new one keeps movement/skills blocked, and no bot clock resets. At30 there are15 completed tree steps,10 Action ms remain and no root is accepted. At31 the restriction leaves and the next root starts. The lab distinguishes pending/active/released restriction state, exposes the contribution list only after using this control and records `minion-source-forbid` for save/load, replay, rewind and branching. Older recipes retain their report shape. The button is disabled for siege keys.

## Earlier counter-admission checkpoint

All3,125 tests, routine smoke/TypeScript and the Pages production build pass. The60 focused controller/lab/control checks pass. After adding notification receipts, all8 dedicated regressions recheck the final ledger and Game behavior. They cover every normal key, movement between tree visits, accepted-root release, replacement, unchanged qualification for other controls and portable pending/active/released recipes.

Pages entry `index-R0YQAL7u.js` has5,318 files/768,341,367 bytes:220,412 bytes above the preceding checkpoint, including220,202 bytes of static proof. No proof JSON is fetched by normal gameplay. This is delivery accounting, not a phone performance benchmark.

An owned Chrome run exercises0/15/16/17/24, replay and rewind, then a new restriction branch through17/30/31. Both gameplay comparisons match. At30 the tree has completed15 steps despite the active restriction. The actual Save download is checked with the CLI; the preceding AI recipe also remains exact. Separate metrics are412×1000 with client/scroll widths412, and the inspected screenshot keeps status and controls readable. The final run observes no page exceptions or error log entries. A data favicon removes the lab's previously observed unrelated404 request. Browser receipts, screenshot and downloaded recipes use ignored `artifacts/performance/minion-forbid-*` files. Responsive desktop evidence does not establish physical-phone performance.

Three180-second/seed42 CLI worlds complete2,728 paired frames apiece with81/80/81 actors for Arthur/Angela/Hou Yi. Changed controlled-minion decisions alter battle workloads; these are gameplay regressions, not equivalent performance comparisons. The earlier manual attack recipe also keeps its exact CLI result. All237 packed meshes verify without rewriting outputs; unchanged source preparation is reused. The owned browser exits, its debug listener closes and only its exact temporary profile is removed.

The main remaining gaps are complete control-to-behavior/resource transitions and their callbacks, other normal-tree branches, current native settings and siege initialized category dispatch. This checkpoint closes the declared142291 ordinary adapter rather than claiming full native control parity.
