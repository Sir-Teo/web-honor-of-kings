# Tempest effect material repair

This append-only addendum fixes a visible defect in the first jungle loader: Tempest's two authored effect renderers became large white panels because the generic material discarded source vertexRGBA, ignored the additive tint and did not bind the second renderer's `_MainTex1`/`_MainTex2` shader inputs. Both pieces remain present. The sealed `jungle-assets.json` proof SHA `bd18c49f00b3578914d543f0275f2ebc287613d6da3e4a0b14849192bd117270`, all model manifests and all rigs are unchanged.

`public/reference/native-entities/jungle-effect-materials.json` and generated `src/native-jungle-effect-profile.ts` retain exact original shader identities/program GLSL, serialized material values/keywords and original indexed mesh vertexRGBA. `build_native_jungle_effect_materials.py` checks all 316/522 vertices against the sealed rig's reflected source positions before supplying RGBA; it does not invent a nearest-vertex mapping. Both source meshes include zero-alpha borders and intermediate alpha values.

The body remains the separate qualified unlit body material; the already-supported static shadow remains multiplicative. The two repaired pieces are:

| Source material | Exact shader | Browser source branch |
| --- | --- | --- |
| `27cfa35a15552179:-1794057019179164494` | `7f734b51cd46c2a5:8043390017854118909`, `S_Game_Effects/Additive` | Program10, `_DUMMY`/`_TINTCOLOR_ON`; original vertexRGBA, `_TintColor` including alpha0.2156862766, multiplier2, `_MainTex`, saturation/fade/VisualClarity. SrcAlpha/One RGB, preserve destination alpha (source RGB-only mask), ZWrite0/LEqual/CullOff. |
| `023d642d90c21382:-3423977281839859725` | `8e81cd1ddceae10b:-6828744275826868191`, `S_Game_Effects/Scroll2TexBend` | Program2, `_DUMMY`; original vertexRGBA, both texture samplers/UV transforms, scroll7/3, first texture red-channel UV bend0.15, `_Color` RGB0/alpha0.4705882370, multiplier2, saturation/VisualClarity/fade. Material-selected SrcAlpha/OneMinusSrcAlpha RGB, Zero/One alpha, ZWrite0/LEqual/CullOff. |

The exact source fragment program is adapted to the browser GLSL dialect without replacing its color/alpha arithmetic. Source vertex UV/color expressions are ported into Three's skinned vertex shader. Textures use the retained bindings and no automatic sRGB conversion; tone mapping is disabled on these branches. `NativeJungleAnimator.update` advances the material's chosen browser clock; clones rebuild the shader hooks with independent texture/uniform state.

The browser explicitly chooses the retained material keyword branch, excludes global cutoff/linear/FOW variants, uses `_Time.x=seconds/20`, `_UVTime=0`, `_SpecializedTAAMode=0`, serialized VisualClarity and disables the optional ColorMatrix transfer with element[3].w=0. Native active globals/property-block overrides, draw pass/program selection, mediump precision, TAA/fog and cross-family render queue ordering remain unobserved. These are not inferred native defaults. Source serialized pass program arrays are empty; decoded program keywords identify the conditional shader variant, not a captured native draw. The unused motion-vector program is retained in the source sidecar and is not treated as the visible color pass.

Tests verify every exact source reference remains present, restored zero/fractional alpha, source tint/multipliers, both samplers and scrolling/bending code, blend/depth/cull, cloned shader hooks and effect clock updates. They also pin the unchanged sealed proof. Native shader output parity under arbitrary runtime globals is not asserted. Browser GPU compilation and visual inspection are separate parent integration checks.

Reproduction:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_effect_materials.py
node --test tests/native-jungle.test.mjs
npx tsc --noEmit
```

The subsequent `jungle-effect-uniform-layout.json` receipt records a runtime type correction: source `hlslcc_mtx4x4g_ColorMatrix[4]` is a vec4 array and uploads as Float32Array16. A Three Matrix4 has the same number of values but is not a valid PureArrayUniform input. The regression exercises the actual Three WebGLUniforms FLOAT_VEC4 array upload, reproduces the old failure and checks the corrected16 floats. This changes no source formula or historical asset/material proof. It is the only declared array in the selected two fragment programs.
