# Angela S1 ordinary repeat state and completion

The narrow source subset is now usable as a pure state model: fresh ordinary142100 contexts, history disabled, no reflection, unchanged3000ms effect action, normal action speed, no completion veto/parent override, and no death/respawn or forced lifecycle change. The helper does not compute damage, determine collision success, or choose the order in which native actions run.

`src/native-angela-repeat.ts` models this subset. Every operation takes explicit condition flags and rejects unsupported paths. It retains independent contexts grouped by target/combineID; there is no per-cast or per-caster reset. The module records the completion and lifecycle proof hashes. `tests/native-angela-repeat.test.mjs` verifies those hashes, admission/flag consumption, separate target state, overlapping lifetimes, exact/crossed end ordering and unsupported-path guards. TypeScript checking and all five focused tests pass.

## Source callback and target-list removal

During ordinary context admission, `36ac344..390` binds the pair at49ef070, `(36ae2a4,0)`, and the BuffContext pointer into Action+60. The concrete functor constructor `3adac30` retains the object at+20 and method pair at+50. Its virtual10 calls `3adadcc`, which supplies the retained object and dispatches the method pointer. The stub follows actual slot4b37f68 to `36ade60`; the adjacent function `36ae2b0` is a different callback and is not substituted.

Action stop `2d26068` processes its tracks and dispatches Action+60 at `2d2640c`, using `4bdc848→40e8138`. The retained callback retrieves the target actor's BuffComponent and calls `4aec140→2fd7e38` at `36ae134`. That remover erases the context handle from the count-list at+48 first (`2fd7e64..74`), before cleanup/notifiers and final release. Subsequent same-combine counts no longer include it.

This original normal callback/remover route does not itself invoke the known BuffContext virtual+d8 history writer used by the separate immediate path. Observer callbacks and runtime overrides remain separate. With history disabled, the history writer cannot add entries anyway: its record-store implementation returns when enable byte48 is false. Completing the normal context does not justify starting an invented three-second history timer.

## The end is strictly crossed

An exact3000ms update keeps the ordinary context live. `2d2685c` compares action length with requested current time; `b.ge` goes to the ordinary update at `2d26940`. Equality therefore does not invoke normal end-stop solely because the length was reached.

On the first update whose requested time is greater than3000, `2d26864..78` clamps current to the action length and dispatches the final track update at3000. Only afterward does the default completion path call stop (`2d26938`), which dispatches the callback above and removes the context. Thus the context remains counted during final eligible event processing. The helper encodes `requested >3000`, not `>=3000`.

The native code also has an optional finish callback veto, a valid handle at Action+128 that can defer completion, and reentrant stop flags. These are excluded by the helper's explicit completion-override condition. This report does not claim that every native context has those conditions absent. A game adapter must not silently carry this subset through unsupported modes.

Do not bulk-expire all contexts before processing a frame's impacts and assume that ordering matches native execution. The helper advances one context at a time, in the caller's supplied action order. Its eligible-event callback runs before final removal. It does not automatically issue damage on each tick or re-run an AGE instant event already dispatched.

## Why3000 remains the ordinary authored length

The retained S1E1 action declares3000ms. Source142100 has zero duration, duration-growth, change-property and additional-duration fields. The ordinary creation wrapper supplies zero forced-duration arguments. Native duration setup `36ad01c` can pass its calculated0 to `4ad0460→2d27844`; that setter returns without changing the action when its argument is0 (`2d27864`). Therefore zero configured duration does not replace the authored action length with zero. The unchanged source path retains3000 local action milliseconds. External duration hooks, actor property changes and action speed overrides are expressly excluded.

The lifetime belongs to each effect context's action clock. It is not3000ms from the parent cast, the last projectile, or the first collision for every target. When an older context finishes but a newer one remains, the next admission is still a repeat. After all ordinary contexts finish, a new admission is fresh when history remains disabled. State from another cast or caster participates in the same target/combine count.

## History initialization and enable policy

BuffComponent initialization `2fd6960` installs unit kind0 through `2fad5a0→2b3fb40`. The original factory-map constructor `2b3f9f0` enumerates derived logic-unit classes, requests their `LogicUnitAttribute` and uses its integer at+c as the map key. The registered BuffLogicUnit descriptor has one such attribute whose value is0. This joins the unit type to kind0 by actual source metadata and installer code.

Factory lookup calls class-info virtual30 with NULL owner. Its body `3c53858` forwards that owner to descriptor+160; the BuffLogicUnit factory resolves through `3a57dd8→3a57d20` into the generic pool initializer. The NULL-owner path calls virtual28. For this concrete unit, that slot follows `2d7570c→2d75b00`, which clears both the history entries and enable byte48. Constructor allocator zeroing is not assumed.

The positive enable/disable calls recovered from the shipped code belong to SpecialBulletDuration. Its `bAbsorbBullet` property50 at+130 or `bReflectBullet` property52 at+131 gates clear-and-enable on enter and clear-and-disable on leave. All retained selected S1 root, five child programs and S1E1 effect lack SpecialBulletDuration. This supports the fresh history-disabled subset; it does not prove that unrelated external effects can never enable history on an actor.

The lazy factory-map global is NULL at the legal gate. The original construction route and registered attribute are proved; an active gameplay unit was not observed.

## Clock boundary and remaining qualifications

The retained ActorRoot update (`38770c4`) saves incoming integer delta inw19. At `3877260`, its+200 BuffComponent receives that value unchanged through virtual90. BuffComponent forwards the same delta to BuffLogicUnit's virtual90, whose expiration method subtracts it from positive history timers. This closes ActorRoot→BuffComponent→history-unit forwarding. FrameSynchr+58 millisecond simulation units are independently established in `native-fixed-clock.md`; this report does not independently close the upstream frame/battlelogic→ActorRoot callback.

The helper accepts an explicitly supplied integer **local action delta**. It does not convert wall time or infer native scheduling. Death/respawn, dispels, reflective/absorbing bullets, history already enabled, actor replacement, action speed/length changes, reentrant callbacks and final damage hooks need separate adapters. The1/0.3 basis remains one integer pipeline stage; passive marks, mitigation, output adjustments and shields remain outside this state helper.

Reproduce the evidence without device access:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_repeat_completion.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-angela-repeat.test.mjs
```

The report verifies30 retained ranges and6 conditional fixtures, and preserves source/table/capture hashes in `public/reference/native-combat/angela-s1-repeat-completion.json`. Original code/metadata are12.1.1.6; runtime resources may contain the startup12.1.1.7 diff. No Game code changed and no battle, UI gate or native function was invoked.
