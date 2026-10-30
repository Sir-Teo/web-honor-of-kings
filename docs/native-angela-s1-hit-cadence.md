# Angela S1 native hit-query cadence

All ten selected S1 HitTriggerDuration tracks omit triggerInterval, whose native default is **66 action milliseconds**. They do not unconditionally check on every eligible update. The first eligible component update invokes the worker immediately; later updates accumulate actual event-relative time differences, invoke the worker once when the accumulator reaches66 and subtract66 once.

The first eligible update skips accumulator arithmetic. If an event starts200 but first becomes eligible at250, it invokes the worker at250 and starts its interval accumulator at0. An update at300 adds50 and does not invoke it;316 adds16 and invokes it. A large200ms gap requests only one worker call and retains134ms backlog. Subsequent short updates can therefore invoke workers while draining that backlog. This is an accumulator with at most one call per eligible update, not a fixed periodic wall timer.

The initialized constructor quad at102c910 is(66,0,30,0), stored into template140..14f. It establishes triggerInterval66, attack-speed factor0, per-target TriggerActorInterval30 and realtimeUpdateParam0. The actual interval-adjust consumer returns the incoming interval unchanged when factor0. Omitted random-interval and trigger-on-leave booleans are explicitly zeroed by constructor stores.

Component construction and reuse reset the first flag totrue and previous/accumulator fields to0. The ordinary full-template binder copies source/default interval into component324. Eligible update clears the current accepted-hit result before entering its cadence gate. First worker invocation clears the first flag and bypasses elapsed accumulation. Later calls use previous eligible time; an ineligible update can return before storing time, so skipped time can enter the next eligible delta.

Each component maintains its own clock and target state. The exact source windows are:

| Child/track | Role | Window |
| --- | --- | --- |
| S1B1 track11 | Nonhero | 196–896 |
| S1B1 track12 | Hero-oriented | 200–900 |
| S1B3 track13 | Nonhero | 200–900 |
| S1B3 track14 | Hero-oriented | 196–896 |
| Other selected hit tracks | Both roles | 200–900 |

The shared native DurationEvent runner admits exact end time, but crossing the end removes the event before ordinary update. An exact-end worker call still needs normal first/interval/actor gates; no final query is forced. All selected tracks omit trigger-on-leave and its constructor default isfalse. The child Action clamp at1000 cannot convert an896/900 overshoot into the exact hit-window endpoint.

The separate30ms per-target interval is a candidate rejection rule: if a previously recorded target's current-relative minus last accepted-dispatch time is≤30, the filter rejects it. It does not schedule the global worker. Selected CollideMaxCount1 separately prevents another accepted dispatch to the same target in that component. Accepted-dispatch accounting does not establish positive HP damage.

Cadence wraps a synchronous worker invocation; downstream category, collision, target-interval and count gates determine accepted effects. One worker call can process multiple candidates. Native source track traversal is separately proved, but complete candidate enumeration, sorting and ordering among multiple actors remain unproved here. Geometry is owned by the separate collision proof.

[angela-s1-hit-cadence.json](../public/reference/native-combat/angela-s1-hit-cadence.json) retains all ten source records, initialized defaults, actual slots, constructor/reset/update consumers and schedule fixtures. Regenerate with `tools/extraction/build_native_angela_hit_cadence.py`; validate with `node --test tests/native-angela-hit-cadence.test.mjs`. No cast was observed or triggered; no app/native calls, writes, hooks or UI input occurred.
