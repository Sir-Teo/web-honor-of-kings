# Conditional native body shader inspection

The route `/?inspectBody=arthur` loads the exact retained plain Hero_Battle_LOD2 body pass1/program6. Arthur, Angela and Hou Yi share this source shader but retain independent material properties, textures and weighted rigs. The source shader/program policy and program bytes are SHA-bound before material construction. GPU inspection is independent of native battle pass/variant selection.

`src/native-hero-body-material.ts` preserves the fragment arithmetic verbatim apart from WebGL interface declarations. The recovered program performs its own encoded-color polynomial decode and output curve, so the texture clone uses NoColorSpace and no Three output/tonemapping chunks are added. The retained one-mip Bilinear/Repeat sampler is explicit, including the image flip convention. `_LightTex` is not sampled by this source program.

Three weighted skinning runs before the captured source vertex body. Both the three original rig exports and additional roster envelopes use reflected-X positions/normals; native local X is restored before the source height-shaping expression. The explicit local/world reflection bridge supplies native object, view and view-projection matrices, updated per mesh draw as the camera/animation changes. Matrix uniforms retain the source vec4[4] column arrays. CPU/source fixtures independently validate raw source positions/normals, skinning, clip-space equivalence, source hashes and required-input rejection.

The inspector supplies authored HIGH environment/main-light colors from the source lighting policy. The default direction is the decoded authored HIGH light `(0.8035510778,0.5622569919,0.1953790188)` in native Unity world coordinates. Visible alternative probes are `(0,1,0)` and `(0,0,1)`. Output probes use the proved source reset/Gamma sentinel−1, Linear1 or LinearJuNeiHDD3. Only the consumed mode sentinels change for the latter two probes; these are not claimed as full active camera global matrices. The program only reads their `.w` for this branch. The source reset vector/matrix and mode map are generated in `src/native-body-output-profile.ts`.

Browser GPU checks rendered Arthur’s run, Angela’s Spell3_2 and Hou Yi’s Atk1. All three drew without captured WebGL warnings/errors. The output curve and half-linear probe visibly select different source branches. Saved captures are under `/Users/teodev/Developer/hok-reference/browser-proof/native-body-*.png`.

These checks establish compilation, binding and rendered inspection under the declared inputs. Active lighting direction, quality, global keywords, pipeline pass execution, dynamic property blocks, outline, postprocessing and paired native pixel equality remain separate. The practice renderer now uses an explicit fixed reconstruction profile: authored HIGH hero lights/direction, reset/Gamma output, and plain IBL-only/no-effect body. This is a selected browser profile, not an observed native battle configuration. It does not use the inspector’s arbitrary directional/output probes.


## Practice integration

`src/native-practice-body.ts` loads the SHA-bound policy/program once and applies source material values to each of the three hero prototypes. The shader owns a cloned encoded sampler texture; the former diffuse material/texture are released. A failed load clears its promise so a later match can retry. Successful loading stays cached.

SkeletonUtils actor clones intentionally share prototype materials. Each clone receives its own draw callback, which uploads that mesh’s current object/view/projection matrices and marks uniforms for upload before every draw. This prevents the previous actor’s matrices from leaking into another instance of the same hero. The regression test uses two cloned actual Arthur rigs and redraws the first after the second, then changes the camera. A separate fixture verifies recovery after a transient503 while preserving successful caching.

The native battlefield applies the ordinary source body to heroes; minion and other material paths remain separate. Browser verification rendered Arthur in practice, moved him through a facing/camera change, and captured no warnings/errors. Source outline and active pipeline/volume/effect selection are still incomplete.
