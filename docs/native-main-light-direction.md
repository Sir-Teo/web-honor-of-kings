# Authored HIGH main light direction

The selected HIGH artist source gives `_MainLightDir = (0.8035510778427124, 0.5622569918632507, 0.19537901878356934, 0)` in native Unity world coordinates. This is a reconstruction input derived from that authored object, not an observed selected battle global. [main-light-direction.json](../public/reference/native-lighting/main-light-direction.json) retains the exact DOM hierarchy, code, native icall association, source hashes, passive read receipts and isolated ARM64 arithmetic fixtures.

The source object is `Artist/Directional Light`, and its `CustomLighting` component belongs to that same object. The authored root has `R1=(0,0,0,1000000)` and `S=(1000,1000,1000)`. The light has `R1=(270763,724139,-522616,-359421)` and no legacy `R` attribute. Both ancestor and target DOM offsets/raw bytes are retained and checked against the original payload.

`GameSerializer.DeserializeObject` tries `R` first. When absent, it gets `R1`, calls `UnityBasetypeSerializer.BytesToQuaternionHighPrecision`, and passes the result to `UnityEngine.Transform.set_rotation`. This is **world rotation**. `StreamSceneLoader.CreateGameObjectSelf` sets the parent before calling the deserializer. Multiplying these R1 values by ancestor quaternions again would apply parent rotation twice. The selected authored Artist root is world identity, so its native inverse-parent and getter-composition steps preserve the resulting normalized quaternion.

The fixed decoder reads four signed32-bit values in x/y/z/w order from offsets0/4/8/12. `ReadInt` reaches `BinDomBitConverter.ToInt32`, whose normal branch directly loads a32-bit word from the byte-array data. On this ARM64 little-endian target, those are the retained little-endian integers. Each is converted to float32 and multiplied by float32 bits `0x358637bd`, approximately `1e-6`. This yields:

```
(0.27076300978660583, 0.7241389751434326,
 -0.5226159691810608, -0.3594209849834442)
```

A different newer `UnityService.TransformSerializerPolicy` uses `LP`/`lr` attributes and sets local rotation. Its code is not the P/R1 DOM decoder and is not substituted for this source path.

The native Unity world setter normalizes the quaternion. This was established from the `UnityEngine.CoreModule` native icall registration loop at `1844bec`: it walks3,850 names and functions in parallel. The exact `UnityEngine.Transform::set_rotation_Injected` name is index2,850, pairing name cell `1c089d8` with function cell `1c10228`, target `9c7ab0`. That wrapper reaches `f8a23c`. After inverse-parent rotation conversion, the code squares the quaternion components, sums them, performs square root/division, and chooses identity for sufficiently small norm. The normalized authored quaternion is:

```
(0.27076292037963867, 0.7241387367248535,
 -0.5226157903671265, -0.35942086577415466)
```

`Transform.get_forward` obtains world rotation and calls the actual `Quaternion.op_Multiply` with the stored `Vector3.forward` constant. `CustomLighting.SetLighting` negates all three returned components and uses w0 in `Shader.SetGlobalVector`. Its `_MainLightDirID` field at offset290 is bound independently: `ShaderPropertyToID` resolves exact metadata literal67750, `_MainLightDir`, then stores `Shader.PropertyToID`'s result at that offset. The light's own serialized scale is zero; this rotation/forward getter does not use its own scale, so multiplying direction by that scale would be incorrect.

The numerical fixture executes retained ARM64 fragments in host Unicorn: fixed scalar decoding, inverse-parent conversion, quaternion normalization, native world-rotation getter composition, and quaternion/vector multiplication. The synthetic hierarchy uses the exact authored Artist identity quaternion and scale1. Authored, identity and zero-quaternion cases are retained. FPCR0 is explicit for the host fixture; target FPCR was not observed. Sixteen bounded code ranges from IL2CPP and Unity were passively verified byte-for-byte against retained source libraries. No target function, shader-global getter or native setter was invoked. The native setter's icall cache remained zero at the legal screen, so the native-name association is source registration evidence rather than an observed setter call.

[`NATIVE_HERO_LIGHT_DIRECTION_PROFILE`](../src/native-hero-light-direction-profile.ts) exposes `authoredHigh.mainLightDir`, `authoredHigh.mainLightDirVector4`, Unity coordinate labeling, the proof URL/SHA256 and the selected-world qualification. Consumers can choose this authored HIGH reconstruction profile explicitly. Selection of this artist/world, later transform changes, lighting overrides, selected shader pass and final active battle globals remain separate gaps.

Reproduce:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_light_direction_evidence.py
node --test tests/native-main-light-direction.test.mjs
```

The optional `--capture-missing` flag performs only bounded passive code reads from the explicit selected package/PID. Existing snapshots retain timestamps and are not atomic. This work adds proof, tests and a generated data module; no existing app or renderer code changes are included.
