# Ordinary body shader global initialization

The two previously unbound body globals now have source-backed reset values and ordinary setter formulas. Their final selected battle values remain unobserved. Evidence is retained in [shader-globals.json](../public/reference/native-lighting/shader-globals.json); typed serialized settings are in [render-setting-candidates.json](../public/reference/native-lighting/render-setting-candidates.json).

`MaterialSystem.ResetGlobalConstants` (RVA `c600cac`, direct Shader API) and its command-buffer overload (`c600f64`) set `g_ExposureScale = (0,0,0,-1)` and `g_ColorMatrix = diag(1,1,1,-1)`. The matrix starts from the retained `Matrix4x4` identity value and the code explicitly replaces `m33` with `-1`. Runtime class-cell names, registered static field offsets, initialized string literals and the `PropertyToID` call/store instructions bind these to the exact shader names. `MaterialSystem.g_ExposureScale` is static offset `6c`; `ShaderIDVars.g_ColorMatrix` is `27c`. They belong to different classes.

`YARenderPipeline.RenderInternal` calls the command-buffer reset at `c550e70`. The ordinary `JuNeiRenderer.OnRender` path calls `MaterialSystem.SetupPerFrame` at `c62f108`. These callers are source paths, not observed battle execution. Twenty-seven bounded code ranges were passively read from the selected process and compared byte-for-byte with the retained IL2CPP library; all match. No native function or shader-global getter was invoked.

The later setters choose their output mode from `Yarp.CommonSetting.ColorSpaceMode`, offset `30`, and `CameraData.m_renderer`, offset `11c`:

| Common setting | Renderer | Mode written to both globals' `.w` |
|---|---|---:|
| Gamma (`0`) | any | `-1` |
| Linear (`1`) | `JuNeiHDD` (`2`) | `3` |
| Linear (`1`) | other | `1` |

The code branches on zero versus nonzero for colorspace; the table names are exact metadata enum members. This setting is separate from the project's `PlayerSettings.m_ActiveColorSpace`. No source installation chain equating those settings is claimed. Ordinary `JuNei` itself has enum value `6`; the meaning of `JuNeiHDD` and the selected renderer are not inferred from the shader filename.

`ExposureSetting.GetExposureScale` returns `1` while its auto-exposure predicate is enabled; otherwise it calls `exp2f(ExposureValue)`. The PLT instruction and ELF relocation at `e863c48` bind that function exactly. Thus `ExposureValue` is an exponential exposure adjustment, with zero yielding scale one, rather than a direct brightness multiplier. `SetupPerFrame` computes exposure RGB as `LegacyExposureColor.rgb * scale - 1`; `SetupExposure` also multiplies by its incoming pre-exposure argument before the subtraction. The vector's RGB components encode an offset from one, while `.w` is the mode sentinel.

The color matrix is `HDRLinearColorEncode(mode) * ColorMatrix.Brightness(exposedColor)`, after which `m33` is replaced with the mode. The HDR helper uses identity when mode is at most one and a half-brightness RGB matrix above one. These formulas explain the setters, but the plain body program6 only reads `g_ColorMatrix[3].w` and `g_ExposureScale.w`. It does not multiply RGB through the matrix or use exposure RGB. Reset/Gamma `-1` selects the shader's explicit output curve; mode `1` selects uncurved RGB, and mode `3` selects half RGB.

The `CommonSetting` constructor writes `ScreenPercentage=1` and does not assign `ColorSpaceMode`. The `ExposureSetting` constructor writes white legacy/background colors and does not assign `ExposureValue` or `Mode`. Fresh managed zero initialization would therefore produce Gamma, fixed exposure and EV0; serialized values and subsequent setters can replace them. Typed packaged discovery found six `CommonSetting` components, all Gamma0, and seven `ExposureSetting` components, all Fixed0/EV0/white. Exact owner GameObject PPtrs resolve to `RenderSettings Volume`; all those candidate components have `activate=0`. Their resource association with the selected BattlePVP_16 world is not established. The existing selected HIGH artist DOM contains no typed CommonSetting/ExposureSetting node.

The lazy fallback is source-bound separately from those serialized candidates. `WorldData.get_renderSettingsVolume` (`c5fa8c8`) obtains a temporary volume when its cached object is absent/dead and disables the GameObject. `get_renderSetting` returns that volume's settings. `YARenderSettings.GetSetting(Type)` (`c55b018`) checks its component cache, gets the requested component from its owner GameObject, or adds it when absent. The generic MethodSpec records bind `get_Common` to `CommonSetting` and `get_exposureSetting` to `ExposureSetting`; their encoded usage cells were not force-initialized. `get_DefaultSettingsVolume` lazily gets a separate temporary volume, while `YARenderSettings.Reset` copies existing settings from that default via `BaseRenderSetting.Interp` at weight one. Newly added components therefore have the constructor/zero defaults without relying on the inactive serialized candidates. Temporary-pool reuse and reset, mutations of the default object, and the complete volume merge/selection lifecycle are not established here; final selected-world Gamma is still unbound.

The generated [`NATIVE_BODY_OUTPUT_PROFILE`](../src/native-body-output-profile.ts) exposes `reset.exposureScale`, `reset.colorMatrixColumnMajor`, `modes.gamma`, `modes.linear`, `modes.linearJuNeiHdd`, and the exact proof URL/SHA256. It supplies explicit inspector probe inputs, without admitting an active world configuration.

These findings justify an explicit source reset/Gamma probe with `.w=-1`. They do not establish an active battle profile or remove the separate gaps in hero lighting, selected renderer, shader pass, quality, global keywords, volume activation and postprocess overrides. The four other body lighting globals remain covered by their separate authored-versus-selected distinction.

Reproduce with the task-local Python runtime:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/discover_native_render_settings.py
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_shader_global_evidence.py
node --test tests/native-shader-globals.test.mjs
```

The method map is isolated at `/Users/teodev/Developer/hok-reference/recovered/shader-global-methods/methods.sqlite`, generated from the passively retained 4,666-entry `Yarp.Runtime.dll` registered method array. Re-capturing missing reads requires the explicit `--capture-missing` option and the same selected package/PID lifetime. Existing captures carry source hashes, addresses and timestamps; they are not an atomic snapshot. Only the generated probe data module was added; no gameplay or renderer behavior was changed.
