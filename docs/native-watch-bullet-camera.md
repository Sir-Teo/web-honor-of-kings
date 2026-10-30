# WatchForm bullet camera consumer

`CWatchSkillCameraMovement.OnWatchCameraFollowBulletEnter` at65c0a2c is a real managed bullet-camera consumer. Its lifecycle is also concrete: `CWatchFormLogic.OnFightStart` creates it and callsWatchStart; `CWatchFormLogic.Update` invokesitsUpdate; OnFightOver callsWatchEnd and clears the member. This establishes a WatchForm path. It does not admit the ordinary player Hou Yi main-camera route.

The enter handler ignores absent maps and owners already tracked. For a new owner matching staticfocus0, it invokesWatchFormLogic.FreeFocus before adding the owner→bullet mapping. It does not immediately move the camera or replace an existing owner's bullet. Exact native phase→EventRouter94/95/47→delegateMethodInfo routing remains unresolved; the separate native AGE event proof is an immutable dependency, not an assumed listener join.

ProcessBulletTrack enumerates those pairs and resolves the bullet throughUnityObjMgr.GetGameObject. For a valid object it readsTransform.position and tests that position plus the defaultBulletPositionFix `(0,10,0)` withMoba_Camera_Boundaries.isPointInBoundary(false). Only a pair whose owner equals staticfocus0 changes the camera. If inside, it setsisMoving18 and callsMoba_Camera.SetAbsoluteLockLocation with the **unmodified bullet position** andthreefalse arguments. The boundary offset is not added to the camera request. SetAbsoluteLockLocation has its own hotfix and boundary-adjustment stages, so this helper produces a request rather than a final camera pose.

Outside pairs are queued for removal after enumeration. A focused outside pair also clearsisMoving, callsWatchFormLogic.FocusHero with the old focus ID and then zerosstaticfocus0. Invalid bullet objects take another removal branch and can register a1000ms timer. The valid-object helper excludes the timer branch.

There is no bound direct phase2 cached-ID→matching removal callback. This class declares no OnWatchCameraFollowBulletLeave method. Source-proved cleanup is invalid-object/boundary removal and WatchEnd's whole-map reset. ReleaseAnyFocus resets the staticfocus IDs only. A browser must not invent phase2 matching removal or follow-on-cast behavior from this proof.

`src/native-watch-bullet-camera.ts` contains the bounded prepared decisions.64 whole enter wrappers and64 valid-object leaves match captured ARM64 execution in isolated Unicorn memory. Container predicates/storage, object/transform reads, boundary results and UI/camera calls are host-prepared dependencies/effect sinks; originalfloat32 position+offset arithmetic executes natively in the host oracle. No actual Unity camera, native target, UI action or process write was used.

Replay with `tools/extraction/build_native_watch_bullet_camera.py --replay`; test with `node --test tests/native-watch-bullet-camera.test.mjs`. Camera FOV, pitch, zoom, active view/projection and the ordinary player's lifecycle remain separate.
