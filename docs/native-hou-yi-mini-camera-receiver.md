# Hou Yi managed mini-camera receiver

This addendum binds the retained IL2CPP `SGCSkill.NtfSetMiniCameraEnter/Leave` methods to `MiniAreaCameraMgr`. It supplies a prepared receiver/lifecycle planner, not an active native mini-camera observation or full camera pose port. The machine-readable proof is `public/reference/native-camera/hou-yi-mini-camera-receiver.json`; the native authored event/default packet is separately pinned in `hou-yi-16930-mini-event.json`.

## Recipient and target

Enter at `62943a8` receives `objId, virtualId, cameraHeight, cameraAngleX, cameraDynamicYZ, cameraDynamicZ, cameraFOV`. It requires the player-op `SkillPIP` setting, nonzero `objId`, and equality of the complete handle returned by `ActorHelper.GetActorLinker(objId,true)` with `ActorHelper.GetHostCtrlActor()`. The receiver adds no separate nonzero-handle test after equality. The setting field is cross-bound through metadata, the CPlayerOpSettings constructor, and `CSettingOp.OnSkillPIPChg`; its current value remains an external input.

The other argument has a different role: nonzero `virtualId` resolves through `UnityObjMgr.GetGameObject(virtualId,false)`. A live Unity object supplies its Transform to `SetTarget`. Thus the source actor admits a host receiver while the virtual object's Transform selects the mini-camera target. Generic actor-index conventions do not replace either check.

The flat enter wrapper `5da0f84` consumes 24 bytes: objId at0, virtualId at4, height at8, dynamicYZ at12, dynamicZ at16, angle byte20 and FOV byte21. The flat leave wrapper `5da1250` consumes 12 bytes. Masked serialization is retained but unported.

## Parameters and selected packet

The separate native producer proof supplies the selected packet `[actorID, virtualID, 11000, 42, -1111, 0, 30]`. `SetCameraParam` at `5afe5d8` interprets its scalar inputs as follows, conditional on the needed mini-camera objects being available:

| Input | Source consumer | Selected interpretation |
| --- | --- | --- |
| height | `5afe744..760`: signed int converted to float32 and divided by1000; zero reuses manager+68 | 11 local camera Y units |
| angleX | `5afe6d8..6f4`: nonzero low byte converted to float; zero reuses manager+60 | 42 degrees input |
| dynamicYZ | `5afe6b8..6dc`: signed int divided by1000, stored at manager+6c; zero reuses that field | float32(-1.111) |
| dynamicZ | `5afeb08..28`: always signed int divided by1000 | 0 additional local Z; zero is not a reuse sentinel |
| FOV | `5afeb94..bc`: nonzero low byte; zero reads current mini Camera FOV at `5afec08..28` | 30 degrees input |

The local-position call at `5afeb2c..34` uses X0, Y=height and Z=dynamicZ/1000 plus height times a source-computed orientation term. This addendum does not port that term, full rotation/hierarchy manipulation, or main-camera behavior. In particular, height11 is not evidence that the gameplay camera zoom18 should change. The receiver helper records raw parameter call words; negative signed integer arguments consequently appear as their uint32 bit pattern in the event trace.

## Lifecycle

Enter cancels delay with `SetDelayEnd(false,0,true)`, writes the new virtual ID to manager+50, sets the target Transform, then passes the five camera parameters. When an old delay was active, canceling it first clears the old ID and closes it before installing the new target.

Leave at `62946c4` has no SkillPIP gate. It still requires nonzero objId and matching source/host handles. Positive signed delay arms the current manager and does **not** compare the leave virtualId. With nonpositive delay, it clears only a matching ID and attempts close. `CloseMiniCamera` returns while manager+50 is nonzero; otherwise its ordered calls are SetTarget(null), SetInnerPicShow(false), ChangeCameraEnabled(false), CloseExtraBloodShow. An immediate leave for a different ID therefore preserves an existing nonzero target ID.

The `LateUpdate` prefix at `5afeea8` subtracts `trunc(float32(Time.deltaTime*1000))` from signed remaining milliseconds while the delay flag is active. Remaining<=0 clears the delay and current ID, then closes. The helper admits finite nonnegative deltaTime up to1000 seconds and stops before target tracking.

## Validation and limits

`build_houyi_mini_camera_receiver.py --replay` reexecutes 138 original managed enter/leave/flat-wrapper/delay-prefix cases in isolated Unicorn. The helper tests compare every resulting state and ordered callback trace and verify source, dependency, and helper hashes. External callbacks explicitly supply settings, actor handles, Unity object results, manager instance and presentation methods. Required metadata/static roots are prepared; native exception/class-init behavior is outside the fixture domain.

`SetTarget` stores the Transform but further visibility/enabling depends on other Unity objects, screen-distance tests and UI state. No current setting, target object availability, active camera identity, rendered view, matrix, parent transform, or full pose is established. No Game/UI changes, target function calls, hooks, process writes, or live reads were used.
