# Corrected jungle startup dispatch

The [new dispatch proof](../public/reference/native-entities/jungle-startup-dispatch.json) corrects the earlier startup fixture and two earlier source claims. Fresh passive reads bind the actual constructor, image vtable, thunks, pointer cells and each selected body. Offline execution then runs the complete original startup and the selected D8 body in ten scenarios.

| Virtual offset | Thunk | Pointer cell | Selected body |
| --- | --- | --- | --- |
| C8 | `36b7904` | `4b38470` | `36b77d0`: StartUp |
| D8 | `36b8a74` | `4b38590` | `36b8498`: state notification |
| E0 | `36b6e8c` | `4b38440` | `36b6e60`: spawn wrapper |
| E8 | `36b80d4` | `4b38550` | `36b8078`: separate condition |

The constructor installs vtable`48bedd8`. A thunk's selected body must be resolved through its pointer cell. The body physically following the thunk is not reliable: D8 does not select adjacent`36b8a80`, and E8 does not select adjacent`36b80e0`. StartUp separately calls readiness`36b80e0` through cell`4b38560`. The map's timer loop separately calls`36b6e98` through cell`4b38450`.

On the admitted ordinary branch, StartUp resets/selects members, initializes its countdown, enables it, marks the group active, invokes D8 with flag0, and requests map registration. D8 packages a state notification. Its delay field is the current countdown plus authored DisplayDelayTime; this does not alter the actual countdown.

The former fixture supplied a base-class timer callback in D8. That substitution incorrectly produced a spawn inside zero-delay StartUp. The corrected execution leaves countdown0 enabled, finite counter0 and spawn count0. A later actual timer delivery is a distinct operation. Both zero and positive delays are covered, as are active/trigger rejection and inclusive difficulty bounds.

The earlier [runtime-edges proof](../public/reference/native-entities/jungle-runtime-edges.json) and [vtable audit](../public/reference/native-entities/jungle-startup-vtable-audit.json) remain unchanged as historical records. Their incorrect virtual-index, adjacent-body and synthetic zero-timer claims are superseded here. The separate direct map-clock and ActorMeta difficulty observations remain applicable.

The fixture records external reset, selection, presentation, container and notification boundaries under an explicit nonreentrant contract. It does not execute those observers or create actors. The map source contains a valid-handle/chance-gated C8 loop, but its full scene lifecycle and absolute match-clock origin remain unfinished. This correction does not enable normal camp spawning in Game.

Reproduce with the task's existing Python environment:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_startup_dispatch.py
node --test tests/native-jungle-runtime-edges.test.mjs
```
