# Configured jungle attack programs and prepared consumers

`native-jungle-combat/attack-programs.json` follows the exact skill IDs in all26 `native-jungle-config/configured-actors.json` identities. It resolves22 distinct skill roots,52 original AGE programs and27 combines with no missing references. The complete configured skill rows, source program hashes/raw property payloads, registered named fields, conditions, child program edges and combine function records are retained. The compact module is `src/native-jungle-attack-profile.ts`; no Game, battlefield, model/effect, native target or UI was changed.

There are12 ordinary slot0 roots. River Sprite cfg1641/166027 and cfg16410 have no configured skill IDs: the helper does not fabricate attacks for them. The ten boss secondary skills are also recovered in the graph, but their AI choice, runtime predicates and successful execution are not asserted.

| Root | Table maxAttackDistance | Declared root ms | Source release/query | Requested animation |
| --- | ---: | ---: | --- | --- |
|20600 Lizard|5000|1500|SpawnBullet300; child Move15000, reached condition3 → targeted hit and separate conditioned query|`ATK1`0..1500, layer2/playNext true|
|20610 Spiketail|2500|1500|query256..556, actor2 born156|`Atk1`0..1000, applyActionSpeed false|
|20621 Boar|8000|1600|SpawnBullet460; child Move15000, reached condition3 → targeted combines|`Atk1`0..1500, layer2/playNext true|
|20622 Small Boar|9000|1600|SpawnBullet460; child Move15000, reached condition3 → targeted combine|`Atk1`0..1500, layer2/playNext true|
|20630 Cheetah|2500|1500|query256..556, actor2 born156|`Atk1`0..1500, applyActionSpeed false|
|20632 Fire Beak|2500|1500|query256..556, actor2 born156|`Atk1`0..1500, applyActionSpeed false|
|20660 Azure|3000|1500|targeted HitTriggerTick300|`Atk1`0..1500, overrideWaitingtime500|
|20662 Crimson|3000|1500|targeted HitTriggerTick300|`Atk1`0..1500, overrideWaitingtime500|
|20680 Tyrant|3000|1600|query296..596; actor2 born0, collision285|`Atk1`0..1600, applyActionSpeed false|
|20685 Shadow Tyrant|3000|1600|query413..713; actor2 born0, collision313|`Atk1`0..1600, applyActionSpeed false|
|21005 Tempest|5000|1550|query505..772; collision505, actor2 SpawnObject513..775|`Atk1`0..1500, applyActionSpeed false|
|21450 Overlord/Shadow Overlord|7500|1500|targeted HitTriggerTick366; actor2 born0|`Atk1`0..1500, applyActionSpeed false|

Distances are raw named table fields, not proof of effective AI acceptance range. Event windows are local action times, not wall-clock cooldowns. All12 table cooldowns are0, which does not prove a repeat period. Source control and cache windows are separate records in the module. The parent/root action rate, accepted input, AI repeat request, animation adapter clock, interruption and child startup mode are not replaced with clip duration or these root lengths. In particular, do not synthesize Tempest actor2 early just because query505 precedes source birth513.

Ranged child lifetime is2000ms and velocity15000; exact birth translations differ: Lizard[0,500,0] with source bullet-height flag, large Boar[0,1000,2000], small Boar[0,0,600]. Those child local clocks and reached flag3 are independent of root release times. The graph retains all event flags/conditions and does not assume a successful flight/recipient or implicit source immediate-child tick.

## Damage record selection

Small-camp combines generally retain two physical functions with parameter2=10000 and7500. Their A1E1 programs have target buff-layer FilterTargetType predicates and separate conditional SkillFuncInstant tracks: effectParamIndex1 at local0 and index2 at local3. These are alternate selected records, not damage terms to sum. Predicate arrays, including any id−1 sentinel, are preserved; the helper requires caller-admitted conditions rather than inventing their boolean aggregation or assuming all buffs absent. Buff filter operator/default semantics must come from the actual shared filter consumer if a future adapter evaluates them.

Tyrant21350 has physical parameter2=10000; Shadow Tyrant21550 physical8000; Overlord21450 physical12000. Tempest21650 has **type2 true damage**, parameter2=10000 and explicit SkillFuncType2. These are source function parameters; the helper does not label them final HP or replace the actual native calculator/modifier/recipient pipeline. Raw growth-group selectors, extra parameters and combine flags remain available. Unconditional function29 entries in Tempest/Overlord hit programs are also preserved rather than silently discarded.

`nativeJunglePreparedInstantFunction(combineId,programKey,track,event,admission)` checks the exact combine-prefab join, program SHA, enabled ordinary track, no parameter replacement/context override and caller-admitted event conditions. Positive effectParamIndex is one-based; nonpositive chooses first matching function type. Omitted SkillFuncType0/effectParamIndex−1 are bound by the prior original instant constructor proof. Native indexed consumer4b37f18→36ada5c checks unsignedindex≤3 and matching signed16 type at row+b8+176index; a mismatch is not a by-type fallback. The new consumer proof retains source code and30 original ARM64 selector-tail fixtures with zero target calls or callee stubs. Selection returns a record, with `damageCommitted=false`.

## Query cadence subset

`createNativeJungleQueryClock` / `advanceNativeJungleQueryClock` support a caller-admitted unchanged HitTriggerDuration event and a supplied monotonic integer action clock. The shared full-template binder copies the authored interval into component324. The seven ordinary query events explicitly author interval500 or1000 and omit attack-speed adjustment, random interval, realtime refresh and trigger-on-leave. Existing source constructor/default and shared update proofs establish those zero/false defaults independently of the numbers500/1000.

First eligible update requests the worker once without accumulating first overshoot. Later eligible relative deltas accumulate; reaching the authored interval requests at most one worker and subtracts it once. End equality is eligible; crossing end leaves without a query. All seven ordinary query windows are shorter than their interval, so a freshly entered uninterrupted window can request at most one worker under this selected subset. Missing the entire event window requests zero. This is query-request timing, not accepted hit count, repeated attack cadence or damage. The per-target interval and CollideMaxCount remain distinct fields; candidate enumeration/geometry/filter/callback outcomes are outside this clock.

`nativeJungleConfiguredAttack(cfgId,difficulty,slot=0)` returns only an exact configured nonzero slot mapping. It rejects no-skill/unknown/different-difficulty mappings by returning undefined. Tests cover all26 joins; exact release/hit/birth/animation/range differences; physical/true-damage identity; conditional function selection against original ARM fixtures; event window boundaries and skipped windows; and all source/helper proof hashes.

Reproduction:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_attacks.py
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_attack_consumers.py
node --test tests/native-jungle-attacks.test.mjs
npx tsc --noEmit
```

The next missing causal joins for automatic jungle combat are the actual monster AI/attack-repeat request and action-rate producer, accepted current target, original predicate state and body-shape/query inputs, child startup scheduling and final calculator/HP stages. No generic attackRate, range circle, instant ranged hit or fixed physical packet is admitted by this work.
