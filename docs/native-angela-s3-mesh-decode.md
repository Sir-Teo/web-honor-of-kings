# Native compressed positions for the S3 main mesh

The original APK6 mesh `31fff194436c009c:-4775712072151256059` has no ordinary position channel. Its compressed vertex vector contains24 values,16bits each,48 data bytes, float32 range`0.6358739733695984` and start`−0.04047318547964096`.

The engine source binds those fields directly: Mesh transfer calls compressed-mesh processing (`0x1937be8`→`0xe34328`), which validates the position count as a multiple of3 and dispatches the first packed vector to `0xe33968` with3 components. The packed-vector serializer names `m_NumItems`, `m_Range`, `m_Start`, `m_Data` and `m_BitSize`, with native offsets0/4/8/10/c respectively. The decoder reads LSB-first bitfields; this source's16-bit values are adjacent little-endian uint16 words.

The scalar arithmetic is more precise than an assumed float32 multiply-add: it promotes range/start to float64, divides range by the mask, uses **float64 fused multiply-add** for quantized value×scale+start (`0xe33a24`), then converts/stores float32. The source stream has no optional correction trailer.

Host Unicorn executes the complete retained decoder on the exact source48 bytes with FPCR0. All24 output words are retained in `public/reference/native-projectiles/angela-s3-mesh-decode.json`. They exactly equal the previous UnityPy prepared arrays after float32 rounding. This closes that earlier input gap without changing the geometry export.

`src/native-angela-s3-mesh-decode.ts` exports:

- `decodeNativeAngelaS3MainMeshPositions()` returns a fresh source-native Float32Array24 for this fixed source bitstream.
- `bakeSourceNativeAngelaS3MainMeshPositions(matrix, coordinates)` composes those positions with the previously proved final CPU writer. The complete prepared source-native instance matrix and output coordinates remain explicit. Its output marks the exact source compressed decode as matched.

The fixed-source browser calculation is verified against every native output bit. It does not claim a general float64-FMA implementation for arbitrary packed data, other bit widths or correction trailers. UV, normals, tangents, indices, colors and live Mesh/current-particle state remain separate. All64 composed positions across the eight explicit instance fixtures match the retained final writer.

Reproduce with `tools/extraction/build_angela_s3_mesh_decode.py`. Three decoder tests and the five instance/writer tests pass; TypeScript checks pass. No Game/viewer/material or source asset edits, native calls or cross-version fallback.
