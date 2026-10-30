# Hou Yi 16930 flight and burst geometry

The helper `src/native-hou-yi-16930-geometry.ts` implements two current-position collision leaves for the retained 12.1.1.6 flight child program `9cef8032ce9a85d0`. It does not select candidates, schedule HitTriggerDuration, publish its result, or apply a combine/hurt.

The new immutable proof is `/reference/native-combat/hou-yi-16930-geometry.json`, SHA256 `69530df33eec8babdf860f82b4975d06dacb5e1c2bab7d1feaee548a768454d8`. Its generator is `tools/extraction/build_native_hou_yi_16930_geometry.py`. All execution is bounded host Unicorn using original ARM64 bytes; no native calls or mutations were used.

## Source and original ARM coverage

Flight SetCollision target2 has authored type0, local center `(0,0,-500)` and full size `(3500,8000,3500)`. The selected installed Box1 update produces half extents `(1750,4000,1750)` and bound5656. The original bound arithmetic uses max half4000, then unsigned multiplication by1414 /1000. These are this program's dimensions; no Arthur/Angela branch whitelist is reused.

The burst target3 SetCollision supplies radius3500 and omits its type. The constructor's default type1 selects installed Sphere2. Its actor3 SpawnObject uses objectSpace2 and translation `(0,1200,0)` with ordinary onGroundfalse and context1eafalse. The caller must resolve the actual Action actor2 physical pose at the conditional Enter. This is a birth snapshot, not a rule that the burst follows the arrow or caster on every query.

Both source flight and burst HitTriggerDuration events omit bApplyIntersects2D. The constructor initializes that byte false; the original caller at2f4ab24 reads the selected flag and directly invokes the 3D slot. Eight original caller fixtures also exercise the optional true control: fast2D true short-circuits; fast2D false falls back to3D. The exported leaves implement the selected false route, not a 2D circle approximation.

The proof includes54 original Box/Sphere predicate plus closest-point fixtures,32 original Sphere/Sphere3D fixtures with corresponding2D controls,10 whole native Box update fixtures,3 whole ordinary SpawnObject position fixtures, and8 query dimension caller fixtures. Ordinary Box update includes original size/bound, center, axes, cross, affine, normalization and square-root instructions. Geometry accessor/update adapters supply explicitly already-updated shapes for the predicate fixtures.

## Provider API

`nativeHouYi16930FlightPosePrepared(position, forward, guards)` supplies box center/axes/half extents/bound. Inputs are actual current Action actor2 physical integer pose and forward in common frame0. The source box's nonzero localZ center first normalizes flat forward to1000; the axes retain the raw supplied forward, use up `(0,1000,0)`, and right `cross(up,forward)`. Thus input `(600,0,799)` produces a center offset `(-300,0,-400)`, but axes retain799. The helper admits only horizontal approximately unit source axes and nonmutating post-update callback. It rejects zero or tilted forward rather than claiming those unported shapes work.

The center frame provider238565c is a real boundary: callers must admit either its false return, which selects the source affine fallback, or its true return with unchanged affine point in frame0. An unknown provider is not implicitly identity. Changed points, alternate frame metadata and optional projection branches remain unsupported by this convenience pose helper. Low-level collision leaves can instead consume separately admitted actual updated geometry.

`nativeHouYi16930ConfiguredTargetSpherePrepared(identity, physicalPosition, guards)` supports heroes142/166/169 and every retained minion profile key. The explicit prepared browser choice installs unchanged configured size.x as effective Sphere2 radius. This is not proof that ActorInfo geometry is currently installed in native/PvP. All retained local centers have XZ0, so the selected source sphere-center update adds localY directly;142 hasY0,166/169 and lane profilesY200. It requires no ratio, growth, replacement or dirty cache.

`nativeHouYi16930FlightBoxSphere3DPrepared(input)` and `nativeHouYi16930FlightClosestPointPrepared(input)` consume current Box1/Sphere2 centers, axes, fixed dimensions and effective target radius. They require clean geometry, initialized common frame, dirty bit0 and projection bit3 clear on both shapes, and Box bit2 clear. The Box closest point and inclusive distance tests preserve native wrapped int32 differences/dot products and signed64 squared-distance arithmetic.

`nativeHouYi16930BurstBirthPrepared(position, forward, guards)` returns actor3 birth position from actual actor2 at conditional Enter. It requires ordinary objectSpace2, no context1ea override, onGroundfalse and initialized common frame0. LocalY1200 is transformed by the selected up vector; it is not a caster-height guess.

`nativeHouYi16930BurstSphereSphere3DPrepared(input)` consumes the actual current actor3 center as `burstCenterRaw`, fixed trigger radius3500 and actual effective target Sphere2 radius. It includes Y, uses ADDW radius sum and signed64 squared distance, and includes exact tangency. Installed shape kinds and clean/common-frame admissions are explicit. No source shape installation or following lifetime is inferred by invoking it.

## Remaining composition obligations

The caller owns current handles/generations, Actor2/Actor3 binding and physical state, collider installation and mutation, frame resolution, actual query clocks, actor3 birth/removal/follow behavior, broadphase/enumeration, candidate order/budget, team/category/vision filters, target exclusions, trigger-result publication and eventual hurt admission. These helpers provide current-position leaves only, without a swept volume or a claim that an overlap becomes a successful hit.

Validation: `node --test tests/native-hou-yi-16930-geometry.test.mjs` passes9 tests, comparing every retained fixture and source/dependency hash. `npx tsc --noEmit` passes. No Game source or old immutable proofs were edited.
