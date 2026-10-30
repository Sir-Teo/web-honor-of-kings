# JuNei body and outline requests

The new, separate [practice-shader-routing.json](../public/reference/native-roster/practice-shader-routing.json) binds23 shipped instruction ranges to equal passive runtime code bytes, nine fresh pointer slots, registered field offsets and exact literals. The existing body-program policy and its factory hash remain unchanged. No native method was invoked.

JuNeiRenderer.OnRender requests the opaque RendererList, draws it atC62F534, then requests the Vertex RendererList and draws it atC62F6D8. CommonUtils.GetOpaqueRendererListDesc uses static field+70, the two-element array built from ForwardBase+38 and SRPDEFAULTUNLIT+68. CommonUtils.GetVertexRendererListDesc instead reads the Vertex tag at+54. Passive literals prove exact spellings `ForwardBase`, `SRPDEFAULTUNLIT`, `Vertex`; registered CommonUtils field offsets independently identify each slot. Pointer bindings connect those helpers to GfxRenderContext.CreateRendererList and CommandBuffer.DrawRendererList.

The retained Hero_Battle_LOD2 outline pass0 has explicit LightMode Vertex. Its body pass1 has no LightMode. The engine's tag initializer binds uppercase LIGHTMODE and SRPDEFAULTUNLIT; scanF4D14C..1BC looks up LIGHTMODE and uses the SRPDEFAULTUNLIT token when the key is absent. Thus the source JuNei implementation requests lists matching both body and GEOOUTLINE. This is stronger than assuming every serialized pass executes, but is still conditional on selected renderer, camera/layer culling, queue, effective shader/subshader, material pass enablement and native draw membership. None of those selected battle states is asserted from the legal-gate runtime.

The body variants are not determined by empty serialized keywords alone:

- `MaterialHurtEffect.PlayTexEffect` installs `_EFFECT_TEX_ON` into its effect object's+28 keyword field. `SMaterialEffect_Base.Play` enables it through enableMatsKeyword→Material.EnableKeyword; Stop passes false→Material.DisableKeyword. This is a material-local effect route. The chosen heroes' active effect objects/timing are not bound.
- RuntimeConfig creates the `_USE_VOLUMETRIC_LIGHTMAP` GlobalKeyword identity and stores it at registered static+88. Actual VLM application also acts on renderer BatchPerDrawPropertyBlock keywords. ApplyVLMPropertiesToBlock first disables this exact keyword. With primaryValid=false and secondValid=false it follows IBL-only, preserving that disable. With primaryValid=true, secondValid=false and isInTransition=false it follows SetStaticVLMProperties and enables the keyword. Other valid/transition combinations take named VLM blend routes. The exact source parameter names are retained; complete blend data and selected hero validity remain separate.

The shader has authored subshaderLOD200. Metadata ShaderLOD values are LOD100=1, LOD500=64, LOD600=128. GetShaderLodMaxNum returns600 if bit128 is set, otherwise500 if bit64 is set, otherwise100. This helper is proved; its selected effective shader maximumLOD installation is not. A low maximum could make the retained LOD200 subshader unavailable. Its fallback remains Hidden/YARPErrorShader.

The serialized misspelled tag `ShaderRepace=GeoOutline` is preserved. No exact native consumer/selected replacement path for that tag has been joined. The bounded source work does not promote its name to proof of runtime replacement, nor claim every possible keyword writer has been enumerated.

Reproduce with the retained emulator/process receipts or authorized passive reader:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hero_shader_route.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-practice-shader-routing.test.mjs
```

All requested passive code/field/literal bytes are cached and SHA-bound outside the app. Source equality is process-lifetime-specific and non-atomic. No app, viewer, renderer, body policy, material factory, or active game setting was changed.
