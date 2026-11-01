# Angela S2 initial control duration

Initial BulletTrigger target combine142291 remains a **control-only** dispatch. Its table row has no direct HURT functions, and its ordinary S2E91 action contains behavior, animation, ForbidAbility and presentation tracks. It must not be assigned a standalone initial damage packet.

Under the explicitly admitted unchanged ordinary target path with no duration modifiers, its nominal control action lasts **1000 local action milliseconds**. This comes from row142291's iDuration at native/raw offset0xa0, rather than the prefab name, the authored1500ms animation or row142290's1500ms duration.

## Duration consumer

BuffContext36ad01c invokes36af39c, which uses an explicit context duration override when present, otherwise the source row's0xa0 duration. Growth/property additions, source duration hooks/callbacks and special source multipliers can change that value. The selected row's baseline fields and the absent-modifier source inputs yield1000 in actual retained ARM64 host execution.

Setup then calls Action.SetDuration2d27844. Positive1000 replaces the action's authored1500 length and rescales eligible event timing. The ForbidAbility class registration attaches the same Duration base queried by the setter, and its duration-scalable virtual resolves2ac8c44→2ac8c3c, returningtrue. Host setter fixtures execute its actual integer instructions with explicit event-class/scalability stubs and confirm1500→1000; supplied750 and1500 also scale to those lengths. These fixtures do not emulate whole BuffContext activation or all dynamic modifiers.

The source subsequently applies source and target duration adjustment. In particular, the selected row's control-effect category enters target adjustment36abb88, whose resistance/property inputs can shorten the duration. The baseline helper requires **no target control-duration adjustment** rather than claiming every recipient has a one-second stun.

## Recipient and restrictions

The ordinary Target dispatch retains source actor0 and accepted candidate actor1. ForbidAbility's authored attackerId1 resolves Action actor1 through2d272a8 and saves that candidate's handle at38. Its registered descriptor factory resolves to constructor2e84a48/vtable4758738; enter and leave point to2e7f67c and2e8048c.

The source explicitly sets forbidMove, forbidSkill and forbidMoveRotate. Template constructor36a1010 zeroes the omitted BT-only, force and skill-filter flags in the selected branch. Movement enter calls358e244 with counter1; move-rotation uses counter5. Matching leave calls358e2b0 with the same indices. Those functions increment/decrement the controller's stacked counter array. Removing this effect does not guarantee that another control effect has released its contribution.

Skill enter2e81708 and leave2e80f08 invoke matching controller set/clear routes for the admitted source slot filters. The retained ordinary HeroController binding and base methods forward these to SkillComponent. Full AI/current-skill interruption, dead/immune/proxy controllers, observers and overlapping restrictions remain outside this narrow helper. The separate SetBehaviourModeTick explicitly requests delayed current-skill stop; its exact interruption phase is not replaced with a guessed immediate cancellation.

## Clock boundary and separate pool effect

The relevant clock is the newly created control action's local clock. Root S2 cast time, missile child time and pool time are different clocks. Initial effective delta, cadence/scaling and modifier inputs remain caller-owned.

Under the retained ordinary Action runner, equality with length still updates; strict crossing performs a final clamped update and stops the action. Stop leaves its active ForbidAbility event and removes this contribution. The pure sampler therefore reports active at local1000 and inactive after crossing. It does not claim an exact wall-clock release instant or global actor ability state.

Row142290 belongs to the pool17 secondary TargetSkillCombine and S2E9/function7. Its1500ms duration is separate from the initial142291 setter and S2E91 control. A candidate can receive it only through that independently accepted pool dispatch. Its presence does not extend the initial ForbidAbility action to1500ms.

## Reproduction

The generator `tools/extraction/build_native_angela_s2_initial_control.py` writes `public/reference/native-combat/angela-s2-initial-control.json`. It retains row/program hashes, exact native code and indirect slots, two passive descriptor receipts, source-derived defaults and actual ARM64 duration/setter fixtures. No target calls or writes occur during replay.

`src/native-angela-s2-initial-control.ts` exposes `sampleNativeS2InitialControl(effectActionLocalMs,admission)`, reporting only this effect's contributions and `initialDirectHurt:false`. Five focused tests and TypeScript pass. No Game, renderer or UI changes were made.

## Game lifecycle follow-up

Game now uses a target-owned `BrowserAngelaS2Control` instead of an Actor-timed list. The new [lifecycle transcript](../public/reference/native-combat/angela-s2-control-lifecycle.json) verifies the exact original row against the source table and binds the original executable snapshot. Seven prepared native admission cases establish rule4/max1 same-ID replacement, including reverse-order stop requests and invalid generation/Action exclusions. Four original BuffContext startup cases forward the full frame delta, including zero; three original Action completion cases preserve exact1000 and queue stop after crossing. These are retained-code stages under supplied providers, not an observed active native control or whole ForbidAbility execution.

A real missile collision supplies its full current frame once, so a66ms birth starts the independent control at66, rather than0. Fresh start-zero events wait for positive Action time. Old controls advance before projectile producers and never receive a second visit in their birth pass. Actor updates do not age this clock. Exact1000 remains blocking; a strict crossing queues Leave, with restrictions retained until the selected shared pre/post Action drain. Same-ID replacement works across casters and removes only its old contribution. Other stun/control families keep their own state.

The selected Game baseline still uses nominal1000, unit Action rate, no resistance/duration modifiers and its existing immunity/kind3 admission. Accepted control survives source death; target death/generation cleanup discards that target's contexts. Existing channel/recall interruption is a browser policy and does not claim the source delayed-current-skill-stop phase. Controller/AI Forbid filters, allocator/hooks, reentrancy, changed rates and complete native teardown remain outside this integration.

The existing S2 lab at `/tools/interaction/simulation-lab.html?scenario=angela-s2` now reports control activity and remaining Action milliseconds alongside the independent pool slow. Its replay fingerprint includes the control contexts. Focused model/Game tests exercise real cast timing, zero startup, Action/Actor separation, equality/crossing, replacement, owner loss, unrelated control and source-input integrity; use `npm run test:game -- s2-control` for the short loop.

Integration verification passed all 2,795 tests, the Pages production build and all 237 packed-mesh artifact checks. The nine focused control tests took 200ms locally. Browser receipts observe control active with 10ms remaining at1.32s, then inactive at1.386s while the independent30% slow stays active. Removing the pool subsequently restores3600 movement; the complete command replay matches. The390px lab has no horizontal overflow and no captured console errors. Saved local receipts and screenshot are `artifacts/performance/angela-s2-control-browser.json` and `angela-s2-control-lab.png`; these are development-browser observations, not native or physical-device parity.
