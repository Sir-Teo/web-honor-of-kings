# S3 final CPU position writer

`bakeNativeAngelaS3MeshPositions` in `src/native-angela-s3-instance.ts` takes an explicit mode4 flag, source-native affine instance matrix16, and the eight prepared source-native mesh positions as flat24. It returns float32 positions with the instance matrix already baked. It supplies no extra emitter/model transform. A renderer using identity ObjectToWorld is a separate conditional draw policy.

The retained native block `0x1a92e98..0x1a92ec4` loads matrix columns and performs `column2*z`, fused `column1*y`, fused `column0*x`, then a separate float32 addition of column3. It stores X/Y as64bits and Z as32bits. The helper uses the same exact float32 FMA implementation as the instance arithmetic. It does not use Three's ordinary JavaScript matrix multiplication or leave the position calculation to a shader with different rounding.

All inputs remain source-native. Explicit `reflected-x` output negates packed X once after native arithmetic. Use reflected source topology when drawing those positions. The helper does not reflect an already reflected input matrix or point array.

The original mesh `31fff194436c009c:-4775712072151256059` stores positions as a16-bit PackedFloatVector rather than an ordinary position channel. The retained prepared arrays come from UnityPy decoding. Their float32 bytes have not been independently matched to the engine's compressed-mesh unpacker. The final writer fixtures therefore use these arrays as **explicit prepared inputs**, preserving that decoder gap.

`public/reference/native-projectiles/angela-s3-vertex-positions.json` retains the source block, engine hash, input qualification and64 packed-position outputs from host Unicorn: eight source vertices for each of eight prepared instance matrices. The browser helper matches all float32 outputs numerically. UV/color/normal/tangent packing and actual interleaved output stride are excluded; no RGBA or UV replacement is supplied.

Reproduce with `tools/extraction/build_angela_s3_vertex_positions.py`. Two writer tests, three instance tests, and TypeScript checks pass. No Game/UI changes, native calls or live particle claims.
