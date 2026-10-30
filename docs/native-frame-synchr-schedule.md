# FrameSynchr scheduler boundary

The new immutable proof is `public/reference/native-combat/frame-synchr-schedule.json`. Its helper `src/native-frame-synchr-schedule.ts` describes prepared source scheduler passes and consumer order. It does not change Game's requestAnimationFrame loop or establish a complete native render schedule.

The owner of native runtime reads collected a bounded, generation-checked snapshot at `recovered/arthur-solo/frame-synchr-1029-bf`. The same paused Arthur action/root/context remains selected. Frame root handle generation matches its header. Two sequential frame bodies are equal; static inputs, code, root/context references and maps have endpoint guards. Frame48/run is **false**. Its observed fields are:

| Field | Observed value |
| --- | --- |
| Input interval54 / simulation interval58 |66 /66 ms |
| Speed rational70/78 |1/1 |
| Completed frames5c |272084 |
| Logical time80 |17957544 ms, equal to completed×66 |
| Received-frame60 |2147483647, the source sentinel |
| Batch limitBC / divisorC0 |100 /4 |
| Deferred phaseCD / pending4a |true /false |
| Level contextD74 |0 |
| Level contextB20/config |null |

This reads the selected paused object's actual66 ms value rather than inferring it from a constructor. It does not measure active cadence, prove a future speed, establish all mode configurations, or reveal the null configuration object's228/22c setup inputs. The A4 initial rate11400/10000 and local75 remain consistent with an incoming66 ms initialization delta; that is not a measurement of every subsequent manager pass.

Original configure3543984 writes independent input54 and simulation58. Argument1 zero defaults66; argument2 zero defaults to resolved argument1. Original callers loading level configuration228/22c are retained in the older fixed-clock proof, but their selected active input object is not observed here. Constructor66 is therefore configurable. Original micro-control35441c4 changes CD and C0 while leaving58 unchanged. Its raw argument is deliberately not called FPS in the helper: its upstream unit is not established by this seam, and it does not authorize setting58 to1000/FPS.

There are two source scheduler routes. GameRoot's selector at3a99b6c chooses3543dd0 or3544014 from its incoming flags; additional root321/322/2f8 state affects the immediate-phase argument. The actual current call arguments were not observed. These raw routes are not assigned speculative replay/practice names.

The wall-paced route3543dd0 reads native millisecond timestamp minus origin98 and scales elapsed by the current signed64 rational, with source nearest rounding. It compares scaled elapsed minus `wrap32(step58*completed5c)` against step58. The command/frame stage increments5c and adds58 to logical80. The same58 is then forwarded through3544764 into the logic phase; a high render frequency does not turn that argument into16/17.

The received sentinel branch sets its frame ceiling to old completed+1. Under the unchanged callback inputs, it therefore permits at most one new wall-paced frame per outer invocation, even if wall time is far behind. Finite received frames instead produce a ceiling from input54×received60 divided by simulation58. Their initial batch budget depends on backlog/C0 capped by BC, can be changed by the raw catch-up selector, and is then speed-scaled and capped. The observed constants are sentinel2147483647, smoothing divisor30, default batch limit100 and catch-up thresholds300/15/8. Those values are pinned by the fresh passive read, not silently assumed universal.

The alternative3544014 route drains eligible received frames without checking wall time or speed for its loop bound. It stops after one step for the received sentinel. It directly calls both phase functions rather than using3544764's deferred wrapper. The helper keeps these routes separate and requires the caller to supply the actual selected route. It rejects backlog-wrap and unbounded drain cases outside the fixture contract.

The phase boundary matters for moving targets and action timing. Whole original phase executions and source pointer bindings establish the following named-consumer order:

| Actual contextD74 | Logic phase35447f0 | Micro phase35449cc |
| --- | --- | --- |
|0 |ActionManager3502c18, then BattleLogic3e065d4 |ActorManager3dd3da0 |
|1 |BattleLogic3e065d4 |ActorManager3dd3da0, then ActionManager3502c18 |

These lists intentionally omit unrelated phase consumers. ActorManager dispatches ActorRoot virtual90. Its retained constructor/vtable route reaches3877304→38770c4, which forwards the delta into physical movement and buff/mark clocks under its active/suppression/handle gates. This phase is not merely rendering. In the observed contextD74=0, a logic phase ActionManager update precedes the following ActorRoot phase. Other actor/controller updates inside BattleLogic and their full ordering remain separate.

3544764 saves delta4c and sets pending4a after the logic phase. Normally it immediately flushes the micro phase. On the last permitted wall-paced budget iteration, a selected CD/lag branch can instead leave it pending: raw lag×3 must be strictly less than step×5, and the caller must not force immediate completion. The next outer call begins with3544bdc, which flushes that pending phase **before** checking run48. A paused call can therefore finish one previously deferred phase without creating a new logic frame. The fixture boundary preserves this behavior rather than merging actor/action work into one unconditional browser pass.

Twenty-three executions of the original scheduler loops verify equality thresholds, pending flush, speed ratios, finite catch-up and received-drain routes. They execute original forwarding, defer, selector and smoothing code. Command execution is excluded: the FixedStep callback only performs the two independently verified counter stores, while downstream logic/micro callbacks record forwarded deltas. Four separate original counter-stage fixtures corroborate those stores. Four whole phase fixtures execute the real D74 getter while named consumers are recorders. These are bounded source compositions, not native simulation calls or captured active ticks.

The helper accepts actual elapsed/origin/rational/configuration fields and an unchanged callback contract. It returns only selected schedule state/events; lag smoothing, commands, runtime configuration mutations, networking and downstream component state are outside that state model. A prepared illustrative16/17 ms outer sequence can show a66 ms logic step and a later deferred actor phase, but the test is explicitly not a measurement of native outer-call frequency.

The render interpolation boundary remains open. No renderer alpha, Unity transform interpolation, Animator cadence or final view/physical-position consumer is established by the two frame phases. Likewise the current wall-paced-versus-drain route, speed/replay transitions, pause rebasing, changed configuration and active catch-up timing remain provider inputs. This proof supports a future explicitly admitted native tick adapter; it does not justify replacing rAF with an unconditional66 ms interval.

Nine focused tests pass and TypeScript is clean. Reproduce with `tools/extraction/build_native_frame_synchr_schedule.py`. Earlier proofs and Game files remain unchanged. The source work used no target invocation, hook or write; runtime bytes came only from the designated native owner’s bounded passive collector.
