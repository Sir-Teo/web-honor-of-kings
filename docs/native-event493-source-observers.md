# Event 493 payload and positive source observers

Event 493 cannot be discharged as universally nonmutating. Three positive source registration families construct typed delegates and subscribe to it; their callbacks can invoke actor/controller logic, trigger children, or enter state-changing operations. Which listeners are registered for the prepared Angela R state remains unobserved.

The execution wrapper `36864c4` constructs its payload with `2f94820`, dispatches event 493 through `39377b8`, releases temporary handle references and calls `3688b1c`. That component execution contains the known preferred-to-current promotion. The wrapper does not inspect the payload slot or byte `+5c` after notification to decide whether to execute.

The 96-byte payload includes:

| Offset | Source |
| --- | --- |
| `0` | `SkillUseContext+54` slot index |
| `8` | 24-byte actor handle from component `+10` |
| `20` | 24-byte target handle from context `+60` |
| `38` | Default handle from global `4d6c5d8` |
| `50` | Zero argument `w3` |
| `54` | False argument `w5` |
| `58` | Zero argument `w6` |
| `5c` | Initialized false flag |

Offsets in this document are hexadecimal. Four whole original wrapper/payload-builder fixtures record the event and component-execution boundaries. Even when the dispatcher endpoint changes the payload slot to 99 and sets byte `+5c`, the wrapper passes the original context with slot 3 to execution. This does not exclude observers mutating separate actor/slot/action state.

Positive static registrations are:

| Family | Registration caller → typed wrapper | Member pair → callback source |
| --- | --- | --- |
| A | `2f068ec → 3944e90` | `49f1ba0 → 2f075c8`, alias chain to `2f074e0` |
| B | `3d37e48 → 396d49c` | `49f5fe0 → 3d3836c → 3d38128` |
| C | `2da31a0 → 3975090` | `49f66f0 → 2da3318 → 2da32c8` |

Each typed wrapper reaches generic subscription through `4b5b640` with event ID 493. The supplied scope is an actor handle; these source paths do not establish live listener membership or receiver identity.

Family A invokes owned actor/controller logic through `2f074e0` and a retained list worker. Family B's `3d38128` filters slot, target validity, chance and count, then calls a virtual predicate. Its accepted paths may write receiver state and target handles, invoke virtual `+70`, and enter child/update worker `2f38274`. These bodies are retained as static evidence; their complete effects are not executed by this proof.

Family C gives a small bounded mutable boundary. `2da32c8` validates handles at receiver `+10/+18` and `+28/+30`, compares payload slot with receiver `+40`, and tail-calls receiver virtual `+68`. Its source family vtable `47497b8+68` resolves through `2da23a4 → 2da237c`. Receiver byte `+50` selects either state operation `2d6bbac` or increment worker `2d6bd24`. Sixteen original callback/virtual-adapter fixtures cover both handle gates, slot matching and both mode values, stopping at those explicit mutable operation entries.

The successor artifact `public/reference/native-combat/event493-source-observers.json` retains code bytes, source pointer joins, all 20 fixture outcomes and the hash of the frozen prior routing proof. Source joins use retained native relocation evidence, not a claim of fresh runtime pointer equality. No event 493 header, listener list or receiver instance was captured, and no event 489/507 counts are reused.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_event493_source_observers.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-event493-source-observers.test.mjs
```

This establishes useful positive observer/control boundaries, not the complete ordinary second-R route. Active registrations, possible reentrant actor/slot/action changes and other dynamic subscriptions remain open. No runtime reads, target calls, UI, hooks, launches, Game changes or frozen-proof edits were performed.
