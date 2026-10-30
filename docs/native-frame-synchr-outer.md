# Selected native outer clock and run transition

The new immutable proof is `public/reference/native-combat/frame-synchr-outer.json`, SHA256 `58bd8e28131a1b4ea1fa55e423c857ef1eac8b997a1e339ccb7120da2c5c98ea`. It adds an active observation and the selected outer producer to the earlier immutable `frame-synchr-schedule.json`. No earlier proof, Game file or rendering loop was edited.

Ten sequential passive reads observed the selected Arthur training frame while running. Completed count advances272182→272187 and logical time17964012→17964342. Every read contains input54=66, step58=66, lastDelta4c=66, speed70/78=1/1 and received60=2147483647. Pending4a changes during the sequence. This establishes actual progress with those observed fields; the value66 is not solely a constructor default. The native owner restored pause afterward: two further reads show runningfalse, count272424 and logical17979984 unchanged. Historical A4 action p75 retired during unpause and is not asserted current.

Each136-byte frame read has monotonic timestamps before and after its remote read, and is not an atomic snapshot. The span between unknown observation points in the first and last read lies within264.200666..327.565417ms. The total enclosing read bracket is327.565417ms; after-to-after is296.038750ms. Five count increments and330 logical milliseconds are consistent with66ms stepping. They do not locate exact native tick instants, establish every period or measure native outer-call/render frequency. A changed count is conservatively bracketed after the preceding read's **before** time and through the current read's after time, because the previous counter field could have been read before its remote operation completed.

Fresh paused selection capture BK binds the actual published outer selector DWORD at4dc1d08 to2, root315 to0, and three installed dispatch slots to retained source. Root, host, frame and context generation guards plus the used mapping guards pass. The selection read occurred after the active sequence; it is not claimed simultaneous with every active sample.

The original source chain is now positive:

| Stage | Source behavior |
| --- | --- |
| Main update3e93d8c, selectorstate0 |3e93e3c publishes w1=0,w2=1,w3=1 to39b463c |
| Worker loop3ff09dc, selectorstate2 |3ff0ac0 tests state2;3ff0a78 publishes w1=0,w2=1,w3=0 to39b463c |
| Export39b463c |Preserves incomingw2/w3, updates a separate context service, forwards their low bits as w1/w2 through4b83bc8 |
| Wrapper3a9a31c, root315=0 |Forwards low bits through4b83b18 to full root selector3a99b64 |
| Selector3a99b64 |Route flag1 chooses3543dd0 via4b27190; second flag controls raw catch-up selection |

Both named producers explicitly select the wall-paced route. The selected state2 path disables catch-up adjustment. The earlier proof's selector range began at3a99b6c, inside the prologue; this new range retains the complete entry3a99b64 through its return. State1/3 control transitions and the alternate root315 path remain outside the helper's admitted route. These source facts do not depend on speculative replay/practice names.

Later paused BL capture also observes root321=0/root322=0. The root322 zero branch jumps to3a99c08 and supplies schedulerw2=0, so the optional2f8 object need not be followed. Selection2/root3150 persists. BL's full maps text changed outside the used ranges; its used mappings and source/typed endpoint guards remain stable. The proof records mapsEqual=false and does not describe the full maps as unchanged. This closes the observed forceImmediate=false input without assuming the optional object's state.

With the observed received sentinel, either scheduler route permits at most one new frame per outer call. They are not interchangeable on arbitrary outer calls: the wall route waits for its clock threshold and can defer the actor microphase; the drain route ignores wall admission and completes both phases immediately. The positive selected producer permits a browser adapter to explicitly choose the source wall route using actual66/1:1/sentinel inputs. It does not require a claim that every future native mode has that configuration. Actual D74=0 still places ActionManager in the logic phase before BattleLogic, and ActorManager in the microphase, as the previous source proof establishes. Full BattleLogic component ordering and rendering interpolation remain separate gaps.

Original Run setter354374c compares running48 with the requested low bit. An unchanged value returns immediately: it neither flushes pending work nor rebases. On either state transition it calls pending flush3544bdc **before** changing running48, then tail-calls timestamp-origin rebase3544280 through4b27230. Thus a pending actor phase observes the old running state. The timestamp/rebase call observes the new state. Completed and logical counters are preserved.

At the observed1/1 rational, rebase writes `origin98 = nativeTimestamp - logical80`. On resume the new wall elapsed therefore equals existing logical time; the paused wall interval creates no backlog. A new66ms frame is admitted only after the next66ms elapsed. The original rebase handles other signed rational rates with two rounding stages, but the new helper deliberately admits unit rate only. A negative resulting signed64 origin is allowed and corroborated by an original fixture; fixture uint64 output is serialized as a decimal string to preserve all bits.

`src/native-frame-synchr-outer.ts` provides:

- `nativeFrameSynchrOuterRoutePrepared(outerState, root315, true)` for actual installed state0/state2 producers. It returns `wall-paced`, the catch-up argument and the remaining root-force flag obligation.
- `nativeFrameSynchrObservationPrepared(samples, true)` for guarded sequential observations. It returns count/logical consistency and conservative read-time brackets, with exactTickInstantsEstablished=false.
- `nativeFrameSynchrUnitRateRunPrepared(previous, requested, actualNativeTimestampMs, true)` for the original setter/rebase boundary. It returns ordered events, copied state and whether rebasing occurred. Its previous state carries running, pendingMicrophase, lastDeltaMs, logicalMs, originMs and unit speed rational.

The final true arguments are admissions of the stated source/current-provider contract. They are not runtime discoveries. Unknown selector state, alternate root implementation, invalid chronology and nonunit Run rebase are explicit unsupported inputs.

Six offline Unicorn fixtures execute original producer fragments through the export, wrapper and full root selector with prepared alias/context objects and scheduler recorders. Nine whole original Run/rebase/flush fixtures exercise unchanged calls, both transitions, pending work and signed origin. Time, microphase and scheduler bodies are explicit callbacks rather than a claim to execute the whole native world. Seven focused tests authenticate the proof, original ranges, old dependency, all runtime receipts and image-range admission, compare those original fixture results, and test observation/unsupported boundaries. TypeScript passes. Reproduce with `tools/extraction/build_native_frame_synchr_outer.py` and `node --test tests/native-frame-synchr-outer.test.mjs`.

Native UI and passive reads remained owned by native_arthur. The only UI changes were the already authorized ADB unpause/restore-pause controls, with retained UI receipts. This work used no live game-code call, hook or write. Birth/revive installation of passive16600/16610/16620 remains a separate source gap; the existing passive delivery proof is unchanged.
