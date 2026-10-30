# Angela S1 passive mark branch

`public/reference/native-combat/angela-passive-mark.json` binds the selected142100 ADDMARK/TRIGGERMARK records to registered native handler attributes, actual trampoline slots, a newly identified full-resident mark table and the configured passive AGE programs. Reproduce offline with `tools/extraction/build_native_angela_passive_mark.py`; four focused tests pass. No Game source changed and no active cast or native function invocation was observed.

## Independent passive hurt

Native DataMgr+30 leads to a table wrapper whose base table has ID129 and record stride272. Its complete76,788 resident bytes match source resource `92dd064680cbbc7a`, SHA256 `f470a6779de149ed335d6be2e3f243e3b57bfc15a6a5154308695ba9672e8a66`. Row31 at byte8584 is mark14200. Its native consumers read layer-effect=true, auto-trigger=false, max layer10, only-trigger layer0, trigger layer1, cost layer0, last-max-time3000, and zero trigger/add immunity/cooldown words. The named managed struct's registered offsets have an8-byte wrapper/header difference from the native raw record; native consumed offsets and actual source matching remain primary.

The row's native string ID resolves exactly to `Prefab_Characters/Prefab_Hero/142_CaiWenJi/skill/P1E2`, resource `e2cae2dc90f89948`. This100ms action has an enabled, ungated HitTriggerTick at time0 referencing combine142900, followed by a time0 SimpleSpawnBuffTick referencing142901. Combine142900 independently binds P1E1, resource `61b7668b53f9f542`; that200ms action contains a type1 SkillFuncInstant.

The142900 MAGICHURT record's parameters are `[0,10,0,200,…]`, all growth entries are0, and its overlay fade is0. Under the previously proved unchanged ordinary amount calculator, its **scalar baseline before any layer multiplier** is `10 + trunc(AP × 200 / 10000)`. Active S1's combine142100 has its own flat280/rank growth56/AP3000 record and target-state fade7000. These are separate HurtData constructions. Adding a guessed passive amount to the active baseline before mitigation/rounding would conflate distinct pipelines; applying the active100%/30% repeat factor to passive damage is unsupported.

## Actual mark handlers and layer state

Registered `SGSkill::SkillFuncBuffDelegator` function attributes select enum28 and29. Enum28's function pointer is trampoline3716c94; actual slot4b3bec8 selects3716698. Enum29's pointer is3716e8c; actual slot4b3bed0 selects3716ca0. Adjacent3716e98 is a different handler and must not be substituted for29.

The ADDMARK payload decoder40ce240 reads the selected parameters: mark14200, mode0 and false extra flag. Its mode0 branch calls mark insertion2b1f114. New mark initialization sets its layer to1. An existing ordinary mark invokes AddLayer2ebb180, which reaches2eba8a8 and clamps the incremented count+78 against config.maxLayer at+24. Because the selected auto-trigger byte is0, this branch adds the layer without automatically invoking the threshold-trigger path.

TRIGGERMARK3716ca0 builds its selected mark14200 payload through40ce1a0 and calls2b1ffa0. With param2=false, the target's mark-rule unit selects its map keyed by the originator actor word+34 and markID. The positive extra-flag alternative uses actor word+5c instead; it is not selected here. This mark grouping is separate from active142100's target/combine repeat grouping.

The explicit trigger2ebb270 requires current count>=row.triggerLayer1 when only-trigger-layer is0. Trigger execution2ebb0d4 uses the current count because layer-effect byte+20 is1, then calls2ebaad8. That routine stores the count into new SkillUseContext+cc at2ebac74. The first newly initialized mark is therefore count1 at this boundary; existing marks increment before the explicit trigger when the authored operations execute in that order.

The ordinary selected Target1 forwarding join is **open after an audit correction**. Previous dispatch receipts36e7ca4/36e7e20 belong to SelfSkillCombine offsets68/6c/70; selected142900 uses TargetSkillCombine_1 at84 and a different dispatcher. Captured parameter multiplication remains valid for caller-supplied nonzero n. The following upstream copy edges remain retained: BufferMark's virtual+a0 follows2d2aa40 →4ad0658=2d2a980. This copies the SkillUseContext into the owner's execution context+48 through4ae89b8=2f8edb4; instructions2f8f16c..170 map SkillUseContext+cc to execution-context+198. Common action startup2d29498 attaches that context reference to the P1E2 Action+1d0 data bag under the exact key from global49b0070.

P1E2's actual HitTriggerTick enters at36e70c8 and retrieves that same keyed parent context at36e739c..3b8. Its combine application forwards the context through4aec330=2fdb7a0 →4aec340=2fdb874 →4aec480=2fdd9dc. New BuffContext construction copies the parent execution context through4ae89c8=2f8f288 into child+48. The SIMD copy at2f8f740..748 preserves the parent's+198 word in the child's+198 word.

Child activation then reaches BuffContext virtual98 →36ae528 →4b37f88=36ae470 →4b37e38=36abd48. On its successful path, x20 remains `this+48` and36ac414..438 attaches that child execution-context reference to the P1E1 Action+1d0 data bag under the same49b0070 key. The retained x20 restore at36ac08c belongs to an early-return path and cannot reach the attachment block. Finally, Instant setup2aac2dc..e0 copies the execution-context+198 word to SSkillFuncContext+224.

For a nonzero mark count n1–10 and unchanged ordinary parameters, the already-proved parameter reader multiplies each parameter+growth by this explicit+224 count before the ordinary amount calculator. Therefore the separate passive MAGICHURT baseline is **`10*n + trunc(AP*200*n/10000)`**. This can differ from `n*(10+trunc(AP*.02))` because AP division happens after coefficient multiplication. Parameter replacement, original-path overrides, subsequent mitigation/output/shields and final HP application remain separate.

## Separate movement property effect and remaining ordering

P1E2 also spawns142901. Its function6 has parameters `[1,200,…]`; registered PropertyDelegator attribute6 points to430ffe4, actual slot4bee340 selects430f6e8, and its type6 branch requests property15 through4bee328. This is a property effect, not added damage. Its percentage basis, overlay combination and expiry require the property consumer; enum naming alone does not prove a2% movement implementation.

Source142100 function records and S1E1 AGE tracks author MAGICHURT, ADDMARK and TRIGGERMARK in that order at time0. Generic same-time track dispatch traversal has not yet been fully joined in this ledger. Full mark TTL updates, refresh/clear semantics, actor replacement, death/removal reentrancy and final hurt hooks also remain separate. The3000 table word alone does not establish a browser expiration timer.


The historical Self-branch forwarding flag remains false. The separate [corrected Target1 recipient proof](native-angela-passive-target-recipient.md) supersedes that selected-route claim and closes ordinary marked-target/count forwarding using the actual Target dispatcher and registered Target1 offset84.
