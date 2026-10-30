# Arthur Whirling Strike combat

The retained original16620 source supports one ordinary physical166200 packet with this baseline:

```text
wrap32(145 + wrap32(18 × (resolvedNativeGrowthLevel − 1))
       + truncSigned64(physicalAttackSnapshot × 8000 / 10000))
```

There is no authored half-damage multiplier. Level1/AD201 yields305; level6/AD201 yields395 at this stage. These are effective native physical attack snapshot counts, before armor, crit, output, shields or other target/hurt hooks. The selected fade rate is0 and auxiliary factor-table mode0, yielding10000 for both retained repeat/duration factors. Those facts do not remove unrelated later modifiers.

The exact table79 row166200 has physical function0, flat145/growth18/physical coefficient8000/magic coefficient0. S2E1's ordinary SkillFuncInstant omits its type/index: the retained constructor default type0/index−1 selects the first matching function and copies its176-byte record. The shared ordinary parameter-growth and amount consumers are pinned as dependencies and exact code ranges. Arthur HeroCfg22 row51 slot2 explicitly names16620 and has bIsUsableZeroLevel0. Under the original base-provider/no linked or wrapped override branch, the resolved growth level equals the originating learned slot level. The helper does not infer current native level, unlock state or maximum rank from a browser label.

## Source chain and separate clocks

Root S2 `d6c50950a43e303e` declares30ms and spawns S2B0 `c4cf981a365cbfcf`. That child declares1000ms; its ordinary HitTriggerTick applies self combine166250. Row166250 has no direct function records and duration0, pointing to S2E5 `263627f8d4de5a1d`. The shared duration setter ignores0, so an unmodified S2E5 retains its authored5000ms.

This proof begins on the caller-supplied **S2E5 effect-local clock**. The root, child and effect clocks are different. Self-context source/recipient role admission, actual startup delta, native frame phase, death/external stop and reuse remain separate. It does not assert a first hit at cast-time0. Companion `arthur-s2-lifecycle.json` preserves the animation/status/startup qualification.

## Query cadence and accepted target history

S2E5 track2 authors global query interval100ms, per-target interval900ms, candidate budget32 and per-target accepted-count limit32. The separate total accepted limit defaults−1. Those are different controls.

Actual native cadence worker2f48dac queries immediately on its first eligible call, without retaining initial overshoot. Later eligible updates add `now−previous` to the accumulator, invoke at most one worker when it reaches100, and subtract100 once. It does not run a catch-up loop. Invalid/ineligible updates do not advance its previous eligible clock. A query does not imply a selected candidate, intersection, accepted combine dispatch or HP damage.

The target timestamp gate rejects when signed `now−lastAccepted<=900`, so a repeat needs **strictly more than900ms**. The count gate separately rejects at32 accepted dispatches. Accepted history belongs to this component. Its dictionaries are not a global per-hero or per-cast registry.

A conditional continuous target with caller ticks0,100,…,5000 admits0,1000,…,5000. A33ms caller clock produces different accepted times. Neither is a guaranteed native cast schedule or a fixed five-hit total. Selection/budget, ordinary filters, geometry and actual native cadence remain explicit inputs.

For this effect, the hit event and whole action both end at5000. Ordinary Action crossing updates at clamped5000 and then stops, unlike a shorter projectile event inside a longer action. Equality still updates and remains live. The composed helper preserves that final update; force-stop/veto/death and action-time scaling are excluded.

## Geometry and filters

Track0 spawns object2 with parent0/objectSpace0. Track1 authors radius3500 and omits its shape enum, whose selected constructor default1 requests runtime Sphere kind2. The ordinary local center is zero. Follow-parent/current-pose installation is a separate source obligation; the geometry helper accepts the **actual updated trigger center**.

The hit event omits ApplyIntersects2D, whose constructor default isfalse. The selected updated Sphere2/Sphere2 path therefore uses native **3D** intersection3888da0, including Y, rather than another skill's2D projection. The helper requires actual installed kinds, unchanged effective radius3500, actual target radius, initialized common frame and clean ordinary cached flags. Configured ActorInfo shape/radius can be supplied only as an explicit browser choice; they do not prove a runtime installed collider.

The source excludes friend/self/dead targets and explicitly excludes normal organs. Ordinary enemy Hero0 and Monster1 subtype1 pass the retained category/default branch under unchanged ordinary target-state admissions. Special monster6/7, shield/CALL/proxy states, target-state filters and native candidate formation/order/budget are not implemented as a universal allow list. `nativeArthurSpinOrdinaryRole` is deliberately scoped.

## Secondary166130

Each accepted track2 target list also names166130. Its sole function is TRIGGERMARK29 with markID16610, not ADDMARK or direct HURT. Existing candidate/originator-grouped16610 can trigger P5 and separate166140/166141 target effects;166141 contains magical HURT with selector1, outside the spin baseline formula.

The separate secondary proof and guard require explicit absent16610 when a browser omits that interaction. Mark16610 has maximum1, trigger layer1, cost0 and cooldown0. It must not be assumed consumed after one trigger. Its actor-owned5000 mark clock is separate from this5000 effect action. Full S1 combo amount and interleaving remain unclosed.

## API and verification

`src/native-arthur-s2-combat.ts` exports baseline arithmetic, pure query clock, strict repeat rejection, ordinary action-end compositor, direct Sphere3D and scoped role gate. `src/native-arthur-s2-secondary.ts` exports the explicit absent-mark guard. They do not choose native targeting, frame cadence, installed shape or source-role state.

`tools/extraction/build_native_arthur_s2_combat.py` retains source/table hashes, full derived native image provenance, exact code, four actual host ARM64 cadence sequences and eight Sphere3D fixtures. `build_native_arthur_s2_secondary.py` retains the marker/P5 associations and native positive trigger threshold. Eleven focused tests and TypeScript pass. No Game, target or UI edits were made.

## Exact endpoint audit

The retained Action runner has no old-current-at-end early return. An update requested at5000 keeps the Action live. The first strict crossing (for example5001) invokes its stage again at5000 before requesting stop, even when the previous current time was already5000 and the effective delta is0. The active single duration event still invokes HitDuration. Its accumulator consumes at most one100ms interval per call, so a backlog can produce another worker at the same5000 query time; this is not automatically another accepted target hit because the separate strict900ms repeat gate still applies. A steady100ms cadence has no backlog and invokes no worker on that zero-delta crossing.

`arthur-s2-endpoint.json` (SHA256 `5def968682e3ec63f51e04303d716fea9192beca3219417021a7364b7db04dc2`) retains the outer caller instructions and four host ARM64 chains through the requested-time runner, Action stage, Track clock, single duration event and actual cadence. Fixtures include5000→5001 with/without backlog and4050→5040, which performs a950ms final delta to5000 before stop. Event enter/vector insertion, expensive query workers, result publication and stop teardown are declared stubs; this audit admits an already active ordinary duration event and does not reconstruct allocation/reentrancy or the outer manager's update scheduling. The helper behavior is unchanged; its comment now makes the endpoint repetition explicit. Eight combat tests pass (twelve including secondary tests).
