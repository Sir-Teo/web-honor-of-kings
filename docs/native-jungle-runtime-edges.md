# Jungle runtime source joins

The [corrected startup dispatch](native-jungle-startup-dispatch.md) supersedes this document's E8 startup, D8 timer and zero-delay birth claims. The actual constructor selects C8 startup and D8 state notification; startup does not execute a zero-delta timer. The old proof below is retained as historical evidence. Separate map-clock and difficulty results remain applicable.

The new immutable ledger `public/reference/native-entities/jungle-runtime-edges.json` has SHA256 `d0efda3dc8f39213b66337312d7730f98335b02b543a6b36d7bc21d1ae0365ec`. Its isolated helper is `src/native-jungle-runtime-edges.ts`; reproduction uses `tools/extraction/build_native_jungle_runtime_edges.py` and `native_jungle_startup_fixture.py`. Earlier jungle inventories and proofs remain unchanged. This supplement retains `runtimeSpawnAdmitted:false`.

## Ordinary Startup

CommonSpawnGroup vtable+e8 reaches36b7904, slot4b38470 and complete36b77d0. Its whole readiness predicate36b80e0 admits current context difficulty at or above positive minimum234 and at or below positive maximum238; a nonpositive bound is disabled. After readiness, Startup calls base member reset, then rejects authored bTriggerSpawn2a0 or already-active34. These rejected calls can therefore still request base reset; they are not universal no-ops.

The ordinary accepted no-random branch copies StartUpDelay1dc to countdown240, SpawnTimes1ec to finite counter244 and StartUpPreDisplayTime1fc to state250. It enables countdown258, requests member selection using current spawnCount254, sets active34, calls virtuald8 with integer delta0, then registers with MapWrapper. The virtual update wrapper reaches the actual original group timer. A positive startup delay is retained unchanged; delay0 may spawn immediately, reset countdown to interval and disable it before map registration. In the unlimited SpawnTimes0 fixture the separate raw finite counter becomes−1 after this spawn; that value is not silently clamped.

Seven original ARM fixtures cover readiness bounds, active/trigger rejection, positive and zero startup delay, whole Startup and its nested actual zero-delta update. Base reset/member selection/registration and point creation/notifications are admitted recording boundaries, not implementations of member creation. The exported helper additionally requires actual fresh elapsed/spawnCount0, unlimited/no-random/zero-pre-display selected inputs and actual nonreentrant reset/selection admission. It does not admit authored camps that use DisplayDelayTime or pre-display paths.

The actual scene/component lifecycle invocation of this Startup, registration order and absolute match-time origin remain required providers. Authored offsets are not automatically dates relative to match start.

## Component clock units

The pinned fixed-clock proof establishes simulation milliseconds. BattleLogic3e065d4 preserves incomingw1 inw19. Its subsystem388 gate and valid map handle88/generation90 precede3e06698 copyingw19 back tow1 and slot4bb08a8→MapWrapper3d69f18. The MapWrapper saves incomingw1 inw20 and its group vector140/count15c passes that exactw20 through4b38450→36b6e98 for active groups. There is no seconds conversion, FPS divisor or inferred fractional accumulation here.

Ten original MapWrapper group-loop fixtures execute the original timer at delta0/1/66/100/101 for active and inactive entries. The loop entry begins after setup/helper evaluation; a null ready-gate provider is explicit. `nativeJungleMapGroupDeltaPrepared` returns whether this branch delivers a timer call and its unchanged integer milliseconds, given actual subsystem/map generation/group-active admissions. It does not select an observed battle period/phase or instantiate a scheduler.

## ActorMeta difficulty and missing-row fallback

The original Monster builder prefix2a1c060 reads cfgId from ActorMeta0 and difficulty with LDRB atActorMeta2c. The complete original Monster getter3795274 resolves byte0 from the current context difficulty; positive bytes remain explicit. If the first lookup returns no row, the builder retries the same cfgId with explicit difficulty1. A valid context difficulty5 row remains5; zero is not always difficulty1. If the retry also misses, no selected row is produced.

Six original prefix/getter/context executions cover context1/context5, present first row, missing first row, explicit2, byte255 and missing fallback. Terminal lookup records exact keys and supplies only declared row presence. This does not manufacture row stats or prove modifier application.

SpawnerActor391bcb4 passes the ActorMeta pointer inx2 to manager3dd76c8;3dd7730..60 copies the first0x60 bytes into the new actor's metadata area, preserving difficulty byte2c. The actual selected Wrapper→Spawner type and Monster component builder dispatch remain separate runtime providers. This source LDRB path cannot emit the generic getter's negative signed difficulty values.

## Promotion remains blocked on material runtime edges

The new helper is not a partial replacement scheduler. Actual authored camps still require DisplayDelayTime/pre-display handling, ready-gate initialization, member selection/order and point offsets, actual actor creation and visibility/activation, member observer/transport and death versus recycle dispatch, finite/random/switch/objective conditions and current scene lifecycle identity. Overlapping objective records must not all activate independently.

Subsequent static tracing found that DisplayDelayTime1c4 is consumed by point spawn and passed as a positive flag through SpawnerWrapper392435c to the selected spawner's virtual70. Point36b5a2c..5b18 separately packs raw DisplayDelayTime in event0x44 through397f1a0. This does not yet establish that2000ms delays actor birth rather than activation or display. No extra2000ms has been added to the helper.

Point initialization36b3148 registers distinct event0xe and0x28 handlers. The first handler36b3d90 compares incoming pointer/generation to currently tracked wrappers, requests wrapper cleanup, removes a matching wrapper, then invokes group virtual100→36b982c→36b911c, which reaches the previously proved pending-member completion callback. The second handler36b4408 has a distinct post-removal path. Outer event production/payload/dispatch guards and complete recycle semantics still require a separate immutable proof; neither handler is equated with every browser kill. These unsealed observations are explicit next investigation boundaries, not runtime admissions in this ledger.

Validation: six focused tests pass, comparing7 Startup,10 clock-loop and6 lookup fixtures plus source/dependency hashes. TypeScript checks pass. No Game/native battlefield, existing proof, native UI, ADB, target call, hook or write was changed.
