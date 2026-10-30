# Native movement speed and displacement

The native movement step converts its effective integer speed `S` and integer elapsed argument `dt` into a maximum travel distance `D = trunc32(S × dt / 1000)`, in native position counts. It then moves toward the target by that distance in the native Euclidean metric, capping at the target. This is source code for physical movement, independent of the animation-speed helper.

Two joins remain incomplete: the exact hero-table `iBaseSpeed` initialization of this speed field, and the movement delta argument's caller route from the native millisecond clock. Accordingly, `3850 → 3.85 world units/second` is a conditional consequence, not yet a complete raw-table-to-displacement proof. The retained hero rows are Arthur3850, Angela3600 and Hou Yi3700.

## Identity and effective speed

The native registry independently resolves `PlayerMovement`, `UniformMovementState` and `NormalMoveCmdController`. Their constructor callbacks were followed through actual live trampoline slots and pooled factory member functions. `UniformMovementState` constructor `0x26a22ac` writes vtable `0x4620900`. Its virtual `+0xc0` enters stub `0x26a2384`, whose actual slot `0x4a7d458` points backward to `0x26a235c`.

That function obtains the owner at state `+0x18`, calls slot `0x4b4a738` (actual `PlayerMovement` getter `0x3802594`), rotates its integer result right19 and stores it at owner `+0xc4`. This is reversible storage encoding. Getter `0x40d46cc` rotates the stored value right13, recovering the original32-bit integer exactly.

The effective speed getter follows an attached native `SGCore::MoveLogicUnit` when its handle is valid, through slot `0x4ad8970 → 0x2df799c`. That function can couple/replace speed with another actor and apply ratios. Otherwise the getter decodes the owner's base-speed field `+0xc0`. Base getter `0x3802584` and setter `0x38025f4` only decode/encode the integer; neither introduces a numerical scale. The initializer that supplies this base integer from the selected hero row is not yet joined.

## Distance calculation and normalization

`PlayerMovement` vtable `+0x90` enters stub `0x3802548`; actual slot `0x4b4a6f8` points backward to `0x38023c0`. This body preserves its integer input delta in `w20` (`0x38023d4`) and forwards it unchanged to current movement state virtual `+0x98` (`0x38024b4–0x38024c0`). For the captured uniform-state vtable, that virtual enters `0x26a1fd8`, whose actual slot `0x4a7d410` points to `0x26a1f78`. Its normal moving branch calls state virtual `+0xc8`, actual `0x26a1fe4` via slot `0x4a7d420`. This calls virtual `+0xc0` to refresh effective speed, then `+0xd8` to advance, preserving the same integer delta (`0x26a1ff8–0x26a2030`). The exact upstream caller assigning that input's millisecond rate is still unbound.

Uniform state virtual `+0xd8` enters `0x26a1e30`; actual slot `0x4a7d3c8` points backward to advancement body `0x26a1534`. The body preserves supplied integer argument `w1` as `w19`, reads cached effective speed from owner `+0xc4`, and at `0x26a1968` multiplies speed by that time argument using a32-bit product. Instructions `0x26a196c–0x26a198c` implement signed integer division by1000 with multiplier `0x10624dd3`, arithmetic shift38 and sign correction. The result becomes `w2`, the maximum travel passed through slot `0x4bf1490` to vector step `0x43514c8`.

The vector step computes `delta = target - current` and its squared Euclidean length. If the target is within the requested travel, it returns the target; otherwise it calls `0x4334f84` to rescale `delta` and adds the result to the current point. That rescaler shifts the integer components left7, sums their squares, obtains integer square root through slot `0x4bf13a0 → 0x434f9f0`, and divides the scaled components by this length with signed rounding. The square-root function builds the largest integer root whose square does not exceed its argument, bit by bit. The path step is therefore normalized in native coordinates; diagonal input does not gain a factor of sqrt2 merely from having two nonzero axes.

The source proceeds into navigation/collision handling after this proposed step. The final actor position can move less than the requested distance. This report does not replace collision, slope, movement-mode or special-move semantics with unconstrained point movement.

## Consequences for the browser coordinate bridge

The established native `VInt3 → Vector3` conversion at IL2CPP `0x7c4b188` multiplies each native count by approximately0.001. If the input elapsed argument is milliseconds, then an effective speed3850 means a requested3850 native counts over1000 ms, or3.85 world units. At a33 ms step, integer truncation produces127 native counts, or0.127 world units. Exact native component rounding can add small directional quantization.

A browser should normalize direction after converting its target difference into native/world coordinates. If its simulation-to-native mapping has different horizontal and vertical scales, normalizing the simulation-coordinate difference first produces direction-dependent physical speed. The practical structure is:

```text
nativeCurrent = bridge(simCurrent)
nativeTarget = bridge(simTarget)
travelCounts = trunc(effectiveSpeedInteger * elapsedMs / 1000)
nativeNext = moveToward(nativeCurrent, nativeTarget, travelCounts)
simNext = inverseBridge(nativeNext)
```

When a bridge operates in world units, use `travelCounts × 0.001`. Reflection of an axis changes orientation, while nonuniform scaling changes the distance metric. This structure is recommended from the proved vector-step math; selecting the raw hero-row speed as the effective integer remains conditional on its missing initialization join.

## Reproduction and limits

`docs/native-movement-units.json` preserves selected instructions, source range identities, passive capture hashes and pointer-slot receipts. Rebuild without device access:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_movement_evidence.py --captures /Users/teodev/Developer/hok-reference/android-runtime --output docs/native-movement-units.json
```

The tool independently checks the signed divide-by1000 interpretation on10,011 deterministic inputs, including negative and32-bit boundary values. This validates the arithmetic interpretation; it does not execute native movement or observe a battle. The exact movement caller's elapsed-time route and raw hero initialization remain open. The native `1000/fps` clock and separate soldier duration-unit evidence are retained in `docs/native-wave-scheduler.md`; an active battle root was unavailable at the legal gate.

Code and metadata match retained APK12.1.1.6. Runtime assets may include the automatically merged12.1.1.7 diff. All runtime reads were passive, with existing authorized process-memory access. No target invocation, UI interaction, gameplay edits or frozen skill-export rewrites were performed.
