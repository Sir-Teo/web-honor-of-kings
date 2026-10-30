# Exact practice hero body shader source

All three retained practice body materials (Angela142, Arthur166 and Hou Yi169) resolve to the same actual shader file6DA128789FA09866, pathID8511883054250907143, sourceSHA9F5D9A6C41BD1B119336CEE7354DB8DDBEFE9C4C9EED4A532FB29CD8A5774A4F: `S_Game_Hero/Hero_Battle_LOD2`. The complete source policy is [practice-body-shader-policy.json](../public/reference/native-roster/practice-body-shader-policy.json).

The shader has one serialized subshader, LOD200, platform9 and two passes. Pass0 is GEOOUTLINE: front-face culling, alpha blend and no depth write. Pass1 is the opaque body: One/Zero blend, back-face culling, depth write and LEqual depth test. Its fallback is Hidden/YARPErrorShader. This is source structure; native ShaderRepace routing, actual pass execution, quality/maxLOD and runtime disabled-pass state are not established by the material alone.

The prior flat export decoded only the dictionary blob. The actual shader tail contains three nested segment arrays and a second984-byte compressed blob. LZ4 decoding with the15496-byte first blob as the dictionary reconstructs12 bounded segments. Segment0 is an exact124-byte table: count10 followed by offset/length/segment triples. Every pass BlobIndex and parameter BlobIndex resolves within its declared segment. Program keywords agree exactly with serialized KeywordIndices. Five GLSL programs and five raw reflection records are now exported separately; old exports are untouched.

| Pass | Program blob | Keywords | Parameter blob |
|---|---:|---|---:|
|0 outline|1|empty|0|
|1 body|6|empty|2|
|1 body|7|_USE_VOLUMETRIC_LIGHTMAP|3|
|1 body|8|_EFFECT_TEX_ON|4|
|1 body|9|both|5|

The exact files are under `public/assets/native/heroes/shader-programs/`. Each program contains its source VERTEX/FRAGMENT sections, uniform declarations and native transfer formulas. Segments, dictionary, patch blob, records and code all have hashes in the policy. Eight-byte record trailers are preserved as raw words; their meaning is not inferred just from bit patterns. Raw reflection records stay source bytes, without fabricated default values.

The empty-keyword body program6 requires native object-space POSITION0, NORMAL0 and UV0, plus object/world/view/projection matrices. It samples only `_MainTex`. Although every material also binds `_LightTex`, none of the five recovered GLSL programs samples it. A port must not invent lightmap sampling based on that binding. Exact material overrides, shader property defaults, texture PPtrs, texture format/color-space values, filtering, wrapping, mip count and streaming flags are retained. The bound source textures use serialized filter1 and wrap0; the existing metadata enum policy binds these to Bilinear and Repeat.

Six additional globals are required by the plain body program: `_MainLightDir`, `_HeroEnvColor`, `_HeroEvnIntensity`, `_HeroMainLightColor`, `g_ExposureScale` and `g_ColorMatrix`. The source HIGH artist and native setter formulas supply authored hero-lighting values through the existing [lighting policy](../public/reference/native-lighting/config.json). They do not establish selected battle globals. Exposure and ColorMatrix select visibly different output branches. The GLSL explicitly decodes sampled color with its polynomial and applies the native output curve; automatic sRGB handling must not silently duplicate that transfer. Vertex height shaping uses native local position.x, so coordinate/rig adaptation is also material to a port.

The VLM variants additionally require a3D texture and transforms whose runtime data/assignment remain unresolved. Empty serialized material keyword arrays do not prove global keywords are off. The named `_NOISE_TEX_ON` keyword is retained in the shader keyword table, but no recovered program record has that keyword; no selection behavior for it is invented.

An exact conditional reference port can use these programs with explicit pass, variant and global inputs. An unambiguous active practice pass is not admitted yet. Required evidence is the actual pipeline pass route/quality selection, selected global keyword state and six runtime global values. The native dictionary-decoder call itself has not yet been independently traced; the exported decoding is supported by complete bounds, segment-table references, exact keyword agreement and full program/trailer consumption.

Reproduce:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_hero_body_shader_policy.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-practice-body-shader.test.mjs
```

No app, renderer, existing shader file, material asset or shared model schema was changed. No network acquisition or target execution was needed.

## Conditional reference material

`src/native-hero-body-material.ts` ports only explicitly selected pass1/program6. The asynchronous factory verifies the complete source GLSL SHA256 before adaptation and requires every consumed material value, all six global values, native object/view/view-projection matrices, texture sampler policy, image flip and local coordinate convention. Unsupported program IDs, absent values and unsupported sampler states fail closed. It does not choose active native state or integrate into a loader, viewer or game.

The fragment arithmetic is the captured text verbatim. Adaptations remove stage/version wrappers, disable unavailable explicit-uniform-location macros for WebGL name binding, and prepend Three weighted skinning to the vertex shader. No Three tone/output-color shader chunks are added. The texture is cloned, uses encoded RGB/NoColorSpace with the required single-mip sampler, and is recorded in nativeExtraTextures for ownership/disposal. The caller retains its input texture. Matrix uniform columns are snapshots in Float32Array uniforms and must be updated explicitly when object/camera matrices change.

Both existing three-hero rigs and full-roster envelopes use reflected-X geometry, normals, TRS and conjugated bind poses. The factory runs Three skinning in that exported convention, then unreflects local position and normal before the captured shader, preserving native local-X height shaping. The explicit matrix bridge uses NativeM=Cworld*ThreeM*Clocal, NativeV=ThreeV*Cworld and NativeVP=Projection*ThreeV*Cworld. Local and world conventions are caller choices; this helper makes no claim that an inspection camera matches the native battle camera.

Actual packed source vertices for all three practice rigs independently validate the X reflection. Full-roster hero105 mesh939BEBFB21D44E94:4614344448679332642, SHA034EB1C1DCBB3C550562F64255A87AD6419230BD15E8DB81416ED8C81EA51028, was independently decoded with the packaged MeshHandler: all632 positions match reflected export within4.958e-9, normals within4.999e-10. Source-backed representative values are retained in the test. CPU tests also cover reflected/unreflected local/world combinations, animated weighted position/normal transforms, exact fragment retention, source hashes, sampler/render state and rejection paths. GPU compilation and visual inspection belong to the parent CUA inspection route; CPU checks alone do not establish a successful draw or native visual parity.

The separate `src/native-hero-outline-material.ts` factory ports exact outline pass0/program1 with SHA verification. It requires native object/world and view/projection matrices, ColorMatrix, OutlineColor, OutlineSize and local reflection convention. There are no samplers in this program. Three weighted skinning runs before unreflection, then the captured vertex function normalizes the resulting native object-space normal and extrudes by OutlineSize*0.0399999991 before object/world projection. The fragment copies the computed color unchanged. A positive ColorMatrix.m33 selects squared outline RGB and alpha1-(1-a)^2; nonpositive selects the original RGBA.

The outline material preserves front-face culling (Three BackSide), SrcAlpha/OneMinusSrcAlpha for both RGB and alpha, Add blending, allRGBA writes, LEqual depth test, no depth write, no polygon offset, no alpha-to-coverage, and Always/Keep stencil state. It remains in the source Geometry/Opaque sorting category despite explicit blending. The caller must schedule its separate source Vertex-pass draw after the body; the factory does not infer pass activation, renderer membership or execution order. Five CPU/source tests validate complete source arithmetic retention, exact render state, weighted reflected skinning/extrusion, color branches and rejection paths. GPU/visual verification remains with the parent CUA route. The body factory and source policy were not modified.
