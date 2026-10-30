# Native fixed-step time units

The original native fixed-step delta at `FrameSynchr+0x58` uses **milliseconds of simulation time**. The period is configurable. Its constructor default is66ms; this does not establish the selected period of an active battle. The retained process is still at the legal gate with a null native battle root.

The reproducible evidence is [`fixed-clock.json`](../public/reference/native-combat/fixed-clock.json), built by `tools/extraction/build_native_fixed_clock_evidence.py`. Each bounded instruction range identifies its passive capture, absolute address, time and SHA256 receipt. The tool checks the capture hashes and selected ARM64 instructions, pointer slots, native ELF SHA, named import and the null-root receipt. No target function is invoked.

`0x4110358` calls PLT`0x4546850`, which loads GOT`0x49b22d8`. The retained ELF `.rela.plt` binds that entry to `gettimeofday`. The helper converts `tv_sec + tv_usec/1000000` to seconds as a double. `0x4110410`, reached by slot`0x4bdef60`, multiplies that result by1000, truncates to an unsigned integer and subtracts the stored epoch. Thus its result is elapsed milliseconds, rather than an inferred clock unit.

The original frame loop `0x3543dd0` reads this timestamp at`0x3543e5c`, subtracts the origin at object`+0x98`, and scales elapsed time using the rational at`+0x70/+0x78`. At`0x3543f70..0x3543f80`, it loads period`+0x58` and completed-frame count`+0x5c`, subtracts their product from scaled elapsed time and compares the remainder directly with the period. A sufficient remainder permits `FixedStep` through slot`0x4b27270→0x3544390`. This comparison closes the millisecond unit join for the period. The rational changes simulation speed; it does not change the stored period's time-unit convention.

After that step, `0x3543fa0` loads `+0x58` into argument`w1`. Slots`0x4b27280→0x3544764` and`0x4b27290→0x35447f0` preserve the integer through the frame callback. At`0x3544980..0x354498c` it reaches slot`0x4bb9cf8→CBattleLogic.Update 0x3e065d4`, which preserves`w1` in`w19`. The separate growth and movement ledgers own the remaining manager and actor callback joins; this report does not replace them.

Initialization is distinct from the FPS notification. The constructor uses `movi v0.2s,#0x42` and stores both words at`+0x54/+0x58`, setting66. Setup`0x3543984` accepts argument1 for`+0x54` and argument2 for`+0x58`: zero argument1 defaults66; zero argument2 defaults the resolved argument1. Four positive call sites, independently captured at`0x453cdd8`, `0x453d0d4`, `0x4540370` and`0x454043c`, read argument1 from`CLevelContext+b20+228` and argument2 from`CLevelContext+b20+22c`. Getter slot`0x4b37108→0x36a53d8` returns the embedded`+b20` configuration. Its schema names and selected active row are still unknown.

The separate `NtfFrameRate` path computes1000/FPS but reaches`0x35441c4`. That method reads`+0x58` to set microframe controls; it does not write the field. Therefore a global FPS notification alone does not establish `+0x58 = floor(1000/FPS)`. The constructor also copies the shared rational through global`0x49b0028`; the current shared data was passively read as1/1. This is a global snapshot, not an active FrameSynchr instance measurement.

Reproduce offline with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_fixed_clock_evidence.py --reference /Users/teodev/Developer/hok-reference
```

The report deliberately excludes `root-clock-frame-pointer.bin`, which sampled a holder-relative candidate rather than a FrameSynchr instance. The actual null-root observation follows global`0x49afff0`/cell`0x4b83a58` to holder`0x72ffac6f50`, whose first pointer is null. Original code/metadata are version12.1.1.6; resource startup merged a12.1.1.7 diff. Pause modes, alternate microframe branches, catch-up limits, overrides and clock adjustment remain explicit scheduling limits. No Game source changed.
