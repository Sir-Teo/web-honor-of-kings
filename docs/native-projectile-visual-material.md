# Conditional Angela S1 particle material

`src/native-projectile-visual-material.ts` supplies an exact conditional material for the retained LOD4 fly particle. The factory itself does not create particles. A later prepared-card integration is described below. The generated source profile is `src/native-projectile-visual-profile.ts`; its proof is `public/reference/native-projectiles/angela-s1-material.json`.

The source shader uses dictionary-assisted segmented compression. The old generic `shaders/*.glsl.txt` export contains dictionary text and **must not be used as the selected variant**. `build_angela_s1_material_profile.py` decodes all16 records, checks segment extents/hashes and joins every parsed pass BlobIndex/KeywordIndices/parameter record. Subshader0/pass0/blob12/parameter4 has recorded keywords `_DUMMY` and `_TINTCOLOR_ON`. The LOD4 material saves Tint enabled; choosing this compiled variant also explicitly excludes `_CUTOFF_ON` and `_SGAME_VFX_LINEAR_COLOR_SPACE`. This is a conditional source profile, not an observed active GPU program.

Blob12 has no cutoff/discard and no exposure or manual color-transfer operation. It uses the prepared particle RGBA stream, `_MainTex`, saved TintColor/Multiplier, Saturation, FadeFactor, VisualClarity and AGE_AlphaFade. The fragment arithmetic remains byte-for-byte identical after removal of the GLSL version line and unsupported explicit-uniform-location interface macro. Vertex adaptation only binds caller-prepared attributes and reflects local X when explicitly requested. There is no Canvas tint, output-alpha replacement, Three color/tonemapping chunk, automatic material color conversion or guessed exposure.

The factory requires explicit `_Time` and `_UVTime` vectors. `_UVTime` is consumed by the program but absent from saved material properties and shader property defaults; this module does not guess zero. It does not infer Unity time units, absolute/frame clocks or AGE timing. Source saved material properties supply the other uniforms. The caller also chooses the retained one-mip Linear/Repeat/anisotropy1 sampler, image flip and encoded-RGB domain explicitly. The material owns a cloned NoColorSpace texture; the caller retains ownership of its input texture. This domain is a declared conditional input, not proof of the native particle's active GPU texture decoding.

Source state is preserved: Transparent queue3000, RGB SrcAlpha/OneMinusSrcAlpha, alpha Zero/One, Add operations, CullOff, depth writes off, LessEqual test and Keep stencil operations. Three DoubleSide plus transparency normally requests two draws; `forceSinglePass=true` retains this source pass's single cull-disabled draw. Queue3000 is retained as material metadata while caller rendering/sort scheduling remains separate.

Public APIs:

- `createNativeProjectileVisualMaterial(inputs)` authenticates exact blob12 SHA256 and the explicit pass/keyword/sampler contract. It binds source material values and returns a ShaderMaterial.
- `assertNativeProjectileVisualGeometry(geometry)` requires finite position xyz, `nativeParticleUV` xyzw and `nativeParticleColor` RGBA buffers with matching counts and valid indices. It does not generate a billboard or silently expand RGB to RGBA.
- `nativeProjectileMatricesFromThree(model, viewProjection, spaces)` applies the declared local/world X reflections once.
- `updateNativeProjectileVisualMaterial(material, matrices, globals)` updates shared typed uniform arrays and sets `uniformsNeedUpdate` for a caller-controlled per-draw callback.

Billboard/stretch/cutout construction, particle lifetime/bursts/randomness/gradients, root following, render sorting and GPU inspection remain separate. The default14200 track gate is independently qualified in `dimension-hero-admission.json`; it does not by itself prove LOD4 selection or particle simulation.

Regenerate after any asset-export change:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_angela_s1_visual.py
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_angela_s1_material_profile.py
```

Four focused factory tests cover exact variant rejection, unchanged fragment code, source render state/texture ownership, RGBA/UV contracts and per-draw reflected matrices. These are source/CPU checks, not a GPU visual-parity claim.

## Prepared GPU integration

`/?inspectProjectile=angela` authenticates the shader and texture and exposes explicit geometry, color, time, UV and background probes. It draws the source pass on a prepared square; it does not claim native particle simulation. The battlefield now uses `native-projectile-visual-layer.ts` to render each ordinary source S1 child on a camera-facing square with exact authored float size/RGBA. All five default fly tracks are admitted by the retained skin/dimension-hero evidence. The card window is200–900ms; cards are reused per live child and removed after that window or action departure.

The fixed practice choices are LOD4, encoded RGB texture, flipY true and zero `_Time`/`_UVTime`. Source emission, Color32/stream packing, stretched billboard mode1, eight-vertex cutout, child local transform attachment, native sorting and actual global/LOD selection remain unresolved. Both the inspector and live cast compile/draw without captured browser warnings/errors. A fountain regression exposed old rectangle culling before the visual track could enter; source S1 now follows its own action lifetime instead.

## Source byte-color integration

A subsequent source trace closes constant InitialModule color packing, white ColorModule multiplication, unchanged packed vertex writes and GLES normalized unsigned-byte4 fetch. The live cards now use `Uint8BufferAttribute([204,204,204,155],4,true)` per vertex through the generated packed-color profile. They no longer send authored float RGBA directly. The shader inspector remains an explicit white-float probe, not the live card profile. Initial source color packing is therefore superseded as a gap; active native draw/LOD, geometry/stretch/cutout, emission, time, attachment and other streams remain separate. See `native-particle-initial-color.md`.
