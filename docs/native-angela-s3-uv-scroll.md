# Angela S3 conditional UV scroll consumer

The retained LOD4 beam component `3b588b958961f619:-2528505673978110860` has one ordered ten-field match across the captured IL2CPP metadata: global-namespace `NcUvAnimation` (typedef12519). Its inherited serialized fields match `NcEffectAniBehaviour` and `NcEffectBehaviour`; the parent chain reaches `UnityEngine.MonoBehaviour`. Registered field offsets and source/live-equal code corroborate the layout.

The referenced MonoScript `d4365a58860092e5:-4742906455831237235` is still absent. This closes a conditional structural match, not the direct MonoScript GUID-to-class identity or an actual live effect instance. The proof preserves both gaps.

For the authored `smooth=false`, `fixedTileSize=false`, `repeat=true` branch, `CustomUpdate` (`0x7eb4c78`) obtains `NcTimerTool.GetDeltaTime`, multiplies it by each speed, and adds the result to the current offsets with separate float32 operations. The PLT relocation at `0xe862bf0` names `fmodf`; the remainder divisor is 1. Negative results remain negative. `StaticShaderIDVars._MainTex` has registered static offset `0x3e4`, which the update uses for `Material.HasProperty` and `SetTextureOffset`.

`CustomStart` calls `OnCreate/CreateMaterial`, then `OnGet`. `CreateMaterial` sets main-texture scale from the tiling fields; `OnGet` computes end/repeat offsets and starts the timer without assigning the current offset fields. `OnRecycle` clears only its gotten flag. These facts do not establish the native reset/reuse schedule or browser time origin. Material creation depends on renderer/material availability and omitted duplicate-material state, so the helper does not create or select a material.

`src/native-angela-s3-uv-scroll.ts` requires explicit current offsets and resolved native timer delta. It provides only the conditional scalar branch, after caller admission of the structural class/material route. It does not start a timer, reset offsets, simulate particles, update Game, or assert the effect is active.

Reproduce with the task-local Python environment running `tools/extraction/build_angela_s3_uv_scroll.py`. The generator scans the complete metadata, checks source fields, registered offsets, code capture hashes/source equality, and the ELF import. Proof: `public/reference/native-projectiles/angela-s3-uv-scroll.json`. Existing prepared-mesh/visual manifests remain unchanged.
