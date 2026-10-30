# Native AGE property bindings

All 42 event types in the selected 20-program graph now have source-bound native names and property order. The captured schemas contain 1,362 ordered properties with 13 native value types. All 1,949 serialized property payloads decode using those types with exact byte consumption. No property was assigned from a numerical pattern or managed field-order guess.

The browser-safe result is `public/reference/native-skills/actions.json`. The smaller `timing.json` and `timing.mjs` export `nativeSkillTiming`, including exact condition gates, source hashes, and unresolved clock offsets as null. No game implementation was changed.

## How the native order was recovered

The original managed `SGW.GetAGEEventPropertyNameList` at RVA `0x4df93cc` writes command 250 (`0xfa`) and a string into an immediate IPC packet. The registered `FlushCsImmediatePackBuffer` pointer was read passively from IL2CPP RVA `0xf6fdee0`. The retained chain is:

```text
IL2CPP 0x4e82e3c
 → GameCore 0x3e94750
 → pointer slot 0x4bbe2c8 → 0x3e94744
 → pointer slot 0x4bbe2c0 → dispatcher 0x3e94714
 → command table pointer at 0x4dc24c8
 → entry 250 × 16 → handler 0x3ed0c40
 → pointer slot 0x4bc0ca8 → handler body 0x3ed0aa4
 → pointer slot 0x4bc56d8 → property-list function 0x3f3dd2c
```

Addresses above are module-relative. The observed GameCore load bias is `0x72faec6000`; the command table points to `0x72ffc3a6b8` in this process lifetime. Trampoline bodies can precede their entry stubs; adjacency was not substituted for following the actual pointer.

At `0x3f3dd64–0x3f3dda4`, the native function prefixes the supplied event name with the literal `AGETemplate::` and looks up its native class descriptor. At `0x3f3ddcc–0x3f3de10`, it iterates the descriptor's property-pointer array at `+0xb0`, count at `+0xcc`, and emits each property's name object at member `+0x10` in that exact order.

The lookup reaches the initialized native class registry through globals `0x4c00cd0/+8`. Its captured map has capacity 16,384 and 8,718 entries. All 42 source event hashes resolve to native `AGE::...` descriptors. Their corresponding `AGETemplate::...` hashes resolve to the template schemas used by the property-name function. All 84 names reproduce their stored hashes using the recovered name-hash algorithm. The runtime event and template namespaces are distinct; for example:

| Descriptor | Hash | Purpose |
| --- | --- | --- |
| `AGE::SpawnBulletTick` | `0x6da996a2` | Program event type / managed mini-wrapper |
| `AGETemplate::SpawnBulletTick` | `0xd5eed0fc` | Native template with 51 ordered properties |

This explains why the managed SpawnBulletTick declaration, containing only ActionName, could not supply the native property indices.

## Value types and validation

Native member records retain an owner descriptor, name, type-info reference, and field offset. A member's type-info reference at `+0x40` leads to its associated native value-class descriptor at type-info `+0x28`. Each associated class name was independently checked against its stored name hash. The captured types are:

`bool`, `int32`, `float`, `StringId`, `VInt3`, `Vector3`, `Quaternion`, and arrays of int32, uint32, float, bool, StringId, and VInt3.

`bind_native_age_properties.py` combines the exact native index/name/type tuples with the original length-delimited payloads. It requires exact lengths for primitives and vectors, exact counts and ends for arrays, valid UTF-8 lengths for strings, and exact reference-name payloads. All 1,949 values pass. Raw bytes, indices, native field offsets, and source byte positions remain in the retained named graph; the browser export omits runtime pointers.

This validates serialized values. Native constructor defaults for omitted fields, enum domains, filter behavior, effect-combine interpretation and gameplay algorithms are separate requirements. An omitted boolean is not silently replaced with false.

## Narrow changes supported for Angela S1

The root program is the exact skill-14210 TDR binding `b6dce0f3c45d047d`. Its common, enabled ForbidAbilityDuration track explicitly sets `attackerId=0`, `forbidMove=true`, `forbidSkillAbort=true`, and `delaySkillAbort=true` for action time 0–350 ms. Object parameter 0 is `self`. There are no condition gates on that track.

It contains five common, enabled SpawnBulletTick events at root action time 0, without condition gates. Their ActionName values resolve by full 64-bit file key to `s1b1` through `s1b5`. The five child programs are equivalent for movement onset, although other details differ:

- Each common movement branch begins at child action time 200 ms and lasts 658 ms.
- The velocity-13000 branch uses AND conditions with enable=false on three FilterTargetType tracks configured for buff IDs 585510, 585511 and 585512, each at one layer.
- The velocity-17000 branch uses OR conditions with enable=true on the same three filter tracks.
- The captured skin-14211 movement branch also starts at 200 ms.
- SpawnObjectDuration starts at child time 0. This is not evidence that visible flight starts then.
- Hit-trigger windows begin at 196 or 200 ms depending on child/filter track. Damage is delegated to effect-combine IDs 142100/142101; values are not inferred from these IDs.

All 15 captured movement branches start at 200 ms. Their exact condition IDs, configured filter values, skin gates and proof locations are in `nativeSkillTiming.skills['14210'].childMotionWindows`.

A narrow implementation can apply the explicit 350 ms movement-forbid phase while the corresponding action remains active. The supported projectile change is a **200 ms child-relative motion phase**, separate from object creation and visibility.

It is not yet justified to replace an absolute input-to-emission delay of 250 ms with an asserted native delay of 200 ms. `bAgeImmeExcute` is omitted on the S1 root spawns, its native default has not been recovered, and parent-to-child dispatch latency has not been measured or proved. Consequently, `parentToChildDispatchDelayMs` and `absoluteInputToFlightDelayMs` remain null. Aligning the prototype's child clock directly with its root clock would be an explicit porting assumption. Runtime action speed, cancellation, input-to-action delay and renderer visibility remain additional clock boundaries.

## Other usable named records

- Angela ultimate: ForbidAbilityDuration includes `forbidMove=true` at 0–3300 ms. HitTriggerDuration at 300–3300 ms explicitly stores `triggerInterval=250` and target effect-combine IDs 142300 and 142101 on separate filters. The interval value is preserved as a raw named parameter; only event start/length units have been independently proved here.
- Arthur S1: root HitTriggerTick names self-combine IDs 166150, 166160 and 166151. Arthur S2 child names self-combine 166250. Those joins are a route to the actual buff/damage configuration, not damage formulas by themselves.
- Hou Yi S2: root SpawnBulletTick is at 250 ms. Its child has a 500–700 ms trigger carrying effect-combine IDs 169200/169291, plus a distinct 0–700 ms trigger carrying 169220. Therefore 750 ms is not proved as the first possible damage, slow or hit event.
- Hou Yi ultimate: named MoveBulletDuration stores `velocity=17500` and `distance=400000`. Seven successive hit windows select effect-combine IDs 169390 through 169396. Integer velocity units and stun/effect formulas still require their consuming code/configuration.

Position conversion has an additional direct proof: `VInt3.op_Explicit` at IL2CPP RVA `0x7c4b188` converts all three integer components to float and multiplies by float32 `0x3a83126f` (approximately 0.001). Angela S1's source translations therefore correspond to horizontal offsets 0,+1,+2,−1,−2, height +1 and depth −2 before native parent-space/orientation transforms. This does not assign physical units to an unrelated integer velocity field or establish fixed fan angles.

## Provenance and reproduction

The active GameCore file SHA256 is `faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea`, matching the retained APK-source library. Some examined instruction ranges differ between the on-disk image and live process; other ranges independently match. The IPC routing proof above uses retained live bytes with SHA256 receipts and per-range addresses, without generalizing a whole-image transformation.

Code and managed metadata match retained APK 12.1.1.6. Runtime startup separately merged a 12.1.1.7 asset diff. The selected program bytes remain retained APK-source assets; effective patched battle execution is not asserted.

Reproduction tools:

1. `disassemble_process_capture.py` verifies retained byte receipts before disassembling bounded native ranges.
2. `capture_native_age_schemas.py` captures or verifies cached, scoped native metadata reads; it never invokes a target function.
3. `bind_native_age_properties.py` joins the schemas to the raw program graph and strictly decodes values.
4. `export_native_skill_reference.py` generates browser-safe actions, phase data, and the timing module.

Full named records are retained at `/Users/teodev/Developer/hok-reference/recovered/selected-skill-programs-named.json`; schema receipts are under `/Users/teodev/Developer/hok-reference/android-runtime/age-native-schemas`. The companion JSON ledger records hashes and the proposed implementation boundaries. No UI input, legal-gate acceptance, debugger attachment, native function invocation or new Hopper session was used. Capstone/process captures are not mislabeled as REA provider evidence.
