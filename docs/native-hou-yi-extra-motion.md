# Hou Yi S1 extra-arrow birth, endpoint and wrappers

The separate [source addendum](../public/reference/native-combat/hou-yi-extra-motion.json) and [prepared helpers](../src/native-hou-yi-extra-motion.ts) connect the existing integer Bezier kernel to typed motion leaves. Earlier S1/Bezier proofs stay unchanged. The generated profile exports `NATIVE_HOU_YI_EXTRA_MOTION` and `NATIVE_HOU_YI_EXTRA_FANOUT` for browser composition under explicit source-input policies.

The normal names A4B11/12 directly select moving programs. Strengthened names A4B11s/12s select separate **400ms wrappers**; each spawns its three named children at its own0/100/200ms. Every one of those six SpawnBullet records explicitly sets **bAgeImmeExcute=true** and bDestroyedBySpecialBullet=true. A prior analysis suggestion that these flags were omitted/false was incorrect; this new typed original-volume proof supersedes that suggestion. Main A4B00's omitted/false children remain a different route.

A4's extra HitTriggerDuration also explicitly requests immediate execution. Its source emission builder reads template28d and copies it to request13, feeding the independently bound common immediate initializer. Under the selected fresh ordinary branch, wrapper and child initialization therefore receive the complete current logical FrameDelta, not merely overshoot past an event start. A local0 child can be created inline during an immediate wrapper update. Fresh entries remain excluded from the already chosen normal ActionManager snapshot; reentrant or extra passes must be admitted separately. Wrapper400ms is not a child flight duration or a fixed wall-clock schedule.

All eight ordinary object2 leaves author birth translation(−300,1700,0) with objectSpaceId0. The valid ordinary SpawnObject helper uses actual Action actor0 physical position/forward at the leaf event entry. Its inherited local basis produces the birth point; it does not reuse the earlier query-sector center or button-time pose. ParentId is omitted/default−1 here, unlike the query object's explicit parent0. ModifyScalingtrue does not alter the bound integer position arithmetic. Normal objects last10000ms with motion0..9966; strengthened objects and motion last3000ms inside5000ms programs. A4B12s1 speed is14000; all other leaves16000. Left controls are+3000/+2000/+1000; right controls−3000/−2000/−1000.

A4B12s3 object2/motion require condition0false. Its condition0true target3 branch, zero translation and separate object/motion are retained as an alternative, not merged or run simultaneously. Actual source FilterTargetType result remains the caller's responsibility.

Bezier destId1 selects the admitted destination actor's primary physical position. The omitted endpoint offset iszero. A fresh source/host/generation guarded capture binds the canonical native zero vector, so the selected22cd690 equality branch returns the target center unchanged. This differs from ordinary main Move0's near-surface ActorInfo collision-size adjustment. Height helper2f03f68 then adds native CActorInfo+d8 bullet height and ActorRoot+380 to Y, preserving signed32 additions.15 whole original native center/height fixtures include nonzero baseY, nonzero root380, negative height and signed wrap. Actual source actor/target generations, physical selector, current ActorInfo and root380 must be admitted; no current-zero root380 is inferred from its reset default.

With default fixEndfalse and no acceleration/distance scaling, a changed target endpoint runs22cd690 and the height stage again. Update2f01ddc..2030 passes the new endpoint to223a574 with forcefalse. A changed endpoint invokes2239b0c, rebuilding the controls from the **original start**. That path does not reset context duration6c. The prepared retarget helper returns a new curve with no replacement duration, encouraging the caller to retain the initial clock.

Initial duration remains trunc(initial integer floorSqrt horizontal chord×1000/speed), not arc length. Exact duration samples the endpoint without parameter exhaustion; strictly greater requested event-local time sets exhaustion. Zero duration can set it during entry. These parameter flags do not establish a successful arrival callback, accepted hurt, death behavior, block response or target validity. Those remain separate from the arithmetic trajectory. Native event/object windows and scheduler/cancellation must also remain qualified.

The stable public functions are `nativeHouYiExtraBirthPrepared`, `nativeHouYiExtraDestinationPrepared`, `nativeHouYiExtraInitialClockPrepared` and `nativeHouYiExtraRetargetCurvePrepared`. Birth/destination return raw integer points directly. Guard objects make current source frame, actor identity, zero override/offset and selected condition requirements explicit. No Game/view consumer was changed.

Five new tests and TypeScript pass; the immutable348 original constructor/evaluator/clock cases remain dependencies. No target calls, writes, hooks or UI were used.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hou_yi_extra_motion.py
node --test tests/native-hou-yi-extra-motion.test.mjs
npx tsc --noEmit
```
