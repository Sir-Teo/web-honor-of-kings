# Packaged native skill programs

The nine selected skill references resolve to real AGE binary action programs. Following exact embedded action-path references yields20programs,506tracks and532event records. The decoder consumes every program's declared track/property lengths to the exact final4-byte footer (`0x1234`). This is a source timeline archive, not yet a complete combat interpreter.

## Exact source binding

The selected `ResSkillCfgInfo.strIdPrefab` values are combined with the independently recovered raw-resource namespace and the native binary-action suffix rule:

```text
rawPath = '/RawAssets/Shared/' + strIdPrefab + '.bytes'
fileKey = littleEndian32(forwardTwin33(lowercase(rawPath)))
        || littleEndian32(reverseTwin33(lowercase(rawPath)))
forward seed = 0x5bd1e995; reverse seed = 0xab9423a7
h = ((h * 33) XOR byte) modulo 2^32
```

All nine full64-bit keys match packaged volume0files, each beginning with format1001and an exact declared byte size. This validates the candidate namespace for these programs; a string resemblance alone is not accepted as a match.

| Skill | Exact file key | Bytes | Action length (ms) | Tracks |
| --- | --- | ---: | ---: | ---: |
|14210|`b6dce0f3c45d047d`|2027|1066|21|
|14220|`358860a2070bc182`|1937|1000|20|
|14230|`f095c06a024f39f9`|11523|3750|87|
|16610|`d543aa2927487ae5`|608|100|7|
|16620|`d6c50950a43e303e`|444|30|4|
|16630|`93e986ef6115390c`|1660|2000|19|
|16910|`492bc9a83b49dab5`|703|30|6|
|16920|`4aad28cfd883b183`|1556|1500|18|
|16930|`0f72e931bd67af13`|1642|1200|20|

These action lengths do not necessarily equal the duration of a skill, buff, projectile or animation. For example, Arthur's spin root action is30msand spawns a separate1000msaction; neither alone proves the complete spin duration.

## Native parser and time-unit evidence

`BinAgeActionManager.LoadActionResourceFromBinary` at RVA `0x51f869c` obtains resource bytes, constructs MemoryStream/BinaryReader, reads UInt32/UInt32/UInt64, then invokes `AGE.Action.Deserialize` (`0x51f72e4`). `GetBinActionPath` (`0x51f8b14`) replaces `.xml` with `.bytes`, appends `.bytes` when missing, and preserves that suffix when already present. Retained literal receipts independently establish both suffix strings.

The16-byte header is followed by the original parser's action layout:

1. UInt32 object-parameter count; each entry is a UInt32 byte length, encoded string bytes and Int32 parameter index.
2. UInt32 reference-parameter count; each node has a length-prefixed name, UInt32 type hash and typed value. The selected programs use verified VInt3and System.String codecs.
3. Int32 action length, byte flags, UInt32 track count.
4. Each track starts with UInt32 event-type hash and UInt32 body byte length. Its body contains track kind, enable/name/control flags, optional name, condition records, optional skin/avatar IDs, and event records.
5. Each event has Int32 start time, Int32 length, UInt32 property count. Each property has a byte property index, UInt32 payload length, and raw payload. Reference payloads contain a reference flag and length-prefixed parameter name. Non-reference values remain raw until their native field type/order is proved.
6. Final UInt32 footer. All20selected/referenced programs contain `0x1234`.

`CBinAgeEventAdapter.GetStartTime` (`0x51c9858`) reads BaseEvent.time at `+8`; GetLength (`0x51c99bc`) reads length at `+0xc`. Both call `BattlePreviewHelper.GetFloatValueFromInBattle` (`0x4553da4`), whose original body multiplies by float32constant `0x3a83126f` (approximately0.001). `CBinAgeActionAdapter.GetLength` (`0x51c7e8c`) applies the same conversion to Action.length. Thus serialized time/length integers are milliseconds in this native adapter path.

The parser additionally expands Action.length if an event's start+length exceeds it. The archive preserves the source declared length separately from event records.

## Event-type names are source-bound

`AGE.ClassRegistry` static constructor (`0x51f94ac`) installs explicit UInt32 type-hash→Type.GetTypeFromHandle pairs. Fifteen hashes used by the selected program graph were joined through their actual registered Il2CppType records to metadata declarations. The native Il2CppType data pointers resolve directly into the matching memory-mapped metadata type definitions. This does not rely on guessed event names or string-hash similarity.

| Type hash | Recovered managed type |
| --- | --- |
|`0x11e40d76`|AGE.TriggerParticle|
|`0x66a7cf0d`|AGE.TriggerParticleTick|
|`0x353f4812`|AGE.HitTriggerTick|
|`0x0e8c0442`|AGE.HitTriggerDuration|
|`0xb0bf3fe9`|AGE.SpawnObjectDuration|
|`0x6da996a2`|AGE.SpawnBulletTick|
|`0x9ff39e9b`|AGE.PlayAnimDuration|
|`0xd7ed222f`|AGE.MoveActorDuration|
|`0x75032941`|AGE.FilterTargetType|
|`0x6f3713b9`|AGE.PlayHeroSoundTick|
|`0x330e4f53`|AGE.FilterTargetDuration|
|`0xb3b63503`|AGE.SimpleSpawnBuffTick|
|`0x3d7f12f6`|AGE.MoveBulletDuration|
|`0x4c0048d2`|AGE.SetAnimationParamsTick|
|`0xce33a4b8`|AGE.FilterTargetTypeClient|

The managed registry alone leaves other hashes unnamed; subsequent passive native reflection recovery now names all 42 event types and their properties, as documented in `native-age-properties.md`. Skin tracks retain their source skin/avatar conditions; scheduling every track together would be incorrect. Native property-name order comes from `SGW.GetAGEEventPropertyNameList` (`0x4df93cc`), an IPC request to GameCore. Its native metadata tables have now been recovered passively, without invocation; the complete named browser export is `public/reference/native-skills/actions.json`. Managed field declaration order was not substituted for that native order: SpawnBulletTick has only ActionName in its managed declaration, while the serialized string is property index3.

## Useful source schedules

These are enabled common-track event records. They describe action-relative scheduling, not UI activation latency or guaranteed impact times.

- Angela14210 contains five SpawnBulletTick events at0ms, without track conditions, each referencing a distinct exact child action `s1b1` through `s1b5`.
- Angela14220 schedules SpawnBulletTick at200ms. Its exact `s2b1` child contains hit-trigger duration records extending3000ms, with further state/control tracks still unnamed.
- Angela14230 includes SpawnObjectDuration and two HitTriggerDuration tracks at300msfor3000ms. Other records extend to3311ms; the declared action length is3750ms.
- Arthur16620 spawns `s2b0` at0ms. Child `c4cf981a365cbfcf` contains HitTriggerTick at0ms, but repeat count, external lifetime and tick orchestration remain unresolved.
- Arthur16630 spawns `u1b1` at350ms. The child `008286f9f25d48a3` includes HitTriggerDuration records of500msand5000ms. This is not evidence that both trigger effects apply continuously to all targets.
- Hou Yi16920 spawns `s2b1` at250ms. Child `59820797ab9fa604` has HitTriggerDuration starting500msfor200ms, plus other hit/filter/control records. Combining those source offsets suggests a750msfirst-hit window, contingent on native invocation, conditions and hit handling; a live impact has not been observed.
- Hou Yi16930 spawns `u1b1` at300ms. Child `9cef8032ce9a85d0` has a12000msSpawnObjectDuration and hit-trigger intervals whose first six event windows are250mslong. These records do not alone establish movement speed, hit radius or stun duration.

The common root programs for16610and16910also contain hit/buff/controller events; this pass does not assign their raw numeric properties to damage, buff lifetime or control effects without field-name/type evidence.

## Reproduction and retained outputs

First reproduce the retained type map with `tools/extraction/recover_age_type_registry.py`, then run `tools/extraction/recover_selected_skill_programs.py` with the selected raw TDR rows, extracted volume directory and retained registered type map. It calls `decode_age_actions.py`, validates full64file-key joins, decodes length-delimited records, and recursively follows only actual packaged AGE references. Recursion is bounded to128programs/depth8. The20programs in this graph all parse completely; unknown value types are explicitly incomplete rather than silently skipped as known data.

Full raw payloads, reference parameter names, track conditions, source byte offsets, resource links and file hashes are retained outside the repository at `/Users/teodev/Developer/hok-reference/recovered/selected-skill-program-graph.json`. The companion `docs/native-skill-programs.json` records root bindings, compact named timelines, artifact hashes and unresolved interpretation boundaries.

Code and metadata hashes match retained APK12.1.1.6. Runtime startup auto-merged a12.1.1.7 asset diff; these extracted APK-source programs are not claimed to be the effective patched battle programs. Only passive process bytes were read to resolve type identities. No target functions were invoked, no gameplay input occurred, and no additional Hopper provider was started. Static Capstone analysis is distinguished from REA provider evidence.
