# Ordinary missing COLOR0 defaults

The retained APK 12.1.1.6 Unity engine proves **white `(1,1,1,1)`** for an ordinary requested COLOR0 channel that is absent from the mesh and additional streams. This conclusion follows the engine’s own missing-channel builder, default byte stream and GLES constant-attribute lowering. It is not inferred from OpenGL’s generic initial attribute state.

The compact port policy is `public/reference/native-roster/shadow-policy.json`. Full instruction/data ranges, mesh fields, hashes and passive receipts are in `vertex-color-defaults.json`. The existing full-roster asset envelopes preserve absent source colors as `colors:null`; the engine default is a separate policy, not fabricated vertex data.

## Exact source chain

The recovered `libunity-valid.so` SHA256 is `85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31`. Its recovery receipt identifies the validated O0 decoder and exact compressed input/output hashes. The engine’s table entry at RVA `0x1c3c0c8` points to literal `in_COLOR0` at `0x17ed1d`; its paired index at `0x1c3c0d0` is 3. The source consumer at `0x1221180..0x12212f4` searches the GLSL input names, calls its explicitly resolved `glBindAttribLocation` entry and builds the requested semantic-channel mask using `1<<3` for COLOR0.

The ordinary declaration wrapper `0xe151a0` calls missing-channel builder `0xe152e0`, then declaration cache `0x103a560`. The builder merges optional additional streams before handling missing requested channels. For absent semantic index 3, its switch reads `2adbcc[3-1]=9`, preserves default offset 4 and writes a default-stream descriptor with offset 4, format 2 and four components. The same switch gives separate normal/tangent/weight defaults; their values are not assigned to COLOR0.

Default-buffer constructor `0x103aa8c` uploads this exact 20-byte normalized-byte sequence with stride zero:

```text
00 00 00 00 | ff ff ff ff | 00 00 ff 00 | ff 00 00 ff | ff 00 00 00
offset 0      offset 4      offset 8      offset 12     offset 16
```

The COLOR0 descriptor selects the four 255 bytes at offset 4. Device virtual slot `0x380` resolves to `0x1034d30`, which returns the cached default buffer at device+`0x1f00`. The retained passive existing GLES device vtable and buffer metadata independently match this source path; no function was invoked.

The GLES requested-channel loop `0x11ee0cc` selects the default stream and forwards its zero stride, format, component count and byte offset to `0x121c598`. The offset-4 constant case reaches `0x121c818`, executes `fmov v0.4s,#1.0`, and calls the explicitly resolved `glVertexAttrib4fv` entry at `0x121c8a0..0x121c8ac`. Thus the source path supplies white float components rather than leaving them to a driver assumption.

## The 17 retained static meshes

Every static renderer in the new full-roster export has serialized color-channel index 3 dimension zero, compressed float-color item count zero, no external mesh stream and no decoded color array. Each exact source MeshRenderer also has zero `m_AdditionalVertexStreams` and `m_EnlightenVertexStream` PPtrs. These checks retain per-mesh/per-renderer source file keys, object IDs and hashes. There is no hidden serialized color channel exposed by another packed/streamed representation in these meshes.

This establishes the ordinary source default for these assets. No active hero/shadow draw was captured at the legal gate. Scripts rewriting mesh colors, dynamic additional streams, selected backend/keyword variants and other runtime overrides remain independent qualifications. The detailed lowering inspected here is GLES; unexamined Vulkan/Metal behavior is not asserted.

## Shadow shader and sampler policy

All 17 static renderers reference the retained single-pass `S_Game_SceneCommon/Alpha_Multiply`. Its source Shader file SHA256 is `0da4d29b9361e9256b3e4a1aa0cdcad350eb7a384977882ab2a789116d96bd29`; decompressed program SHA256 is `4829e75e0f80fea97d10f8522cc1261b217d22bad8b73dd9883694831239d226`, and extracted GLSL text SHA256 is `6307df850b4746e39e295745b88d1f0155726efd158910ac6eb2beee30268d18`.

The exact vertex program projects world X/Z onto material GroundLevel, computes `h=min(abs(worldY-GroundLevel)*0.25,1)`, varying RGB=`(1+h)*COLOR0.rgb`, varying W=`0.600000024*h`, and applies source MainTex UV scale/offset. Fragment RGB is `clamp(max(varyingW,varyingRGB)*sample.rgb,0,1)`; fragment alpha is sample alpha. For the proved ordinary white default, the RGB factor reduces to `1+h`, while the complete expression remains retained.

The pass uses Zero/SrcColor Add blending, RGB write mask 14, ZWrite off, ZTest LEqual and Cull Back. Destination alpha is preserved by the write mask. These semantic names are decoded from the exact retained Unity metadata enums, with metadata offsets and encoded values in the compact policy.

All 17 source MainTex samplers are FilterMode Bilinear 1, TextureWrapMode Repeat 0 for U/V/W, anisotropy 1 and mip bias 0. Each texture has one source mip, zero stripped mips and streaming mipmaps false. Texture sampler fields are now present in the model texture entries; the per-renderer policy additionally retains exact mip fields. No repeat/clamp/minification choice is guessed from a filename.

The existing native lighting proof establishes project ColorSpace Gamma 0 and distinguishes internal texture ColorSpace sRGB 1. That does not by itself select automatic Three texture/output conversions or prove complete backend sampling parity. Those qualifications remain explicit in the port policy.

## Reproduce

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_vertex_color_defaults.py --reference /Users/teodev/Developer/hok-reference
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_shadow_policy.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-vertex-color-defaults.test.mjs
```

The proof generator validates the engine ELF recovery hash, exact relocation bindings, source instructions/data, all 17 source mesh/renderer records, shader hashes and retained passive receipts. Three tests check the semantic/default/constant path, absence of serialized colors/stream overrides, and shader/sampler policy bindings. No app or shader implementation was edited by this investigation.
