# Live tutorial MainTex format boundary

`public/reference/native-lighting/tutorial-hero-texture.json` binds the body material's exact `_MainTex` propertyID5 to textureID68906 and native texture709048fb10. It follows the source material tree, exact name registry and Unity native object map, rather than matching a texture filename. Texture data is709048a4d0.

The native Texture2D.format getter994604 uses texture+38's virtual70. The actual slot points tod77664; its backend+40 is null, so it returns the cached GraphicsFormat atdata+68:120. Registered metadata names120`RGB_ETC2_UNorm` and119`RGB_ETC2_SRGB`. These enum defaults are compressed signed values, not fixed-width int32. The enclosing Texture2D.format getter subsequently maps the GraphicsFormat through its native80-byte table; the actual table row returns legacy TextureFormat45. The proof keeps GraphicsFormat120 and legacy TextureFormat45 distinct.

Internal_GetStoredColorSpace99373c directly readsdata+4c=1. Internal_GetActiveTextureColorSpace9936f0 first checks the engine color-space singleton+208; its observed value is0, so that getter would return0 irrespective of the stored field. No getter was invoked. The distinct stored/active values are not used as a substitute for inspecting GPU state.

The UNorm virtual-format result supports retaining the browser's NoColorSpace upload and source shader's manual decode. It does not prove the driver sampled a particular GPU image/internalformat without conversion. Actual GL/Vulkan image binding, final shader program, upload conversion and GPU uniforms remain outside this CPU snapshot. All captured code ranges match the retained Unity engine; process reads are non-atomic and tutorial-specific.
