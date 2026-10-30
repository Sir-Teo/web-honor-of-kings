# Receiver ordinary expiry phase correction

`BrowserHouYi16930Receivers` now defers ordinary expiry through its existing stop queue. On requested local time greater than nominal duration, the receiver has delivered the final clamped positive action sample and sets `stopRequested`. It retains control, slow, function75 and camera contributions until `flushStops` runs at the shared manager drain. Selected-ID `advanceActions` calls never drain stops implicitly; the runtime owns prefix/postfix drains around its complete snapshot.

This follows original Action absolute evaluation2d267d0→2d26938 and Action.Stop(false,false)2d26068→3504510, authenticated in `/reference/native-combat/hou-yi-16930-cleanup.json` SHA `7ac9028806c80b00ccd88779c4377a34fff94abc4fce9f4847e26e00bc0959da`. That sealed proof includes original equality/overshoot fixtures and the original CActionManager3502c18 fixture recording action-update→forcedStop(true,false) at the post-snapshot drain. Receiver nominal/scaled durations and immediate-stop=false rows remain authenticated by `/reference/native-combat/hou-yi-16930-receivers.json` SHA `efc5cd10345189d05493887a52d78ec2715482b43b57fc6b84b4390393035659`.

The correction also applies when an immediate startup update overshoots the receiver's whole duration: authored entry requests may be emitted by the clamped pass, while undo waits for the manager drain. It does not synthesize immediate cancellation or a successful native controller write. Generation/death cleanup remains the module's separately declared browser lifecycle policy.

Readmission now exposes pending ordinary stop as Action ended231=true. Its buff context stays active until the actual leave; an incoming same-ID context therefore does not reinterpret the ending Action as a still-running replacement candidate.

Regression tests cover an expired control contribution remaining visible to a later selected slow entry in the same snapshot, preserving the slow's controller-suppression snapshot; saved slow remaining applied until postfix and undoing exactly once; queued startup overshoot; and same-ID readmission preserving the ending context through drain. The phase-sensitive test uses an explicit prepared provider that observes control membership; it does not establish that native stun universally suppresses slow. Existing whole-pass convenience updates still return leave events from their own postfix flush.

No original proof files, Game integration or runtime scheduler code were changed by this correction.
