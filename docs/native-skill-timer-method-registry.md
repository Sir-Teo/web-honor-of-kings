# Message 1219 registration and skill-timer method bindings

Message 1219 positively joins `Scripts.GameCore.dll`'s `SGCSkillEvent.OnSkillChangeLeftTimeChanged` packet reader, method index 209865 / RVA `5da6c08`. This is a source registration plus captured MethodInfo join, rather than an inference from the method name.

The exact initializer is `SGCSkillEvent.__static_ctor`, method 209919 / RVA `5dab754`. Its block `5dabc28..68` loads the MethodInfo slot `f26dc08`, constructs a delegate through GOT `e979f80`, checks array length against `0x4c3`, and stores the delegate at array `+0x2630`. This retained managed array uses a `0x18` element header and length at `+0x10`: `0x2630 = 0x18 + 1219 × 8`.

The new passive capture freshly resolved PID 3236 and executable IL2CPP bias `714e820000`. MethodInfo slot `f26dc08` points to `7454b487d0`; both MethodInfo code pointers `+0/+8` point to `5da6c08` and their captured 32-byte prefixes equal the retained image. The exact metadata declaration and registered `Scripts.GameCore.dll` method array independently bind that code to method 209865. Actual GOT `e979f80` points to delegate constructor `4f49c48`; its original ELF relocation addend differs and is not substituted for the observed value.

Other requested slots are retained with their actual initialization states:

| Slot RVA | Observation | Source method |
| --- | --- | --- |
| `f239200` | Initialized MethodInfo; both code pointers `658ac3c` | FightForm.OnActorSkillChangeLeftTimeChanged, 224516 |
| `f2579c8` | Initialized MethodInfo; both code pointers `62f771c` | SkillButton.SmoothUpdateCombo, 219640 |
| `f22fa90` | Encoded value `6006d6d1`; no initialized pointer | CWatchFormLogic.OnActorSkillChangeLeftTimeChanged, 224104 |
| `f217a00` | Encoded value `6006d517`; no initialized pointer | CDeathInteractionFormLogic.OnActorSkillChangeLeftTimeChanged, 223883 |

The encoded values are positive metadata references. Original resolver `e6fe5f4` extracts kind bits 29–31 and index bits 1–28. Kind 3 selects `e6fe8dc`, whose kind-3 branch uses the method-definition cache and the metadata method section at header `+0x30`. The two values decode to method indices 224104 and 223883, matching the exact retained declarations and registered method array. No resolver or callback was invoked on the device; this does not establish active Watch/Death forms or live subscription instances.

All 21 requested consumer GOT slots and resolved 32-byte code prefixes were captured, including the packet/typed consumer, event helpers, skill-slot lookup, left-time setter, timer helpers and widget callbacks. The portable proof is `public/reference/native-combat/skill-timer-method-registry.json`. It has no dependency on either downstream consumer proof, so those proofs may depend on it without a cycle.

All 118 used read receipts were paired and byte-identical; PID and every used mapping remained equal. Whole maps differ and both full map files are embedded in compressed form. The collector did not read the native root/frame or verify pause state. The isolated clone's restored snapshot is lifecycle provenance supplied by the parent task, not a frame observation in this capture. Sequential reads are not atomic. No target initialization, callbacks, hooks, UI, process writes, launches or restarts were performed by this collector.

Rebuild and verify offline:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_skill_timer_method_registry.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-skill-timer-method-registry.test.mjs
```

The three portable tests verify receipts, initializer operands/index arithmetic, MethodInfo/code pointers, exact metadata/registered-array joins, encoded references and all observed GOT targets. They require neither the external corpus nor an emulator. Consumer effects and UI timer semantics remain separate proofs.
