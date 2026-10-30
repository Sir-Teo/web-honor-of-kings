# Current tutorial camera identity and matrix boundary

The fresh typed current Moba camera corroborates the chosen FOV30 and pitch42 profile. Its actual local pivot offset is `(0,12.0465326309,-13.3790273666)`, whose length is about18.00326. This is an observed transform distance, not a fresh read of the controller's zoom field. The anchor is `(17.6550006866,1,-10.5280008316)`; its height1 matches the retained Angela follow-height field. The older tutorial camera capture followed hero169 at height1.2 and has different object identities.

The current managed camera is `0x70363da8a0`, positively typed `UnityEngine.Camera`, with native pointer `0x7124f85020`. `Moba_Camera.get_currentMobaCamera` at IL2CPP4808134 selects this reference through metadata cellf1a9d78, class static-fields pointer+b8, static offset0. The static value is a Camera, not the Moba_Camera controller. CurrentPipeline remains `Yarp.YARenderPipeline` at `0x72f3523d20`.

The captured native lens is perspective FOV30, near0.3000000119, far1000, aspect1.7799443007, full normalized viewport. Projection getter Unity94777c calls c9b4a0; dirty byte510 is0, admitting the captured native+C0 matrix directly as that getter's result. Projection mode514 is1. The matrix has X/Y scales2.0967233181/3.7320506573 and conventional near/far terms−1.0006000996/−0.6001800299. The XR singleton pointer is null.

View getter Unity947710 calls c9d6f4. Current byte512 is1, so executing the getter would derive `flipZ × TransformWorldToLocal` and update native+80. No getter was called. The passive +80 cache is stable across end reads and agrees with the captured, independently stable transform chain within1e−5 using host double geometry. That corroborates the pose, while preserving the distinction between a passive cache and a freshly evaluated getter. Host geometry is not a bit-exact Unity SIMD replay.

The nearest blocker is the current render submission route: the typed YARenderPipeline instance does not by itself establish which camera bundle it submits. Metadata identifies type46171 field345630 `m_rendererBundleDict`; its registered field offset, selected Camera/CameraData association, and render consumer remain unbound here. Input consumer receiver identity and render target/pixel rectangle also remain unbound. These gaps prevent claiming active GPU camera parity or native touch-to-world input parity from the currentMobaCamera static alone.

`collect_current_tutorial_camera.py` was executed by root using only bounded procfs reads. It checks fresh package/PID/maps/library biases, host generation24, seven exact source code ranges, typed identities, the finite native GameObject component list, and a bounded Transform parent chain. It captures dirty flags and stable end reads. Reads are non-atomic. It performs no native calls, writes, hooks, UI actions or application edits.

Replay with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_current_tutorial_camera.py`; inspect [the proof](../public/reference/native-camera/current-tutorial-state.json). Three focused tests verify admission boundaries, profile corroboration and payload hashes. This proof is separate from particle LOD selection and changes no Game or render policy.

## Post-victory full-HUD fountain capture

After Victory→Continue→NewHeroAward→OK, the new guided battle has a newly resolved host actor `0x6ee5d13948`, generation24, config142. The collector now requires explicit `--expected-host` and `--expected-generation`, traverses the source root→context→HostPlayer→actor handle before and after, and rejects identity changes. The completed capture used prefix `post-victory-fountain-camera-1028-a`.

The new typed Camera is `0x6f07c8fc80`, native `0x7122261600`. FOV30, near/far/aspect, perspective/full viewport, projection dirty0/mode1, and view transform flag1 remain the same. The anchor is `(-56.2990036011,1,-52.3820037842)`; its X/Z agree with the fresh host raw position `[-56299,0,-52382]` divided by1000 to float precision. The pivot is `(0,12.0465326309,-13.3790283203)`, pitch42.00000754°. This is further current-camera corroboration, with the same active render/input routing qualifications.

Replay the separate [fountain proof](../public/reference/native-camera/post-victory-fountain-state.json) with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_current_tutorial_camera.py --capture-prefix post-victory-fountain-camera-1028-a --output-name post-victory-fountain-state
```

The subsequent narrow pipeline-field attempt found source gameplay root cell `GameCore+4c00f50` null and terminated before reading any pipeline metadata. It did not complete a render association join. `collect_current_camera_pipeline_fields.py` retains explicit expected-host guards and now rejects null root before dependent traversal. No fallback to the old host/root or spatial scan is attempted.

## Guided core match, fresh generation13

The separate `guided-core-match-state.json` captures the current source-selected Moba Camera under root0x6ec5b65000/host0x6ec753e470 generation13. This guided match is not a plain PvP baseline. All source code and root/host/generation guards passed before and after. Camera0x6eecd821f0 has FOV30, perspective/full viewport, pitch42.00000754°, anchor(3.22300005,1,-6.80100012) and pivot(0,12.04653263,-13.37902832). Projection dirty0/mode1 and viewUsesTransform1 retain the same cache qualifications. The nearby host endpoint was recorded earlier; no simultaneous host-position-to-camera-follow equality is claimed.

Collectors now require explicit PID, expected root and library biases in addition to host/generation. Their executable PT_LOAD map guard distinguishes a loaded ELF image from a contiguous read-only raw-file alias. Fresh maps include IL raw alias0x7081200000 and Unity raw alias0x70bbc00000. Those are not load biases: code PT_LOAD RVA differs from file offset by0x4000 and writable segments by0xc000. A first attempt at raw-alias+RVA failed exact source-code equality and stopped before camera/global traversal. The subsequent capture freshly admits the still-loaded segmented executable images IL0x714e820000 and Unity0x7176451000 through maps plus seven exact source ranges. No previous camera/host identity was reused.

Replay with `build_current_tutorial_camera.py --capture-prefix core-match-camera-1028-e-loaded --output-name guided-core-match-state`. Render submission and touch-input camera associations remain unproved; no Game/render change follows from this capture.

## Solo Practice HouYi/Solarus, generation14

The collector now requires `--expected-hero` and checks the requested config rather than assuming Angela142. `solo-houyi-state.json` records host0x6ee8d00438 generation14/config169 under root0x6ee72ab000. The typed current Camera is0x6eefcacb80; FOV30/pitch42° and the lens/projection/cache qualifications persist. The anchor height is1.2000000477, contrasting with the earlier guided Angela capture's1.0. This source-selected current-camera snapshot alone does not establish its cause or general hero camera-height rule. Solo Practice and disabled AI/waves are context supplied by the root's ordinary UI interaction, not claims of a plain PvP state. No consumer changes were made.
