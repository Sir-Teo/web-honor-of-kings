# Hou Yi ultimate receiver requests

`BrowserHouYi16930Receivers` is an isolated prepared nominal receiver manager. It owns accepted effect contexts and emits damage/control/movement/camera/secondary-function requests; it does not mutate HP, final controllers, visibility, camera, input or skill roots. No Game edits are included. Source supplement `hou-yi-16930-receivers.json` is SHA256 `efc5cd10345189d05493887a52d78ec2715482b43b57fc6b84b4390393035659`.

| Combine | Original receiver | Nominal Action | Immediate execute / stop |
|---|---|---:|---|
|169300|U1E1: SkillFuncInstant0, distinct SkillFuncDuration75|2000ms (row0)|1 / 0|
|169310|U1E2: SkillFuncDuration7|1000ms|0 / 0|
|169320|U1E20: SetMiniCameraDuration, src0→target1 only|2000ms (row0)|1 / 0|
|169390..396|U1E9: conditional behavior, Stun animation, ForbidAbility|750/1000/1500/2000/2500/3000/3500ms|1 / 0|

All ten original rows are overlayType0/rule3/max1, no overlay-max growth and stop-on-replace enabled. Forty new whole original admission fixtures use the actual row bytes, exact target combine key and empty originator filter. Same-ID replacement crosses casters; different16939x IDs remain independent and may overlap. Incoming admission is distinct from old cleanup, and damage already requested is not reversed.

## Startup, clocks and shared phase

`request({combineId,sourceId,targetId,actualExecutionSlotC8,currentFrameDeltaMs,actualLevelD73},frame)` returns `{actionId,events}`. It selects the actual ordinary BuffContext gate `row.immediateExecute || levelD73`. A selected synchronous update receives the whole current FrameSynchr58 delta, including0. A nonselected initial update is absent, not a fabricated0ms ordinary pass. Registration occurs before startup update, as pinned by the shared Action proof. SlotC8 is explicit inherited execution context; it is not inferred from a combine name.

The browser profile selects ordinary successful fresh allocation, unchanged row, unit Action rate, unchanged nominal duration and no startup override/reentrancy. It is not an assertion about live recipient tenacity/duration modifiers. Unknown modified durations are outside this manager. Normal updating uses `advanceActions(deltaMs,frame,selectedActionIds?)`; `actionIds()` returns owned IDs. Default own passes perform stop drains before and after their fixed normal snapshot. A parent shared scheduler using selected IDs must call `flushStops(frame)` once before and after its whole shared pass, rather than after every selected action. Each selected action is dynamically revalidated and stopped actions do not advance.

Local0 does not enter fresh Tick0/Duration0. First positive clamped Action time enters. Exact nominal endpoint retains the active Duration until actual Action cleanup; strict crossing clamps its final sample then emits own leave. A whole-window initial pass can therefore emit enter and leave requests in one call. Clock delta is supplied; no wall-time cadence or action-speed inference is made.

## Control requests

The U1E9 FilterTargetType uses actual literal advanced-monster/Organ flags109/10e and operator0. Four whole original aggregate fixtures admit Hero and ordinary minion, reject advanced monster and Organ. Native categories require prepared ActorType/controller/static rows; special categories/overrides are unsupported.

Under the admitted filter, authored order is behavior Tick0, Stun animation Duration, then ForbidAbility Duration. The behavior authors delayStopCurSkill=true with omitted/default delayed mask0 and stopMove=true, clearMove=false, stopCurSkill=false. It therefore produces a request for the actual current controller, not blanket cancellation of a beam or all skill roots. Shared delayed-controller AD/AC/reason13 and concrete queued Action cleanup still require their own actual admissions.

Animation requests name Stun/layer5/applyActionSpeedfalse/playNextAnimtrue. Controls request forbidMove/forbidSkill/forbidMoveRotate with the selected scaled nominal duration. Recipient immunity, stacked controller counters, slot masks, interruption, animation receivers and actual callbacks remain external. ForbidMove's index1 contribution must not be confused with final global movement availability.

## Damage and other169300 effects

The damage Tick uses a fresh source provider at its actual positive entry. Prepared inherited slotC8=3, raw source slot3 rank/flag36, ordinary raw storage and current extra physical AD feed the sealed arithmetic: `800 + 400*(resolvedLevel-1) + trunc(extraAD*12000/10000)`. This emits a physical baseline request before Hurt/armor/shield/HP. Missing/unsupported source slot preparation emits an explicit unsupported event.

U1E1 also authors a separate SkillFuncDuration75 and has a matching function75 record. The manager emits separate enter/leave requests with `receiverImplementation:'unresolved'`. It does not interpret those branches as damage or assign unproved receiver semantics. Likewise169320 emits only camera enter/leave requests. No HP/stun function exists in that row/program. A core gameplay adapter may retain these as unsupported/camera diagnostics.

## Slow snapshot and secondary11002

169310 waits for its own normal pass unless actualD73 selects immediate execution. It uses a fresh source rank and target resistance44 on entry. The selected prepared role/setup, same-effect snapshot ownership, ordinary property15 mode94 and controller suppression are explicit frame inputs. The browser does not fabricate a live native snapshot object or universal slow permission.

Original SkillFuncDuration enter calls state0, update is RET, and matching leave calls state2. New fixtures execute these actual methods with setup admitted and dispatch recorded. Under nonsuppressed single-overlay ordinary percentage admission, the sealed source arithmetic yields `3000 + 1500*(resolvedLevel-1)`, reduced by resistance44 with the original signed32 multiply/divide behavior. The manager requests its negative percent64 delta and saves the actual applied amount114 for this instance. Leave restores that saved amount, even if current rank or resistance changed. Suppressed entry records no property contribution and never invents an undo.

The original function7 tail positively requests **separate combine11002** at phase0 and one-layer same-ID bulk removal at phase2. These requests occur even when the property mutation was suppressed, provided actual auxiliary controller/execution handles pass. Four new original tail fixtures retain this distinction. The manager therefore emits secondary requests independently from percent changes. Current auxiliary handle admission is queried separately on add and removal; an unresolved path emits unsupported. It does not invent a slow stacking group or caster-specific11002 removal. Actual11002 row, acceptance, replacement and receiver effects remain a separate adapter task.

`frame.resolveActor` supplies stable generation identity, alive/category, current source rank/extraAD and resistance44. Its `slow` object supplies `sameEffectSnapshotAndRoleDispatchAdmitted`, `controllerSuppressed`, `ordinaryPercentMode94` and `auxiliaryControllerAndExecutionHandlesAdmitted`. Unknown snapshot/role/property paths emit unsupported and no speculative slow mutation.

`removeTarget`, `removeSource` and `reset` require the current frame provider and emit each installed effect's own leaves once. They are explicit browser generation cleanup. Source death alone does not cancel a released effect; missing identities or dead recipients cancel by browser policy. Parent adapters must apply old-generation cleanup before ID reuse and cannot reverse prior damage requests.

Reproduce source fixtures with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hou_yi_16930_receivers.py`. Fourteen focused tests cover exact-ID admission, all startup combinations, fresh damage inputs, actual camera-only program, ordinary category fixtures, all seven duration endpoints, skipped windows, saved slow undo, suppressed11002 dispatch, deferred crosscaster replacement, distinct duration IDs, generation cleanup and hash dependencies. No target calls, hooks, writes or UI were used; existing immutable artifacts remain unchanged.
