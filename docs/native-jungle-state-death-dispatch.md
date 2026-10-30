# Numeric state transition to jungle death notification

The [new source proof](../public/reference/native-entities/jungle-state-death-dispatch.json) closes the numeric-state setter's path into the Monster event-14 emitter. It leaves the HP-zero producer separate.

`358aa04`, used by ObjAgent's source SetCurBehavior method, updates controller fields `4C/50` when the requested state changes and the source gates accept it. For actor type 1 it invokes virtual `168`. The original Monster constructor selects `35a0088`, which first calls shared transition handler `358c898`.

That handler computes its virtual slot. A new state of 1 selects index `5E`, then loads `[vptr,index,LSL 3]`: offset `2F0`. A new state of `1C` selects `300`; old state 1 changing to zero selects `2F8`. Searching only immediate loads at `2F0` would miss this dispatch.

The independently retained current Jaguar `2F0` selects `359fc24`. Its ordinary source path calls `3598154`, whose owner-handle event-14 payload and dispatch are already retained in the [death-stage proof](native-jungle-death-respawn-stages.md).

Nine original ARM64 fixtures verify accepted states 0, 2, 7 and 28 changing to 1, duplicate 1→1 suppression, current-state-24 rejection, and the distinct 1→0, 0→28 and 0→5 paths. They execute the original setter and selected Monster/base prefixes with a nonmutating external state-hook endpoint. Final virtual slots are recorders; execution stops before subsequent transition observers. These are source-control-flow fixtures, not simulated full native deaths.

The actual current heap-vtable `168` selection has not been read. More importantly, the hurt/HP setter's call into numeric state 1 remains unjoined: HP setter `2FD186C` emits event 95 and local property observers, which cannot be substituted for camp event 14. No full respawn helper or Game change is admitted here.
