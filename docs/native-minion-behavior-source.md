# Lane-minion behavior source map

All31 selected lane-unit ActorInfo resources now resolve to two byte-complete authored behaviac programs. This closes the resource-to-tree join needed for the next lane-AI integration; Target acquisition remains provisional; the later [actor-target approach integration](native-minion-approach-gameplay.md) closes the selected slot/context and movement-threshold join.

Subsequent checkpoints connect [normal nearest ranking](native-minion-nearest-gameplay.md) and the primary selector's [structure attack-route filter](native-minion-line-gameplay.md). Numeric siege priority2 is now source-bound; its initialized category dispatch remains unresolved. The source-map findings and validation below retain their original checkpoint scope.

The later [waypoint integration](native-minion-waypoint-gameplay.md) connects the ordinary finite-route getter's two ordered advancement stages for all31 keys. Native route/cache installation, route-distance abandonment and complete BT scheduling remain separate.

The subsequent [target-consumer source checkpoint](native-minion-targets-source.md) executes the complete normal admission/replacement wrappers, priority query and candidate consumer. It closes category ordering and current-target fallback without translating BT visits into rendered-frame timers. Persistent Game targeting still needs route/pursuit abandonment and visitation integration.

The [route-distance checkpoint](native-minion-route-distance.md) then executes the original pursuit distance consumer with its waypoint side effects and adds the matching arithmetic helper. XZ chooses the projection fraction, XYZ contributes to the floor distance, and the authored10000 comparison uses that integer result. Full BT visitation remains separate.

The [decision-clock checkpoint](native-minion-bt-clock.md) composes the original lane update, completed BaseAgent step, CanUpdateCurFrame and post commit. It joinsD8/E4/105 ordering under declared visits and distinguishes the lane branch's configured outer period20 from the inner node gate. Complete node visitation and persistent Game targeting remain unfinished.

The subsequent [Parallel checkpoint](native-minion-parallel.md) connects ordered pursuit/attack child passes, terminal result precedence and running-sibling abort requests for the normal tree's node2. It adds a callback helper without inferring recursive abort or accepted-Action cleanup. Full tree composition and movement/skill leaf ownership remain separate.

The later [movement-action integration](native-minion-move-target-gameplay.md) retains a normal minion's selected actor while approaching, checks its current position on resumption and joins source search/reach boundaries to the existing attack handoff. Its1,026 original action fixtures do not close full-tree priority preemption, pursuit abandonment or agent admission.

The [composed Attack_Path integration](native-minion-attack-path-gameplay.md) now joins those normal-tree target, priority, pursuit, movement and completion transitions in Game. The original-fixture-backed clock and Parallel helper run with compiled SelectorLoop control and prepared leaf producers. Native outer admission, other normal behavior/control branches, exact recursive abort and siege category dispatch remain separate; this is not a complete original160-node interpreter execution.

| Selected family | Units | Program key | Nodes |
| --- | ---: | --- | ---: |
| Normal |23|`a10b779693106ed2`|160|
| Siege |8|`8f0cc046bdfea219`|125|

`public/reference/native-minion-behavior/profile.json` retains each ActorInfo URL/hash, the exact monster row bytes, raw sight radius and tree assignment. Both original XML files remain byte-identical to their recovered `BtExported` resources. The profile preserves every node/property/attachment in original order, alongside method expressions and class counts. Source rows have12 normal units at7000 raw sight radius,11 normal units at8500, and8 siege units at8500. These are row inputs rather than current effective sight values.

Both trees initialize `p_srchRange` with `GetSightArea()`. The normal Attack_Path branch keeps or acquires a target, applies route/pursuit abandonment and periodically considers a replacement through `GetNewTargetByPriorityAtkCurLine`. The siege branch requests `GetNearestEnemyWithPriorityWithoutJungleMonster(...,TargetPriority_Organ)` and retains target positions. Both explicitly select slot0, approach through `IsSkillMoveToTarget`/`MoveToSkillTargetWithRange`, request `RealUseSkill` and wait on `IsUseSkillCompleted`. Their no-target paths clear selection, move to the current route waypoint, or terminate movement and request Idle. Control, death and game-over branches are preserved too. This describes authored declarations, not a completed execution of their native consumers.

Ten method names are joined through the existing captured length-appended CRC table to actual ObjAgent registration constants and exact wrapper/ELF-relocation/body chains. The method set covers sight, frame gating, target admission, both normal acquisition calls, normal replacement priority, siege acquisition, movement predicate/request and completion. The code image is12.1.1.6, SHA256 `6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40`. The relocation carrier is identified separately in the profile; file-backed relocation facts do not authenticate current process cells.

The whole original `CanUpdateCurFrame` body at0x2d13d7c runs in48 offline ARM64 fixtures without external calls. It compares `uint32(D8-E4) >= period`. Equality admits the update; subtraction wraps as unsigned32. A successful comparison sets byte105 to1; a failed comparison retains that byte. Thus the declaration `CanUpdateCurFrame(3)` alone does not establish an every-third-frame scheduler: population/reset of D8/E4/105, caller visitation and native BT resumptions still need their own joins.

`GetSightArea` at0x2cfe1ec forwards to controller0x358adb0, which reads ActorRoot188.property4e0 and calls getter0x2c2e208 with1/0 flags. Separately, source row `iSightR` at28 is copied into ActorStaticData10. The intervening property installation and current modifiers remain open. Likewise, movement consumers have receiver and skill-specific branches. The tree's method names alone do not justify changing the current ranged retreat policy.

The remaining gameplay joins are concrete:

- Numeric `TargetPriority_Organ` parsing and the actual candidate/priority worker, including visibility, camp, actor categories, tie order and route-line filters.
- Current sight-property initialization/modification and target attackability.
- Slot0 movement thresholds, approach completion, route-distance and pursuit counter consumers.
- Full native BT scheduling, preemption, completion/abort ownership and the selected agent/controller period.

Reproduce source authoring with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_behaviors.py`. It reuses identical XML/profile outputs. Ordinary game development requires only the checked-in files; this offline extractor is outside normal dev/build preparation. `npm run test:game -- minion-behaviors minion-attacks minion-basic-lab` passes24 focused tests, including all source joins, registration constants, unsigned frame-gate fixtures and the existing Game/lab regressions. Routine smoke/TypeScript checks pass. No new browser gameplay behavior, runtime import, dependency or performance improvement is claimed by this source checkpoint.

The REA process-capture wrapper observed the initial extractor exit0 but returned `cleanup_incomplete`: it could not read an ownership token for a Chrome renderer. Read-only process inspection found that renderer under the user's already-running Chrome process, rather than the extractor, and no remaining extractor process. The user browser was left untouched; provider temporary-root cleanup remains unverified. The partial result is retained as `artifacts/performance/minion-behavior-source-partial.json` and is not presented as a clean completed REA Evidence record. The final source ledger additionally identifies its relocation carrier. Final direct-execution/reuse receipts verify the current generator and unchanged-output behavior.
