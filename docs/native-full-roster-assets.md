# Additional default roster assets

The exact retained ActorInfo / ArtPrefabLOD slot 4 joins now provide 18 additional model exports at `/assets/native/full-roster/index.json`. Existing Angela, Arthur and Hou Yi assets and their paths are preserved. This adds asset inspection data, not hero kits, skins, live roster availability or native shader/runtime parity.

The 18 source IDs are 105,106,109,110,112,114,117,118,123,129,152,153,167,174,184,193,537,538. Together they contain 24 separate skinned renderers and 17 static renderers,16,645 vertices and 17,276 triangles,66 exported texture PNGs and 296 decoded referenced clips. Aliases remain explicit: these 18 models serve 26 config IDs; together with the existing three models,21 distinct roots serve 31 rows. A shared ActorInfo/model does not imply identical skill/stat behavior. Selected source bindings include slot 4; Liu Shan’s same model is also referenced from slot 3, and some alias config rows reference a retained model from other slots.

`public/reference/native-roster/full-inventory.json` and `model-availability.json` bind exact source keys and objects. The full export manifest retains source materials, shader pointers, initial renderer flags, source clip records and 296 raw clip JSONs. The compact `index.json` points to one `.model.json` envelope per model, with lazy clip/texture URLs and SHA256 hashes. The directory is approximately 165 MiB; clips are individually addressable and must not be eagerly loaded as one browser bundle.

## Shared model envelope

Each envelope contains `nodes`, `rootNode`, `renderers`, `clips`, `coordinates`, `source` and `limits`. Node identity is the exact `(fileKey,pathId)` pair. Node position/quaternion/scale and parent indexes use the same reflected-X convention as the existing source rigs. One shared hierarchy contains all renderers; body, weapons and auxiliary meshes are not flattened into one geometry or duplicated as multiple full characters.

`nodes[].active` comes from the exact Transform→GameObject PPtr and `m_IsActive`. `sourceGameObject` retains that object identity, file SHA and raw flag. The source Garuda wing and Kaizer suit children are initially inactive. `renderers[].enabled` comes from native `m_Enabled`. An inspector must respect both local flags and ancestor visibility. Unsupported animation property tracks must not be translated into guessed activation commands.

Each skinned renderer retains its own `meshNode`, ordered `bones` (indexes into shared nodes), `rootBone`, `bindPoses`, `skinIndices`, `skinWeights`, geometry and submesh/material groups. Static renderers retain their exact `meshNode` and geometry. `submeshes` retain original source metadata plus browser index start/count and material slot. Materials retain native saved floats/colors/ints, Shader PPtr and explicit texture-slot scale/offset/PNG/source stream bindings.

`normals:null` or `colors:null` means the source channel is absent, not a generated fallback. Forty of 41 renderer meshes have no native color channel. The source envelope does not fabricate vertex colors, normals or UVs. The later engine proof in `native-vertex-color-defaults.md` establishes ordinary missing requested COLOR0 as white, separately qualified for runtime stream overrides and backend selection.

Source weights, bind poses and local transforms are preserved without normalization or rest correction. Weights and indices are checked against source vertices and bone lists. Bind-pose counts, root-bone membership, full child/parent links and renderer ownership are validated. Several source saved poses have large nonidentity rest-skin residuals, up to 5.74754 model units of weighted vertex displacement; exact values remain per renderer. These residuals are not silently repaired or attributed to a guessed cause.

## Clips and binding limits

Every clip retains the exact source Animation/Animator owner, owner GameObject, Transform identity, shared `rootNode` and referenced controller/Avatar where present. Relative paths are validated below that owner, including the empty root path. There are 296 decoded clip references;205 have complete Transform binding to the retained hierarchy. Other clips retain unmatched native LOD paths or unresolved hash tracks explicitly. Forty-four clips contain unsupported property tracks. Successfully decoding channel values does not prove complete native playback or runtime controller selection.

The decoder reuses the existing streamed polynomial, constant and optimized dense semantics. Its bounded extensions preserve generic non-Transform float channels as opaque class/attribute hashes with one-scalar width. PPtr/int/SerializeReference/script property layouts remain rejected. Scalar binding coverage and curve metadata extents must match exactly. This recovers Devara’s class 137/custom 22 channels without assigning guessed property names or actions.

Two optimized clips have an extra zero 16-bit word at an exact frame-bit boundary: Kaizer Atk 2 (42 frames) and Ying Run_Rest (62 frames). The extension admits this layout only when every extra word is zero and every frame’s declared packed components is fully consumed. A nonzero extra word fails closed. No source word is modified in the raw retained JSON.

Path hashing is independently validated against 166 exact `(hash,path)` entries from retained native Avatar m_TOS tables. All match CRC32 over the exact UTF-8 path. Missing hash entries may be joined only to collision-free full 32 hashes of actual paths below the source owner. No fuzzy suffix matching, bone substitution or retargeting is performed. Avatar-authored path strings retain precedence; paths for omitted LOD bones remain unbound.

## Shader state and exact static program

Every material Shader PPtr resolves to a retained Shader object. The envelope includes exact source SHA, shader name, property definitions, all subshaders/passes/tags and raw serialized pass states. No active platform, LOD, keyword or primary-pass selection is inferred for multipass body shaders. The generic body viewer remains a diffuse inspection, not a port of Hero_Battle/BodyLightTex lighting.

All 17 static renderers reference the same single-pass `S_Game_SceneCommon/Alpha_Multiply` shader. Its serialized first render target has srcBlend 0, destBlend 3, srcBlendAlpha 0, destBlendAlpha 3, blendOp 0, colorMask 14, zWrite 0, zTest 4 and culling 2. The exact OpenGL ES source is retained at `/assets/native/full-roster/shaders/90c06b5002568f3e-9.glsl.txt`; shader source file/blob/text hashes remain in `shaders/manifest.json` and each envelope links the text SHA.

The vertex program projects world X/Z onto material `_GroundLevel` (source value 0.1), transforms UV by `_MainTex_ST`, computes `h=min(abs(worldY-ground)*0.25,1)`, varying RGB=`(1+h)*in_COLOR0.rgb` and varying W=`0.6*h`. Fragment RGB is `clamp(max(varyingW,varyingRGB)*texture(_MainTex,uv).rgb,0,1)`; fragment alpha is texture alpha. This is not ordinary alpha-particle blending or a plain RGBA multiply material. The later engine proof in `native-vertex-color-defaults.md` closes the ordinary missing COLOR0 default as white. Source gamma/texture sampling/Three output conversion and active runtime overrides remain separate. `shadow-policy.json` provides the exact formula, blend, ordinary default and sampler evidence for a bounded port; the source envelope retains absent colors as null.

## Reproduce and validate

Use the existing task-local extraction Python environment:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_full_roster.py --reference /Users/teodev/Developer/hok-reference
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_shaders.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/full-roster-alpha-material-map.json public/assets/native/full-roster/shaders
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/package_native_roster_models.py --reference /Users/teodev/Developer/hok-reference
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/test_native_roster_clip.py
node --test tests/native-full-roster.test.mjs tests/native-full-roster-skinning.test.mjs
```

The source Alpha material-map JSON points to the first exact static material’s native Shader PPtr; it was generated from the full export manifest, without a shader-name guess. All acquisition remains local to APK 12.1.1.6 source files. No remote fetch, target invocation, shared REA target change or gameplay/renderer integration edit was performed by this export task.

Validation includes four source-envelope tests, three source-decoder fixture tests and 18 per-model Three/native formula tests. Every vertex of all 24 skinned renderers is compared against the native weighted world-bone×bind-pose formula under actor translation/rotation/nonuniform scale and a shared-bone pose change. Static vertices are independently compared to exact source ancestor TRS composition. These tests exercise data/coordinate consistency, not shader or runtime animation parity.


## Browser integration

`/?inspectNative=hero-105` opens the additional roster viewer. The selector covers all18 model roots; model and individual animation files load lazily. One shared hierarchy supplies all body/weapon/shadow renderers. Exact `(fileKey,pathId)` Animation-owner identity is checked before binding clips. Saved transforms, source active flags and nonidentity rest residuals remain intact.

The viewer admits189 Transform-only clips and13 Sun Bin clips with a separately proved absent-target no-op for this exact retained prefab. These13 are marked `prefab-only`; they do not establish the absence of dynamically created native effects. Devara’s three property-incomplete clips remain disabled. All205 Transform-bound clips are independently tested for exact owner/path binding; that test does not grant playback admission to unsupported properties.

The17 static shadow materials now use `src/native-shadow-material.ts`, bound by exact model/material/texture identity to `shadow-policy.json`. The port applies the source ground projection, white missing-COLOR0 default, Gamma sampling and Zero/SrcColor RGB blending while preserving destination alpha. Body lighting, outline, translucent passes, native controller transitions and active rendering overrides remain open.

Browser captures under `/Users/teodev/Developer/hok-reference/browser-proof/` show Lian Po, Kaizer and the Sun Bin qualified idle preview. These are browser checks against source data, without a paired native battle capture. The three existing practice kits remain the only playable kits.
