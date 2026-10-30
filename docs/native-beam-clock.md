# Beam end boundary and action-clock continuation

The source Angela ultimate's ordinary hit-check window includes action time3300ms. A runner update past3300ms invokes leave before ordinary event update. It does not run a forced final interval check. Both selected beam events omit `bTriggerWhenLeave`, whose constructor default is explicitly false.

The first eligible component update performs an immediate worker call and stores that update's relative action time as the previous time. It jumps past accumulator arithmetic. Consequently, a late first update does not put its activation overshoot into the interval accumulator. Subsequent updates accumulate actual current-minus-previous time, compare against250, and perform at most one ordinary worker call before subtracting250. This establishes scheduling of checks; downstream filters/collision/effects still determine damage.

The retained [`native-beam-clock.json`](native-beam-clock.json) contains exact receipts, selected ARM64 instructions and the two source tracks. Reproduce offline:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_beam_clock_evidence.py --reference /Users/teodev/Developer/hok-reference
python3 tools/reference/build_native_beam_timing.py
```

`src/native-beam-timing.ts` now binds its `endInclusive:true`, `checkOnCrossingEnd:false`, `triggerOnLeave:false` and first-eligible interval-origin fields to this report's hash. Frozen actions/timing exports remain unchanged.

## Whole-action clamp versus beam end

The exact root program `f095c06a024f39f9` declares **3750ms**, while the beam events end at3300ms. Native Action stage0x2d267d0 clamps requested time to the declared action length, calls track update through0x4ad03b0, then handles whole-action completion/stop. A requested time3300<t≤3750 therefore remains past the beam end. A larger overshoot clamps to3750, also past the beam end. In this selected root, ordinary action-end clamping does not convert a3300-crossing call into an exact3300 event update. External early stops, runtime length changes and cancellation remain separate gates; the report does not predict checks after those stops.

## End processing

Native `DurationEvent` binding at0x2ac8c50 calls BaseEvent binding and copies template length+0x48 to runtime length+0x34. The reflected runtime member is named `length`. One-event runner0x2d1f39c adds event start+0x30 and length+0x34 at0x2d1f4f8..4fc. Its signed comparison at0x2d1f500 and `b.ge` at0x2d1f504 send **end≥current** to the active-event update path. For current>end with previous≤end it removes the active event, calls virtual+0xc0 leave at0x2d1f5cc..5d0, and only then reaches the active-list update test. Thus the removed event gets no ordinary update for that crossing call. Enter can occur before this end test when an entire event is crossed in one call; that does not force an ordinary update.

HitTrigger leave virtual+0xc0 follows actual slot0x4ae5370 to0x2f57194; that delegates through0x4ae4f98 to component leave0x2f485a4. The full-template branch reads bool+0x2a3 or property index159, independently named `bTriggerWhenLeave`. Only true calls the trigger worker with flag1 at0x2f48650..664. The selected beam tracks28/29 contain no such serialized property. Constructor store0x3512cec zeros128bits spanning0x294..0x2a3, so this absent property remains false after the already-proved present-property-only loader. Other leave cleanup remains separate from a final trigger.

## First eligible origin

Component update's first flag path0x2f48e9c..ec0 calls the worker then branches directly to0x2f48fbc. It bypasses accumulator arithmetic at0x2f48ec4..ed8 and stores current relative time into previous+0x310 at0x2f48fc4. The reset accumulator stays0. Later calls add current−previous into+0x318; `>=interval` produces one worker call and subtracts one interval. There is no interval catch-up loop in the recovered body. An ineligible call can return before updating previous time; actor/flag eligibility therefore remains material.

## Action time route

`AGE::Action` identity is tied through its captured class descriptor/pool factory/member initializer to constructor0x2d25248. CActionManager0x3502c18 preserves its supplied integer delta and forwards it unchanged to each eligible action through slot0x4ad0380→0x2d265f8. Action tick preserves the integer argument, checks pause/enabled/speed gates, then applies its signed rational speed numerator/denominator at+0x110/+0x118. Equal numerator/denominator bypasses the multiply/divide. Otherwise0x2d26790..798 computes signed integer `trunc(delta*numerator/denominator)`, then adds this to current time+0x148 and calls0x2d267d0 through slot0x4ad0390.

That stage clamps requested current time to declared action length+0x120 when necessary, stores current+0x148 and this update's difference+0x108, then calls0x2d26e90 via0x4ad03b0. It forwards current time to Track via0x4acfdd0→0x2d1f36c. Track retains current/previous and passes current−eventStart to the event update. Its integer comparisons use the same native action-time basis as the serialized event timings.

A separate valid-action callback0x350af00 reads global0x49afff0→root→object+0x3a0→integer+0x58 and dispatches directly to Action tick. The independent wave clock ledger identifies root+0x3a0 as FrameSynchr and documents fixed-clock1000/fps. This continuation does not join the callback's caller/registration, or the normal CActionManager tick caller, to an observed battle frame. No active battle was running at the legal gate.

Constructor input at0x102ba50 is rational(0,1), stored to action speed fields. It is a construction default, not proof of a running action's speed. Configuration/pause/resume paths can alter those fields. Input-to-root-action delay and configured speed remain unresolved. Consequently, no fixed total check count, wall-clock latency or selected-frame cadence follows from this report.

Code/metadata match retained12.1.1.6. These beam programs are retained APK12.1.1.6 records; runtime resources may include the startup-merged12.1.1.7 diff. Reads were passive, with no target calls or UI interactions. This task changed no Game source or frozen skill exports.
