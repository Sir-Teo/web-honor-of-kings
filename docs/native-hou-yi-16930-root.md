# Hou Yi16930 root requests

The new immutable proof `public/reference/native-combat/hou-yi-16930-root.json` has SHA256 `ff0fe68982de2a1024a9702a7cd7379a3d68c6187dd24399ec0af36bffb5dbbb`. It retains all20 tracks of this skill's actual root `0f72e931bd67af13`, rather than substituting Arthur's U1 program. The new prepared helper is `src/browser-hou-yi-16930-root.ts`; its generator is `tools/extraction/build_native_hou_yi_16930_root.py`.

## Root functional requests

Root11 is normal SkillCDTriggerTick at0 with only targetId0 serialized. The same registered class's original constructor and complete context dispatch/request worker execute under this root's exact default fields. Target default−1 is overridden0; omitted ratio/useSlotType/forbidRepeated/charging/override/specifiedCfg are zero/false. Ordinary useSlotTypefalse uses the actual valid context+C8. The exported selected helper requires C8=3, separately valid context/slot generations, and actual actor0/SkillComponent. SlotReady does not suppress the default repeatedfalse request. Output is slot3 CDStart withW1..W5 zero. This is a request: cachedCD calculation, current native slot binding and actual application remain separate.

Root18 HitTriggerTick11018 is stop-only: serialized eventFlags9=1 maps to template68, which the original ordinary ActionStart loop skips. Root10 at300 requests StopTrack18, alsoStopNotStartedTracktrue. Root18 is not a normal first-pass cooldown or damage request. Special Action.Stop/root23a/refund behavior is outside this ordinary root helper.

Root12 releases the previously proved U1B1 child on strict crossing of300; exact300 does not deliver it. Its immediate flag is omittedfalse; spawning the child does not authorize a same-pass child update. Root13 requests SkillUseCacheTick on strict crossing of700. Root0 authors only target0; its same-class constructor's stopMove default istrue and other stop/clear defaultsfalse. The helper emits this behavior request but does not implement the whole controller/FSM.

## Control and input windows

Root2 contributes forbidMove, forbidSkillAbort and delaySkillAbort over0..350. Root3 contributes the same over350..700 and sets abortFilterSkill0/1/2/3 plus abortFilterMove true. Constructor-default forbidSkill, forbidMoveButCanRotate and forbidMoveRotate remainfalse for both. These are exact authored/default request fields, not universal effective actor permissions. In particular, forbidMoveRotatefalse does not prove canRotate: effective movement/rotation and abort arbitration through the controller remain unported. There is no generic skill-silence contribution from these two events.

Original single-event runner fixtures use this root's exact0/350/600 starts and150/350/700 endpoints. Entry requires current>start; exactend remains active; strict crossing leaves; a fresh whole-window skip can enter and leave without update. Thus at exact350 root2 is active and root3 not entered; at351 root2 leaves before root3 enters in forward track order. A pending delayed abort can be affected by these callbacks; the helper only emits requests under explicit nonreentrant composition.

SetAttackDirDuration root1 is0..150 with bChangeRotateByFlashtrue. Its pointer/input-to-facing consumer and omitted constructor fields are not closed here. SkillInputCacheDuration4 authors cacheSkilltrue over0..700; track5 authors cacheMovetrue over600..700. The helper retains those authored requests and explicitly labels their omitted defaults/cache policy unported. It does not invent queued casts, saved input replay, rotation or generic skill cancellation.

## Animation

The ordinary selected16900 path uses track7: Spell3,0..1200, requested layer1, crossFadeFloat32(.15), loopfalse, applyActionSpeedfalse, playNextAnimfalse. Its kind11 blacklist excludes16911. Track19 is kind9 whitelist16911; track8 requires skin filter6=true for16907 and requests layer3. Alternate skins/avatars/conditional overrides are excluded by the root factory admission.

The exported original `hou-yi-Spell3-4284a903d087d21d.json` is legacy/selfCliptrue, start0, stop1.6000001430511475. Export hash is `09e65fe900155246a2ace156be2fcdd59ddf02c77d4feb63ed03831b1e38321d`; raw clip source hash and typetree hash are retained in the new profile. This is not Arthur's nonlegacy2second clip.

Six executions of the complete original managed CalculateAnimPlaySpeed with original direct getters exercise legacy and nonlegacy controls at candidate rates1/2/100. applyActionSpeedfalse ignores candidate actionRatio*playSpeed. The selected legacy nonloop path multiplies1 by Float32(clipWindow/Float32(Float32(1200)*Float32(.001))), producing **1.3333333730697632**. The helper requires the named legacy path and current resolved clip length equal the retained export. Actual callback installation, controller/state selection, crossfade, animation-clock reset/reuse, skin asset resolution and recovery remain caller-owned. Animation speed is separate from the supplied root Action rate.

## Integration contract

`createBrowserHouYi16930Root(actualRate, guards)` accepts an explicitly supplied installed NativeActionRate and ordinary unchanged root/context3/skin16900/legacy admissions. It does not call Arthur's rate producer or assume contextC8zero. `advanceBrowserHouYi16930Root(root, delta, cdValidity)` uses native shared Action arithmetic, per-pass integer truncation, root clamp1200 and strict-cross cleanup. It emits ordered source requests, first-positive/child-release flags, CD request and current movement contribution. Zero never invents a first frame. Exact1200 stays alive; strictcross ends and cleans remaining duration requests.

The output is a prepared request graph, not a complete20-track callback execution. Presentation tracks9/14..17, alternate skin animation, effective controller effects, full FSM/cache policy and special stop/refund are not implemented. Source action lifetime, current rate, cleanup ordering and successful child/receiver admissions must be respected by the parent compositor. The helper does not itself spawn or damage anything.

Ten focused tests pass, comparing all20 source tracks, constructor fields, all20 original duration sequences, CD fixtures, animation fixtures, exact endpoints, large skips, fractional action-rate truncation and dependency/code/clip hashes. `npx tsc --noEmit` passes. No Game edits, old proof changes, native calls, hooks, writes or UI actions were used.
