# Conditional Angela S1 LOD4 local particle state

`src/native-angela-s1-local-particle.ts` replaces a prepared zero-position/negative-Z-velocity input with a narrowly admitted source calculation. It does not implement a particle scheduler or connect the effect to Game. Its immutable dependency is `/reference/native-projectiles/angela-s1-local-particle.json`, SHA256 `8b619e5d9b62dbb1f63945ed17df48ea8e8543817305ea8c6cef234a944be14a`.

The selected retained particle is `55debcd1e775fd87:-5160307832499739303` in explicit `_LOD4`. Its enabled modules are Initial, **Shape**, Emission and Color. The shape is enabled type5, with zero scale/position/rotation and zero random-direction/spherical/random-position amounts. It must not be described as shape-disabled. Initial constants are lifetime2, speed−.009999999776482582, size.8500000238418579, rotation0 and gravity0, with size3D/rotation3D false. Source AGE scalar-stage inputs are required unchanged by the caller. Max particles1; duration.10000000149011612; looping true; prewarm false; start delay0; one certain count1 burst at0 and both continuous rates0.

The native ordinary update calls the emission kernel `15f6228`. For a fresh interval0→positive dt≤duration, the original host-executed kernel returns burst1, continuous0 and emission-state float3 `[1,0,1]`. Allocator `15a394c` passes that exact state's pointer to initializer `15b20ac`. Its stack+8 is the **continuous count0**, not a pointer. The original generic S3 zero-time fixture used a pointer there; this fixture corrects the actual ordinary caller stack. That old zero-time setup must not be extended to a positive-time result unchanged.

Initializer `15b2c38` takes the enabled-shape branch `1a05d80`; type5 selects `1a099f0`. Zero scale produces no positional offset. Source normalization helper `1a14e08` uses +Z for zero direction. The constant-speed stage then multiplies this by−.01, producing velocity `(-0,-0,-.009999999776482582)`. The shape RNG still advances; this helper does not reconstruct its future state. Fixtures execute all native shape code, rather than replace it with an assumed direction.

The continuous-count0 birth branch chooses the burst fraction1, giving elapsed birth age dt. For raw simulation-space0, the allocator supplies identity as the initial-position matrix and inherited-emitter compensation is zero. The first update therefore returns local position `(0,0,float32(speed*dt))`, reciprocal lifetime.5, normalized age `float32(float32(dt*100)*.5)`. Complete original ARM64 initializer fixtures cover .00001/.016/.066/.1 seconds and compare all output Float32 values. The fixture enables an optional padded axis buffer for safe native SIMD storage; it does not admit an actual live axis-buffer allocation, packed color lifecycle, or a simulation-wide state.

Existing-particle ordinary integration runs `15af6d0` after the pre-motion module stage. With explicit flag7e0=false, external velocity0 and motion overrides disabled, the position kernel uses separate FADD(velocity,external), FMUL(dt), FADD(position). The age kernel uses FMLA with reciprocal lifetime.5 and a raw ring-buffer0 clamp100.00000762939453. The helper accepts only prior age0..100; it stops before retirement/compaction/post-module processing. It cannot determine whether a particle survives the next frame. Independent host fixtures include nonzero positions, sequential first-update state, and the age clamp.

Attachment is current-emitter based under these source conditions. Wrapper `159f584..159f6b0` builds the transform cache before ordinary update. Selector `159dac8` returns0 for the selected raw0/type5 route; that selector must not be equated to an enum globally, since other raw values can also produce0. ScalingMode2 supplies unit cached particle scale154. Render setup `15e9044..9074` chooses current runtime cache3c for raw0, while raw1 chooses identity. Thus the returned particle position should be fed through the **current** source emitter/cache path, not a frozen birth matrix. The current emitter pose, camera geometry and source timestep remain explicit caller inputs.

Native named getters are bound through the second icall registration array (`1846c3c`, names `1c1dbf0`, callbacks `1c1f638`, count841). MainModule simulationSpace/scalingMode/ringBufferMode read shared properties48/4c/54 respectively; Shape enabled/type/position/rotation/scale read the retained shape offsets. This is separate from the first3850-entry icall array.

Reproduce with task-local Python:

```
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_angela_s1_local_particle.py
node --test tests/native-angela-s1-local-particle.test.mjs
npx tsc --noEmit
```

The generator checks exact authored fields, hashes source instruction ranges and executes the original retained Unity code only in host Unicorn. There are no game calls, process writes, UI input, screenshot fitting, clock selection, pooled-reuse admission, lifecycle completion, active-LOD claim or GPU state observation.
