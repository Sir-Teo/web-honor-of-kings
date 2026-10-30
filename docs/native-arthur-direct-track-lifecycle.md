# Arthur A4 direct conditional Tick lifecycle

`arthur-direct-track-lifecycle.json` retains original native code and four persistent Unicorn sequences (14 forward passes). The original Action traversal, condition selector, track start, track clock handoff, complete single-event Tick runner and track stop execute unchanged. Prepared handles/result-table reads and event-enter side effects are host stubs. This establishes scheduling and dispatch requests, not movement success or buff admission.

Selected tracks 32 and 33 require published results 29, 30 and 31; track 34 requires published result 31. Their upstream predicate tracks 29/30/31 each require Move12 result. The direct tracks do not independently conjunct current Move12: the caller must provide actual published result-table values, including retention/publication policy. The selected serialized graph and its hash are included in the proof.

Forward traversal `2d26fcc..fdc` attempts conditional start only when inactive and start-count zero. Start `2d20014` clears current/previous local clocks, sets active and increments start-count. The same pass `2d270c4..d8` adds actual effective Action delta108 to that local clock. A late first true at root726 with delta66 therefore dispatches at local66, not local726 or zero. Current root148 remains caller supplied and is not reset by this path; declared Action length120 is fixed1200 in these fixtures.

The original Tick runner consumes the source start0 event on the first positive local sample. It marks the selected Tick track finished; later false→true cannot re-enter it. Source-order dispatch is track32 →166190, track33 →166120, track34 →166101 then166100. Consumption belongs to each track: if result30 is initially false, track34 may fire before32/33 become eligible later.

A first true with effective delta0 starts the track but leaves Tick0 pending. While active, the forward traversal does not re-evaluate its predicate. A later positive delta therefore dispatches even if the supplied predicate is now false. This is why pending activation and consumed entry are distinct states.

`createNativeArthurDirectTrackState` creates one fresh root's state. `advanceNativeArthurDirectTracksPrepared` takes monotonic clamped root0..1200, effective Action delta, and published predicates29/30/31. It returns copied state and ordered requests with the actual conditional local clock. Use a fresh state for a new root. The caller owns Action rate/clamping, current result publication, manager ordering, child full-frame delta, allocation/admission, reset/cancellation and externally forced StopTrack. The helper rejects unsupported guard assumptions rather than choosing those policies.

Focused verification: `node --test tests/native-arthur-direct-track-lifecycle.test.mjs` checks all14 original passes, immutable input state, clock/guard boundaries, serialized conditions and proof/code/dependency hashes.
