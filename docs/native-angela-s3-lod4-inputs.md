# Angela S3 LOD4 prepared mesh inputs

The audit is`public/reference/native-projectiles/angela-s3-lod4-inputs.json`, reproduced by`tools/extraction/build_angela_s3_lod4_inputs.py`. It binds the existing authenticated visual manifest, independently decodes the mesh topology from its original Unity file, and preserves all three authored LOD4 particle children. It does not modify the earlier export or app.

| Child | Source renderer mode | Initial lifetime / size | Enabled modules beyond Initial/Emission | Prepared mesh subset |
|---|---:|---|---|---|
|Particle System|4|15 /11, both constant|None|Yes|
|yujing|0|10.2 /1.3, constant|Rotation, Color|No|
|weibu_glow|0|10 /0.75; startRotation mode3|Size, Rotation|No|

The main mesh is31fff194436c009c:−4775712072151256059: eight native vertices, four triangles with indices(0,1,2),(0,2,3),(4,5,6),(4,6,7), nativeUV.xy, no mesh normals and no mesh colors. It is attached to native Transform3472349937984686052, position(0,1.0099999904632568,0.5099999904632568), quaternion(0.7071068286895752,0,0,0.7071068286895752), unit scale, beneath the identity prefab root. The two billboard transforms and their exact parent/child graph are separately retained.

Main particle498206015000582719 has constant speed0, rotation0, size11 with size3D=false, rotation3D=false, constant lifetime15, maximum1 and constant startColor(1,0.9189655184745789,0.875,0.777999997138977). Shape, Size, Rotation, Color, UV, velocity/force/noise/collision/sub-emitter and custom-data modules are disabled. Emission authors rates0, one time0 burst, count1, cycleCount1, probability1. System length10, loopfalse, prewarmfalse, playOnAwaketrue, autoRandomSeedtrue and all other raw fields remain recorded. These are authored inputs, not an observed live particle count or lifecycle execution.

Serialized moveWithTransform0 and scalingMode2 are deliberately kept raw: their enum-to-native placement/scale consumer was not proved in this scope. Authored transform×size11×AGEscale1.6 is not asserted to equal the generated native instance matrix. Main UV-scroll script fields include speedX1, tilingX2 and offsetX0.2220458984375; the MonoScript resource is absent and its runtime reset/scroll behavior is not simulated. The root's downgrade script and absent builtin mesh10210 on yujing remain explicit.

`src/native-angela-s3-prepared-mesh.ts` exports`prepareNativeAngelaS3BeamMesh(coordinates, preparedRgba)`. It returns Float32 positions/UV/colors and native or reflected-X/reversed triangle indices. RGBA and coordinate space are mandatory; no missing-color default is supplied. It applies no hierarchy transform, size, AGE scaling, emission, time, UV scrolling or particle packing. Additive/Tint program10 consumesUV.xy and COLOR0, so normals and guessedUV.zw are unnecessary for this prepared input. Active variant, material/global/framebuffer state and shader execution are owned by the separate material port.

Three tests authenticate the profile hash, constants/modules/topology, UV quantization, reflected winding and explicit-color validation. TypeScript passes. The prepared subset supports an explicitly labelled source-mesh inspector; it does not claim particle simulation, active LOD selection or gameplay-beam parity.
