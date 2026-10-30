# Hou Yi16930 cleanup and isolated browser composition

This new addendum leaves the sealed flight and impact proofs unchanged. `/reference/native-combat/hou-yi-16930-cleanup.json` records original source, offline ARM fixtures, fresh CQ registry evidence and CS installed-default guards. Its digest is exported by `native-hou-yi-16930-cleanup-profile.ts`.

## Omitted StopTrack17

CQ resolves hash6acba3ab through the current sorted class registry4c00cd8, validates `AGETemplate::StopTrack` and reads descriptor maker150=28ec598. The source route is28ec598→installed4a9fd70→28ec58c→1f6beec, with initializer49fe9a0→28ec5d0. CS independently authenticates both installed slots and constructor bytes. This is a constructor join, not adjacency or a guessed class name. The maker158 route is destruction; template vtable+8 is not the constructor.

Whole original derived constructor28ec5d0 runs offline with base initializer stubs. It writes trackId48=−1, alsoStopNotStartedTrack4c=false, overridebits4d=0. The original GetTrack/Tick fixture uses the exact CS empty-handle representation at4d6c688: first16B pointer/generation zero, final qword7000000000000000. Negative index fails the ordinary unsigned count check and returns that empty handle; Tick sees null and does nothing. Track17 is neither target0/2 nor an entire-action stop.

The exact ordered stops after prefix8/9/11 are12→1,13→3,14→4,15→5,16→6,17→−1(no-op),19→18. Track18 is serialized MiniMapTrackDuration(target2,0..12000). Track19 does not remove a second projectile or child action. Native callback presentation side effects are not reconstructed by naming the event.

The original child contains **24 tracks**, root20. The historical impact fixture intentionally prepared only the prefix through19 using20 slots. It demonstrates that prefix, not all24 runtime tracks. The complete authored programs remain in the immutable flight proof. Tracks20..23 and other presentation/filter callbacks are separately admitted in the browser provider; their gameplay side effects are not dismissed merely from class names.

## Object and action removal phases

Ordinary SpawnObject templates omit Eye167, Block161 and Record171; the retained constructor zeros those fields. Original leave selects4ad8da8→2e00c40. This corrects the earlier Angela ledger's named2e00ff4 route, which is actually Block=true at4ad8db8. Under the default route, valid event actor88/gen90 reaches4bb7bf0→3dd6ee4→3dd5274, appending `{actorId:Actor34,counter:0}` to ActorManager2f00. Event reference release follows. The current-generation fixture appends once and clears its handle; invalid generation does neither. The event's logical reference release is separate from actor destruction.

ActorManager3dd3da0 first runs actor updates and then examines its removal queue, gated by level3b8 byte38a||38b. It subtracts the supplied delta from each signed counter. Remaining<=0 calls3dd83ac by actor ID, then removes the queue entry. A counter0 request is eligible even for supplied delta0, if the actual gate is enabled. The new fixtures execute that original drain with list storage and actor teardown recorded as external operations.

Source3dd83ac removes the actor from manager containers and calls387639c. That release path invokes component virtual70 and later owner-release/destruction operations. Actual selected component implementations and final render/Unity disappearance remain caller providers. This source does not authorize deleting the displayed missile synchronously inside SpawnObject leave.

Actor2's object interval is0..12000 inclusive. Actor3's interval is0..2500 on the fresh conditional clock, initially the actual effective action delta. First local>2500 leaves actor3; actual Action.Stop can leave it earlier. Query11 ends at500 independently, and its omitted bTriggerWhenLeave=false means no forced leave query. Query/actor lifetimes are not replaced by one generic impact timer.

Action absolute evaluator2d267d0 preserves equality12500 as a normal forward update. A requested value>12500 clamps final forward to12500, stores the remaining effective delta, then calls Action.Stop(false,false), on the admitted independent-context/guard subset. A valid dependent context can suppress this normal stop, demonstrated by a separate original fixture and excluded from the helper.

That normal stop **queues** an Action stop in manager170. It does not immediately run every leave callback. Original CActionManager3502c18 drains stops with forcedStop(true,false) before its snapshot, takes and executes the snapshot, then drains newly queued stops again afterward. The new original manager fixture records update→forcedStop1/0→queue empty. The browser composition exposes that manager boundary explicitly. Remaining object leaves enqueue actor removal, and only the later admitted Actor-phase drain acknowledges removal. Actions queued for stop are skipped by later normal updates through source231.

## Browser API and integration contract

`src/browser-hou-yi-16930.ts` exports `BrowserHouYi16930`. It imports the sealed flight helper and new cleanup helper. It does not import Game or execute native code.

1. Construct with the exact full-layout0/MoveType2 motion admissions.
2. `advanceRootTo(actualClampedRootMs)` emits one release request on strict crossing300. It does not credit child time or instantiate actors.
3. `initializeChild(actualLevelD72, actualFrame58)` reports the original omitted-false startup gate. D72=false requires normal next-manager-pass admission. D72=true requires the separate `initialization` phase before normal updates; requested Frame58 is not parent overshoot or automatically the effective child delta.
4. `advanceChildTo(actualRequestedIndependentChildMs, provider, phase)` consumes actual source-derived child clock. The helper clamps at12500 and retains final-forward-before-stop-request behavior. Each accepted delta is<=250; skipping whole flight/query/object windows is unsupported in this composition. Source action-rate production is external; no fixed wall-clock timer is introduced.
5. After the complete owned AGE snapshot, call `drainActionStops(true)`. It forces queued normal stops, leaves remaining active objects, and ends the child. This phase must not be silently folded into each child's forward call.
6. At the admitted Actor update/removal-drain phase, call `drainActorRemovals(actualDeltaMs, actualLevelGate, receiver)`. Only a positive prepared receiver acknowledgment marks the browser actor removed. Gatefalse preserves queued requests. Actual native actor/container/component identity and timing remain caller obligations.

Provider preparation callbacks resolve actual physical birth, source current physical heading at movement Enter, accepted motion pose, collider installation, query eligibility and actual published query result/ordered stable accepted identities. Birth2 uses space0 translation(0,0,500); birth3 uses actual postmotion space2 translation(0,1200,0). The manager does not fabricate a cast heading, world projection, installed shape, candidate enumeration, nearest target or target-controller result. The motion receiver must accept the computed physical position unchanged. Its physical forward is supplied explicitly.

The query contract uses actual entered component normal cadence, independent per-bin clocks and stable per-component cap1 histories. The provider owns current installed geometry, filter/budget/order/history policies and published track result. A null callback is unsupported, not empty/nohit. A resolved false eligibility is an ordinary skip. Published track4 is independent of accepted list length; a true result with no accepted IDs can still activate the conditional prefix. Source lifecycle/retained-condition and non-core callbacks must be explicitly admitted.

For accepted flight targets the output requests the selected time-bin control combine followed by169320. Then prefix8/9/11 creates actor3, installs requested Sphere2 and emits per-target169300→169310 before exact stops. These are combine requests, not successful controller activation, immediate child effective time, slow installation, Hurt or HP mutation. The separate impact helper qualifies arithmetic and control scaling. Controllers, child startup, damage mitigation, slow arbitration/expiry/undo remain the dispatch consumer's obligations.

Results expose actors with separate `removalRequested`/`removed`, actual child time, remaining12500 duration, conditional burst local clock, actionStopRequested, childEnded, ordered requests and diagnostics. Unknown preparation returns `unsupported` with manager state and dispatch output unchanged. All preparation callbacks must be pure; commit external browser changes only after an `ok` result. Removal callbacks are also pure prepared receiver admissions at the required drain phase; commit actual browser removals from the returned `ok` diagnostics. They do not prepare or apply damage.

## Validation

The new native tests authenticate source/program dependencies, current registry/installed guards and fixture source; compare constructor/default no-op, Action end, default SpawnObject leave, actor queue drain and post-snapshot Action stop order. Browser tests cover root/startup phases, source-heading role, motion-before-query and impact order, independent burst clock, inclusive boundaries, late action-end cutoff, separate removal drains, unsupported providers, skipped windows and query history. Isolated TypeScript checking covers the new files. Earlier immutable artifacts are unchanged; no Game/main/renderer edits, native calls/hooks/writes or UI actions were performed by this work.
