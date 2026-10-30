# Native display-world delta

The new immutable proof is `public/reference/native-combat/display-delta.json`, SHA256 `c1871d9bea31da3e72997050afc777e2518374e4af13644e7aba821bbc5c5132`. It closes the arithmetic at3e9426c and its source argument forwarding into the display-world step. It does not close actor render interpolation or change Game/main/renderer files.

Source3f39ad0 clears the output-vector state, calls4bbe210→3e9426c with previous-time DOUBLE storage at4dc2658, then forwards the returned uint32 asw1 through4b27438→3546958. The existing immutable display-position and Hou Yi Lerp-phase proofs establish that3546958 selects adapter virtual68's display World, steps it with this delta and only then invokes the display-packet callback. Its valid FrameSynchr running48=false guard can exit before that World work. The display-delta producer runs before that guard, so changing display previous-time while logic is paused is not evidence of a logic tick.

The timestamp service4bdef68→4110450 calls original4110358, whose gettimeofday seconds and microseconds produce a double second count.4110450 computes milliseconds minus its initialized double base, using fused arithmetic. Three whole original timestamp fixtures retain its fractional precision. The new helper accepts this actual double timestamp as a provider input; replacing the native service with a browser clock is a separate policy.

Fresh passive capture `recovered/arthur-solo/display-delta-inputs-1029-bm` binds these current paused fields:

| Source input | Observed value |
| --- | --- |
| FP32 scale4dc1c90 |0.0 |
| First-call fallback4d5e5c8 |33 |
| DOUBLE initial threshold10f3e78 |0.0001 |
| Override bool49b17e0→alias→byte |false |
| Frame58 / running48 / completed5c |66 /false /272424 |
| Previous DOUBLE4dc2658, sequential reads |167426708.2310009 →167426938.2310009 |

The installed delta/timestamp/wrapper slots match retained source. Static input/source/typed endpoint guards and used mappings pass. Full maps text changed outside the used ranges; mapsEqual=false is preserved. Previous-time and raw-elapsed DOUBLE fields are sequential mutable observations. Raw elapsed38.60898780822754 and102.4068603515625 came from separate remote reads; neither is paired atomically with an observed previous-time or current timestamp. No active display frequency or whole-call result is inferred from them.

The initial comparison constant came from the fresh loaded bytes. Retained encrypted static bytes did not provide a usable default; assuming zero would change the exact boundary.

The original arithmetic is:

1. Read the timestamp service. If previous≤0.0001, return the fallback uint and write previous=timestamp. Do not write the raw-elapsed global on this branch. Scale and override do not alter this fallback.
2. Otherwise subtract previous from timestamp, publish that raw DOUBLE elapsed at4dc1ca0, and truncate it to signed32 integer milliseconds.
3. Select that integer, or Frame58 when the actual override bool is true. Convert the selected signed integer to FP32, multiply by the FP32 scale and convert the result to unsigned integer delta.
4. Start the remainder with `elapsed − truncatedElapsed`. For0<scale<1, additionally compute `FP32(selected − FP32(FP32(delta)/scale))` and add it to the DOUBLE remainder.
5. Write previous=`timestamp − remainder` and return delta.

Every FP32 boundary matters. With prepared previous100, timestamp116.75 and FP32 scale0.30000001192092896, the ordinary output is4 and previous becomes113.3333330154419. A simple floor(elapsed×scale) or double-only remainder does not reproduce the original sequence. The override selects66 before multiplication but retains the raw wall fraction separately. At scale0, the ordinary output is0 while previous advances by whole elapsed milliseconds. At scale≥1, only the original raw wall fraction is retained; the slow-scale compensation branch does not run.

The scale is a published float input stored from the incoming s0 of3e93d8c. Its upstream managed producer and future transitions are not established here, so it is not assigned an unverified Time.timeScale or FPS label. The paused capture's scale0 is separate from the logic scheduler's observed rational1/1. In particular, this result does not authorize multiplying logic66 by the display scale.

`src/native-display-delta.ts` exports `nativeDisplayDeltaPrepared(input, true)`. Input supplies previousTimestampMs, timestampMs, scale, overrideWithFrameStep, frameStepMs, fallbackDeltaMs and the actual initialThreshold. Output supplies deltaMs, updated previousTimestampMs, rawElapsedWritten and rawElapsedMs. The admission requires the actual installed producer inputs. The helper admits finite nonnegative scale, nonnegative signed32 elapsed/selected delta and an unsaturated uint32 product. Clock rollback, NaN, infinity, signed overflow, negative scale and saturation remain explicit unsupported inputs rather than silently approximated behavior.

Thirty-two whole original producer fixtures cover initialization boundaries, zero/fractional/unit/faster scale, override, fractional elapsed and long elapsed. Twenty-five additional original calls across five sequences verify carried state. Three whole timestamp fixtures replace only gettimeofday; original seconds conversion and fused millisecond/base arithmetic execute unchanged. Eight tests compare the helper to all producer results, authenticate captured bytes/current fields/original ranges and old dependencies, and exercise unsupported domains. TypeScript passes. Reproduce with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_display_delta.py --capture display-delta-inputs-1029-bm
node --test tests/native-display-delta.test.mjs
```

The next required seam is the actual display adapter/World and matching logical-to-display Entity replay target installation. Existing source identifies LerpTransform target140, update389d89c and displayed getter389df28, but their selected current state and the full arithmetic are not supplied by this clock proof. Display delta is not an interpolation alpha. Render pose, parent/cell/offset state, component suppression and actor-to-managed-root identity remain explicit obligations.

The designated native owner collected all runtime bytes without UI changes. This work made no live native function call, hook or write. Earlier frame/display proofs remain unchanged.
