# Passive tutorial lighting and output state

The live tutorial main camera/world uses the same HIGH light inputs and Gamma output branch as the explicit reconstruction profile. This is now supported by selected CPU object relationships and field reads, rather than only packaged candidate defaults. Final GPU uniform contents were not read. [tutorial-state.json](../public/reference/native-lighting/tutorial-state.json) retains observations separately from source-predicted globals.

The captures cover `2026-10-28 03:35:38Z` through `03:48:51Z`, PID3236, after the separately reported patch7 tutorial update. Original source assets/code are from APK12.1.1.6. This does not imply all patched resources match the original package or that the tutorial configuration applies to every battle. Root operated the tutorial UI; this investigation performed only passive reads.

| Relationship | Observed identity |
|---|---|
| `RenderPipelineManager.currentPipeline` | `72f3523d20`, `Yarp.YARenderPipeline` |
| Current renderer bundle / camera | `7039b7ae40` / `70b0422e70` |
| CameraData / cached name / renderer | `703a2c4bd0` / `Main Camera` / `JuNeiRenderer`, enum6 |
| WorldData for the same Camera pointer/key−20904 | `71723d1e80` |
| World render-settings volume / settings | `703987ad70` / `7039b9ecc0` |
| Current CommonSetting / ExposureSetting | `7055200e80` / `703a389120` |

The current renderer dictionary and `SGameWorldDataManager` world dictionary are joined through the same Camera pointer and key, excluding the unrelated `Camera_Form`/UIRenderer bundle. The pipeline's material system is initialized and its frame ID advances from977004 to991959 between retained reads. The CameraData-specific volume override is null; the selected WorldData volume is non-null.

The live `CommonSetting` has ColorSpaceMode0 (Gamma) and ScreenPercentage1. The live `ExposureSetting` has Fixed mode0, ExposureValue0, and white LegacyExposureColor. With the unchanged source `MaterialSystem.SetupPerFrame` and exposure getter, these inputs predict `g_ExposureScale=(0,0,0,-1)` and `g_ColorMatrix=diag(1,1,1,-1)`. Those are deterministic setter results, not direct graphics-driver or shader-uniform observations.

The base `CustomLighting.mInstance` getter selects managed object `730b75fc80`. Its actual runtime type is the global derived `CustomLighting` from Scripts.Base, inheriting `UnityService.Rendering.Lighting.CustomLighting`. Its `m_light` proxy at offset2e8 is `Yarp.YALight71d3f0a330`, exactly equal to the selected main WorldData's `dominantLight` pointer. This associates the observed light with the selected tutorial world.

Observed hero-light fields are white heroEnvColor, heroEnvIntensity1, mainLightColor `(1,0.8750000596,0.6310000420,0)`, mainLightIntensity2.5 and heroMainLightMultiply0.5. Their native float32 setter formula predicts `_HeroMainLightColor=(1.25,1.0937501192,0.7887500525,0)`. All recovered hero-light input values match the authored HIGH source exactly. Property IDs are generated, auto-start lighting is enabled, and `_MainLightDirID` is1085 in this process.

The managed component's cached native pointer leads through GameObject/component storage to native Transform `7121c88c40`, hierarchy `7121cf8b40`, index1. Its live normalized quaternion is bit-for-bit equal to the [authored HIGH normalization fixture](../public/reference/native-lighting/main-light-direction.json). Its parent at index0 has identity quaternion and scale1; the light's own scale remains zero. The source rotation/forward getter therefore predicts `_MainLightDir=(0.8035510778,0.5622569919,0.1953790188,0)`. The pointer relationship, native transform records and endpoint reads are retained independently of the authored bytes.

Eleven relevant current IL2CPP code ranges were read and compared byte-for-byte with source, including pipeline/world getters, setting lookup, the per-frame output setter, exposure predicate, hero-light setter and direction setter. Earlier native Unity quaternion/getter arithmetic and field-offset proofs remain linked by SHA256. No shader-global getter or setter was invoked.

Snapshots are non-atomic and process-lifetime specific. Stable endpoint anchors cover the pipeline/camera bundle, selected volume, common/exposure inputs, light singleton, light fields and transform records. Per-draw property blocks, other writers, command-buffer scheduling and final GPU state remain separate concerns. This ledger admits selected tutorial inputs for this observation period, not universal native fidelity or general original6 battle selection.

Reproduce the ledger from retained reads:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_tutorial_lighting_evidence.py
node --test tests/native-tutorial-lighting.test.mjs
```

No app or renderer code is changed by this evidence task.
