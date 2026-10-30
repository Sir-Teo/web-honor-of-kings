# ActorInfo to Entity collision shape installation

The original source now supplies a causal field-to-installer path: `ActorRoot.B0` native ActorInfo → `351675c` shape factory → the same ActorRoot's `2f0` Entity property. This closes the constructor argument and owner/property bridge. Whether ordinary startup selects this callback, and whether later mutations change the installed shape, remain separate questions.

The proof is `public/reference/native-combat/actorinfo-shape-installer.json`, SHA256 `95c4acbf37f09acfc14efc6d95e36aafdfa1d698910c182aabfb8421116dee72`; reproduce with `tools/extraction/build_native_actorinfo_shape_installer.py`. Its isolated native fixtures are in `tools/extraction/native_actorinfo_shape_factory_fixtures.py`. No app integration or default geometry policy changes are made.

## Exact input and output roles

`3eb3230` reads the incoming ActorRoot handle from x1, validates its B0/B8 asset handle, and passes that exact asset pointer through cell4b24938 to `351675c`. The registered native CActorInfo schema independently names:

| Native field | Offset | Factory use |
| --- | --- | --- |
| collisionType | B0 | 1→Box; 2→Sphere; other values→empty handle in this factory |
| iCollisionCenter | B4..BC | Copy three raw integers to shape38..40 |
| iCollisionSize | C0..C8 | Box copies all three to raw84..8c; Sphere copies size.x to raw84 |

The factory does not divide or clamp those assignments. It sets dirtybit0 around them. These are raw stored Box dimensions; final extent/intersection interpretation is a separate consumer question. The Sphere's raw84 radius and current effective88 cache are also distinct stages.

After a generation-valid result, caller `3eb3280..3290` invokes shapevirtual78 with the **same ActorRoot+2f0 Entity handle**. The original common installer `3885518` → `3885330` passes the shape handle to that Entity's +60 property consumer `370ccd4`, then retains the Entity owner handle. That consumer explicitly handles mode0/direct+68 and mode1/current indexed+80 selection, matching the query-side contract established by the prior shape proof.

FB freshly binds installed cells4bbf810→3eb3230 and4b24938→351675c, both executable128byte source-equal, with host169 generation2393 paused273465 and all used source/map/link/end guards stable. FB is code identity evidence; it did not invoke installation or observe creation history.

## Lifecycle boundary

Pointer49c7978→wrapper3eb32f4→cell4bbf810 is inserted with key0 into several original mode-policy callback lists, including +110 and +1d0. The currently sampled +50 list of five component callbacks is a different list. No selected ordinary startup callback/stage is admitted here.

The guarded current indexed Sphere's center `(0,200,0)` and radius500 agree with source configuration, but equality cannot prove historical invocation, scaling rules or absence of later overrides. The existing configured browser policy remains qualified.

A separate source writer `359c3a0` requests kind2 through `22db67c`, then writes ownerStatic204 to raw84. The helper compares incoming w1 to selectedshapevirtualA0; w1 is a kind discriminator, not a layer index. It reads the same current property selector as the query. This binds a conditional current-property write, while ordinary lifecycle and override applicability remain unproved.

The exact SCollisionComponent factory caller `36907b8` belongs to source `AreaEventTrigger`: descriptor368e820 names it, size758, and constructor368f424 installs48bdc48. This separate scene-trigger shape path is not promoted into normal actor installation.

## Native verification

Eleven fixtures execute the whole original caller3eb3230 and factory351675c. They cover radius500/600, asymmetric sizes, signed centers, zero/negative raw values, Box dimensions, unsupported0/3, and null/stale asset handles. Allocation, local-transform preparation668 and virtual78 are explicit offline stubs. The virtual78 recorder verifies the exact same ActorRoot+2f0 argument. Actual generic installer behavior is established by retained source and prior proofs, rather than fixture execution.

The previous bounded search ledger remains unchanged. Its pair-load and generic-helper inventory did not include this direct Sphere allocator/scalar-load route; it was never a universal absence claim. The new positive route was found through the literal Sphere factory cell4b6cca8 and then exact caller cell4b24938.
