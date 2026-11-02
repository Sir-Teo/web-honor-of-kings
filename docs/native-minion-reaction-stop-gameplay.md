# Minion reaction stops and continuing decisions

Arthur's ordinary hit, charged hit and Whirling Strike now stop a selected minion's active basic root when their reaction enters. Normal minions keep advancing their admitted AI clocks through these movement/skill restrictions. The same stop integration corrects Angela S2's initial142291 effect: its authored delayed-stop request can stop an ordinary minion root when the current slot's delay flag is false. The earlier counter-only checkpoint incorrectly retained that root.

A root stopped before release cannot emit its later projectile, hurt or ChangeSkill Tick. Children already accepted retain their own victims and clocks, and an earlier installed skill replacement keeps its separate expiry timer. The Game adapter releases only that root's owned animation and pending destination; it preserves the normal bot's target and decision state. Restriction entry callbacks run once at positive Action time, including when a zero-time prepared effect waits for its first update. Superseded pending effects cannot deliver a late stop.

The subsequent [ultimate hurt integration](native-minion-ultimate-stop.md) connects the matching immediate stop in Arthur166300/166310 and distinguishes that1000ms contribution from knockup. The verification below retains this earlier checkpoint's scope.

## Source joins

`public/reference/native-minion-behavior/reaction-stop.json` records146 bounded original-code executions. The complete SetBehaviourModeTick consumer2a7a520 runs with the original template constructor28e29ec, then composes with the selected controller, SkillComponent, ordinary context, Action stop queue and manager/track teardown. Actor lookup, motion requests, optional auxiliary lookup and nonmutating observers remain declared producers.

The constructor supplies stopMove=true, both slot masks0 and clearMove=false. The exact source programs request:

| Reaction | clearMove | Immediate stop | Delayed stop |
|---|---|---|---|
|Arthur A1E1|true|true|false|
|Arthur S1E1|false|true|false|
|Arthur S2E1|true|true|false|
|Angela S2E91/142291|false|false|true|

Each stop track precedes its matching ForbidAbility track. Those four Forbid records have identical literal typed movement/skill/rotation properties. Their500ms or selected1000ms lifetimes still use their own existing Action models.

Immediate stop follows35946f8→3686920. Delayed stop follows3594734→368697c: valid active/current slots with ADfalse request the same reason13 stop; ADtrue sets AC pending. Neither consumer queries the separate forbidSkillAbort mask. All seven selected minion-root Forbid programs author forbidSkillAbort but omit delaySkillAbort. The selected Game minion adapter admits ordinary slot0/no external AD override; it does not turn arbitrary ADtrue contexts into immediate cancellation.

The original ordinary context route473c798.virtual78→2d29268 clears its Action handle, marks the Action stopped and queues teardown. At depth0 the original manager drain reaches active track Leave; positive execution depth defers that teardown. Fixtures also cover invalid generations, masks0/1/2/high-bit/−1 and W32 shift wrapping. The source constructor and executed code bytes, selected source programs, exact relocation joins and producer limits are retained. Regeneration reuses unchanged output.

This is a declared ordinary-context composition, not a recovered current minion context factory. Other context subclasses, reentrant callbacks, native navigation/cache cleanup, complete cross-family manager ordering and animation recovery remain open. The subsequent [readiness composition](native-minion-readiness.md) executes the original readiness consumers under explicit default admissions; the post-stop active-handle publication remains a prepared handoff. The lab's recast frame does not prove complete native attack cadence. The existing category/immunity admission and independent hurt pipeline remain qualified.

## Fast reproduction

Open the **Lane-minion attacks** lab with Arthur and normal wizard `166001:1`. Place A at1 metre, enable AI and seek7. Click **Arthur attacks minion** to queue real player input for Actor8. At13 the delayed hit stops the unreleased minion root and enters its reaction at66ms. At19 the reaction has38ms left while the tree has completed10 steps. At20 it releases on a held tree frame;21 accepts the next Game root. Moving Arthur out of range on a recorded branch can prevent the hit. Pending input, owned reactions and their recovery survive save/load, replay and rewind.

For independent child ownership, use wizard variant `1660012:1`: request one manual attack, seek8, move A far, then seek20. Its shot is already released and ChangeSkill10022 is installed. Prepare the source restriction and step21. The root stops, while the shot and installed replacement remain. Continue61 for the old victim's hit. Applying the restriction at8 instead also preserves the shot while preventing the later ChangeSkill Tick.

## Verification

Nine dedicated regressions verify all146 original results, once-only entry, all31 accepted root profiles, pending and late142291 interruption, retained children/replacements, actual Arthur basic/charged/S2 and Angela S2 projectile hits, continuing decision clocks, existing immunity admission, portable replay and out-of-range branching. The speed/permission regression group passes182 checks. The full integration suite passes3,134 tests; the production build and actual browser checks are recorded at this checkpoint. No new runtime dependency or XML interpreter is added, and the full proof is excluded from gameplay imports.

Pages entry `index-BCICFHDa.js` contains5,319 files/768,707,340 bytes,365,973 bytes above the preceding checkpoint, including365,437 bytes of static proof. Preparation reuses unchanged projections and all237 packed meshes. Three180-second/seed42 worlds complete2,728 paired frames apiece with80/80/82 actors. Their changed battle workloads are gameplay regressions, not equivalent CPU or physical-phone comparisons.

The owned desktop browser observes7/12/13/19/20/21/35 for the Arthur case: source HP1,870→1,736, one cancelled root, no first shot, then one later hit leaving hero HP9,910. The out-of-range branch keeps source HP1,870 and cancels no root. The late142291 case observes8/20/21/61: one parent cancellation, the installed10022 replacement retained and the old shot leaving its victim at9,883HP. Both replay/rewind comparisons match, and both actual Save downloads match through the CLI. Earlier restriction, priority-AI and manual recipes also remain exact.

Separate412×1000 viewport metrics have client/scroll widths412; the inspected reaction screenshot keeps controls/status readable. The final browser capture observes no page exceptions or error log entries. Browser receipts, downloaded recipes, screenshot and worlds use ignored `artifacts/performance/minion-reaction-*` files. The owned browser exits, its debug listener closes and only its exact temporary profile is removed. These are responsive desktop checks, not physical-phone benchmarks.

The earlier3,125-test checkpoint remains historical. Its counter and lifetime observations still stand; its active-root-survival assertion is replaced by the original stop-consumer composition and current regressions above. Generic stun/knockup mappings, siege decision scheduling and complete core gameplay fidelity remain unfinished.
