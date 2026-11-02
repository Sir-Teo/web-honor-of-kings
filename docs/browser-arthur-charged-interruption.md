# Arthur charged attack interruption

The prepared Game current-basic producer now includes charged root 16603. Immediate ordinary hit/spin reactions stop it even while delay is active. Delayed Arthur knockup, Hou Yi ultimate and Angela Cinder reactions instead set pending AC while the charged root's authored delay AD is active. No stun timer substitutes for these bytes.

Both Forbid tracks author delaySkillAbort: track 4 spans 0..330 Action ms, and track 5 spans 330..500. Entry is positive and endpoints are inclusive. At a selected sample beyond 330, track 4 leave clears AD and consumes pending AC before track 5 entry stores AD again. A request first delivered during the second window waits for its leave beyond 500. Before positive entry or after the windows, delayed stop can request cancellation directly. Installed attack rate supplies the actual integer Action samples.

`arthur-charged-interruption.json` retains the exact kind60-zero 16603 row, both authored tracks and dependencies on existing factory, byte-lifecycle and ordinary teardown evidence. A new bounded original replay executes the complete Action dispatcher, ActionStop, queue storage and manager pass with two supplied track-update endpoints. The first queues a non-immediate stop. The dispatcher still visits the second, and the manager drains after active snapshot work. Track-update endpoint bodies are recorders; actual Forbid callbacks and controller validation are retained independent proofs. This is host emulation, not a native process capture.

Game consequently finishes the selected charged root pass before draining a stop queued by lock leave. Commands accepted by that pass remain valid. An external stop prevents later root updates, releases the charged self token and tears down active delay windows. It preserves already accepted hurt commands, independent self effects, cooldown and slot replacement. Missed self-removal ticks are not synthesized. Root identity and animation sequence prevent old completion from clearing a newer owner or Stun/Hit pose. Death ends old parents before any possible immediate revival.

Physical Arthur flight admission still checks the live charged movement lock. A pending delayed stop does not remove that lock early, and a consumed failed flight entry is not retried after eventual cancellation.

Scope remains prepared same-generation ordinary context/slot 0, source flags with no dynamic override, no other AD writers and nonmutating callbacks. Native current-slot publication, shared slot mutation during overlapping casts, reentrancy, positive-depth resume, full global cross-family ordering, generic ability cancellation and cached movement/input consumption remain open. Existing immediate and delayed reaction profiles remain distinct.

Reproduce focused checks with `npm run test:game -- arthur-charged-stop`. Regenerate source evidence with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_arthur_charged_interruption.py`; unchanged output is reused.

## Verification

All 3,202 tests and smoke/TypeScript pass. The affected gameplay batch passes 95 checks; replay checks plus the final ten charged-stop tests pass 23. The Pages production build passes with entry `index-zrLX7ZlQ.js` and runtime `match-runtime-q53sXwJf.js`, delivering 5,323 files / 769,272,578 bytes. All 237 meshes are reused. The new source association is 16,797 bytes and regenerates with zero writes. No physical-phone or CPU improvement is claimed.

Owned desktop Chrome reproduces an actual incoming Arthur ultimate: at frame 8 the charged root is at 198 Action ms with AD/AC true, Stun and physical flight unavailable. The pending stop drains when a later sampled pass crosses 330 (396 in this 66 ms scenario). A separate exact-time receiver stays pending at 330 and stops at 331, preserving the newer Stun sequence. Four accepted hurt commands survive an immediate spin stop and deal 483 to the original victim. These module checks use isolated prepared positions and disabled unrelated systems; they are not UI recordings. There are no page errors; the owned browser exits and its exact temporary profile is removed.

All 15 saved minion/jungle recipes remain exact. Absent new diagnostics retain the earlier fingerprint shape; actual pending and stop state participates in verification and has a focused regression. Ignored receipts use `artifacts/performance/arthur-charged-stop-*`.

Three 180-second seed-42 full worlds complete 2,728 paired frames each with 81/79/83 actors for Arthur/Angela/Hou Yi. These are completion checks, not native-equivalence or phone benchmarks.

The first integration run exposed an existing regeneration race: a beam-profile test truncated its live source file while a concurrent esbuild reader loaded it, producing an undefined profile. The affected gameplay test passed in isolation. Six related source-bound regeneration checks now copy the unchanged generator into a temporary tree, compare exact output and assert the live profile's modification time is untouched. Their 55 focused checks and the subsequent full suite pass. Generator bytes and historical source evidence remain unchanged; these checks no longer trigger live-source rewrites or Vite reloads.
