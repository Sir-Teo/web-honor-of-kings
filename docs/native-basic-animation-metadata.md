The existing `basic-attack-cycle.json` and generated `NATIVE_BASIC_ATTACK_CYCLE_STEPS` already contain the exact animation/clip metadata needed by the basic attack adapter. Use the accepted root's `nativeBasicAttackCycleStep(...).animation`, preserving that root ID before its ChangeSkill event chooses the next one. No duplicate profile is needed.

| Root | Clip | AGE event window ms | Root duration ms | Source clip stop seconds | Legacy |
|---|---|---|---|---|---|
|14200|Atk1|0..1166|1166|1.2000000476837158|true|
|14201|Atk2|0..1166|1166|1.2000000476837158|true|
|14202|Atk3|0..1233|1233|1.2000000476837158|true|
|16600|Atk1|0..1500|1500|1.533333420753479|false|
|16601|Atk2|0..1500|1500|1.533333420753479|false|
|16900|Atk1|0..1000|1300|1.133333444595337|true|
|16901|Atk2|0..1000|1300|1.133333444595337|true|

Every clip starts at0. All nine ordinary animation records (two conditional records per Hou Yi root) omit layer, startTime, endTime, speedType, playSpeed, speedRatio, bLoop, applyActionSpeed and setNormalizeTime. Their own shared PlayAnimDuration template defaults are pinned in `angela-s1-animation.json`: layer1, start0, end99999, speedType0, playSpeed1, speedRatio1, loopfalse, applyActionSpeedtrue, normalized-timefalse. These defaults are not all1 playback speed. The matching resolved legacy clip clamps the requested end99999 to its length, producing the table's stop and start0. A different resolved/installed clip requires its own admission.

For a unit installed Action rate, the existing `nativeBasicAnimationSpeed` gives14200/1:1.0291595458984375,14202:0.9732360243797302,16600/1:1,16900/1:1.133333444595337. The source stages first convert the rational Action rate through double→Float32 and multiply playSpeed; the managed speedType0 path multiplies speedRatio and, only for nonloop legacy, clamped clip window/eventSeconds. Use the helper with the actual prepared Action pair rather than scaling those displayed baseline numbers in arbitrary precision. Hou Yi uses1000ms animation-event duration, not1300ms root duration. Arthur's conditional Mecanim route passes legacyfalse; do not apply its clip/event duration quotient.

Angela's selected ordinary kind11 track excludes14211; the existing unchanged ordinary context guard remains necessary. Hou Yi condition0false selects track6 with crossfade0.10000000149011612/playNextfalse/breakSameLayerfalse. Condition0true selects track7 with crossfade0/playNexttrue/breakSameLayertrue. Both share the clip and speed arithmetic, but their state-entry policies differ. The practice adapter currently explicitly chooses condition0false; browser active clip names cannot prove that native condition.

The current handoff is `Game.basicAttack`→`unit.animationName` and incremented `animationSequence`; `NativeBattlefield.update` passes the whole unit into `NativeHeroAnimator.update(dt,unit,moving)`. The animator sees a new sequence, calls `startAction(animationName,true,...)`, resets the Three action to playback rate1, then only its existing selected Angela Spell1 branch applies a special speed. `startAction` also serves public inspector play. A new basic-request speed must therefore be applied in the Game sequence path after successful start, and clear on unrelated/default public play; it should not globally change `startAction` or inspector time semantics. No consumer was edited for this note.

For Angela/Hou Yi, the animator already has `VerifiedNativeLegacyClip` per source name. Before applying basic metadata, require selected name==request.clipName, source.curveSha256==request.retainedSourceClip.sha256, exact start/stop equality, legacytrue/selfCliptrue, and compiled clip.duration==stop−start. The loader verifies the full source carrier hash before parsing; the pose player separately admits rig root/path identities. Checking name or duration alone does not establish the chosen source clip.

Arthur currently has only the30Hz sampled export in `NativeAnimationSource.clips`; it has name/duration/tracks but no authenticated source-carrier hash. Its manifest identifies the original clip, but the current loader drops that manifest identity and performs no export hash check. A source-profile length equality can qualify a browser metadata choice, but cannot be described as equivalent to the legacy source-curve hash admission. Native Animator subtype, actual callback delivery, crossfade/state reuse/recovery and current source selection remain unproved. Existing complete managed host fixtures cover the conditional arithmetic across all nine records, not those controller facts.
