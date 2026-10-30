`/reference/native-projectiles/hou-yi-cache-producer.json` is an independent immutable addendum to the original asset, particle-color and historical-runtime proofs. Regenerate it with the reference venv using `tools/extraction/build_hou_yi_cache_producer.py`. It preserves conditional source parenting/current-emitter ordering, initialized global observations and four original ARM64 packed-position fixtures. No additional UI input occurred in this scope.

All four selected Hou Yi child TriggerParticle records author exactly target2, resourceName and applyActionSpeedToParticlefalse. They therefore share the original event/template/producer family already joined for Angela S1; this is a type/factory/field association rather than a filename analogy. Under unchanged template/default fields, empty binding after native→managed conversion, valid object/generation/virtualID resolution and a successful resource callback, the source path resolves action object2→virtualID→UnityObjMgr GameObject→root Transform. It calculates the target-matrix/bind-offset position and target-rotation×bind-rotation quaternion, writes root local position/rotation, applies staging SetParent(true)/world-position writes, then SetParticleParent(target,true) under onlyFollowPosfalse/optionalModelnull. Incoming pool-parent history and external callbacks remain significant; the source callback does not universally imply identity local rotation.

New narrow passive global reads retain bind quaternion global GameCore+4c01330=(0,0,0,1) and the16 zero bytes copied through the canonical StringID holder at global49b0068. These are initialized point observations. They do not observe a selected live wrapper or close native-zero-StringID→managed-empty-name conversion. Existing profiles are not rewritten to pretend that condition was already proved.

The downstream source emitter producer is positive: ordinary particle update obtains owner GameObject+30, selects its Transform through the exact Transform descriptor range, flushes pending hierarchy work, loads hierarchy/index, then calls cache builder159e0a8 before particle preparation/worker. ScalingMode2 preserves current hierarchy rotation/translation in cache3c and world quaternion7c while render scale154 is unit. Rendering raw selector0 reads current cache3c; selector1 selects identity. The sampled hierarchy148≈.8 is a different field and is not multiplied into the renderer size again. Actual wrapper→actor2 parent and whole-frame callback/movement/cache ordering were not sampled.

`src/native-hou-yi-cache-geometry.ts` exposes:

```ts
prepareNativeHouYiCacheGeometry({
  cacheAndParticle, // NativeAngelaS3Alignment2Inputs, all values explicit
  preparedCurrentPackedRgba, // FINAL current particle RGBA, not initial channel368
  authoredLod4Mode4Alignment2: true,
  nativeMeshDecodePolicy: 'UnityPy-prepared',
  noAdditionalHierarchyScale: true,
}, 'unity-native' /* or 'reflected-x' */)
```

It builds the source alignment2 instance from native cache/particle inputs and applies the source CPU position writer to the four prepared source vertices. The exact order is Float32(column2*z), FMA32(column1,y), FMA32(column0,x), then Float32 add translation. It returns baked world positions, native UV, once-reflected/wound indices, normalized Uint8RGBA and identity ObjectToWorld. It does not construct a cache from a browser actor, select a native LOD, evaluate color or schedule particles. The existing color helper can prepare currentRGBA under its own explicit admission. Native compressed-mesh decoding remains unproved for this quad; UnityPy-decoded→Float32 positions are marked prepared.

`src/native-hou-yi-cache-fixture-profile.ts` retains the historical concurrent cache fixture. Its observed position0, size5.6, age-percent below100, unit154 and quaternion/matrix are source inputs; axis0/incomingRotation0/authored mode4/alignment2 remain fixture choices. The original ARM64 writer independently matches all12 returned Float32 coordinates. Do not paste the historical native world translation into a Game actor mapping: current actor→cache and source-world→browser-view mappings require their own explicit producers/policy. Three tests cover the native writer result, translation/reflection/winding/color separation and persistent source/observation gaps. TypeScript validation passes.
