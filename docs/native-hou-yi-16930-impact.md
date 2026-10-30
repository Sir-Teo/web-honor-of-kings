# Original Hou Yi16930 impact addendum

This is a separate immutable source milestone after `hou-yi-16930-flight.json` (`b485cfe1be92624f1f1448e8296ca299215eb9d0234f90f353f8626241933d1d`). It adds prepared amount, growth, slow contribution, control scaling, and the original conditional forward-runner prefix. It does not implement a complete ultimate or modify Game.

The artifact is `/reference/native-combat/hou-yi-16930-impact.json`; its digest is exported by `src/native-hou-yi-16930-impact-profile.ts`. Reproduce using `tools/extraction/build_native_hou_yi_16930_impact.py` with the task Python environment. New fixtures execute retained original ARM instructions in offline Unicorn with explicit prepared references and stubbed external services. They do not invoke the installed game.

## Source roles and initial direction

Child context initialization `2f854c4` calls the copied-context route `2f8f288`. It preserves parent execution slot C8 and source handle130, independently of installing newly spawned actor2. MoveBullet resolves context130 at `2ef4ab0`; the omitted-false `bBulletUseDir` route reaches `2ef5f24`, which obtains this source actor's current physical Transform forward90. Therefore, when the parent source130 is admitted as the caster, movement uses the caster's physical forward **at child movement Enter**. It is not the new arrow's forward, a screen direction, or automatically the direction stored at root cast time.

The root release is strict crossing of authored300, and SpawnBullet omits immediate execution. Without the actual D72 override, the child first receives a normal update in the next ActionManager snapshot. There can be an Actor phase between root release and child movement Enter. The adapter must supply the actual later source heading; retaining a cast snapshot needs a separate, declared browser policy.

Actor2 SpawnObject track1 resolves objectSpace0, translation(0,0,500). Under the common omitted/default modifyDirection branch and no context override, its birth forward copies objectSpace0's current physical forward. This shared SpawnObject source is retained in the authenticated spawn-space/flight dependencies. It does not equate the actor's later forward with source130 after subsequent actor updates. Track1 birth and track3 movement run in the same child AGE pass in source order; no Actor phase is inserted between those tracks. Current position, cell/frame compatibility, receiver acceptance and any override remain admissions.

## Impact ordering and fresh local clock

The actual published track4 result gates conditional tracks8/9/11. The whole original forward runner, condition selection/reset and explicit StopTrack leaves run in the new fixtures. Event bodies are recorders, so `activeAfter` is **not** evidence for event lifecycle.

For a first true condition at child726 with effective delta66, the runner delivers track4 relative726, then tracks8,9,11 relative66, then stops12→1,13→3,14→4,15→5,16→6,17(omitted target unknown),19→18. Delta0/1/501 and false-result variants confirm that the reset uses actual effective delta, rather than child age minus impact age. Track8 creates actor3 from objectSpace2 after movement; track9 configures its collider; track11 queries afterward. The configured object translation is(0,1200,0), window0..2500. Query window0..500 is independent.

The omitted SetCollision type is now positive: constructor35e5794 copies the retained literal10f4ec8, `(-1,1)`, into target/type. Its case1 requests runtime Sphere kind2 with raw radius3500 and unchanged zero growth. This proves the requested configuration, not current installed shape, ratio, broadphase/narrowphase, candidate order or effective world geometry. Query budget32, per-target cap1, interval1000 and request order169300→169310 remain those of the flight proof. At a fresh66 sample the ordinary query can run; a first sample beyond500 must respect the Duration leave/skip boundary.

`nativeHouYi16930ConditionalPrefixPrepared(delta, publishedTrack4, actualFreshConditionalReset)` returns the ordered prefix tracks and fresh local value only. It does not dispatch event bodies, infer a hit, kill the arrow, retire actor2, or claim later child continuation. StopTrack17's omitted target default remains unresolved. Prefix dispatch before that track can be ported independently with actual actor/shape/query/startup admissions.

## Amounts and control

`nativeHouYi16930GrowthPrepared` requires actual inherited execution C8=3, growthType0 and the ordinary slot selector. Original selector fixtures also execute C8=1 to demonstrate that it reads the supplied slot rather than inferring ultimate from combine IDs. Actual slot36 adds one to rank; slotA4 override must be false.

Combine169300's physical prepared amount is:

`800 + 400*(resolved ordinary level−1) + trunc(current extra physical AD*12000/10000)`.

The extra AD getter2c2e158 subtracts current base physical AD from current total physical AD; it is sampled at calculation, not assumed cast snapshot or total AD. The original amount fixtures include nonzero optional payloadD4 with its enabling flag true: its parameter9 coefficient is zero and contributes nothing. `nativeHouYi16930PhysicalAmountPrepared` exposes the amount before mitigation/Hurt; armor, damage modifiers, shields, immunity and HP mutation remain outside this helper. It admits only results fitting signed32 and excludes other calculator terms.

Combine169310's function7 ordinary percent contribution uses `3000 + 1500*(level−1)`. With positive property44 resistance it truncates signed32 `amount*(10000−resistance)/10000`, then subtracts the result from property15 percent64. `nativeHouYi16930SlowContributionPrepared` preserves that arithmetic, including multiplication wrapping. Activation, arbitration, expiry and undo are not supplied. Param10=11002 requests a separate combine, not a proven stacking-group identifier.

Rows169390..396 give configured durations750/1000/1500/2000/2500/3000/3500. Original base-duration fixtures read every row, and original Action.SetDuration fixtures scale the authored2000 action/Forbid event to each value. `nativeHouYi16930ControlScalePrepared` exposes this unmodified scaling only. The authored target filter, controller permission, source/target duration modifiers, overlapping contributions and actual child clock remain admissions. The source Forbid requests move, skill and move-rotate; it is not permission to clear all restrictions at a browser timeout.

Damage/control combines request immediate startup, whereas slow169310 is nonimmediate. Their clocks and first-pass rules remain independent. No immediate request is automatically an effective66 without an admitted initialized context and frame/action clock.

## Validation and remaining boundary

Eight focused tests authenticate new/old artifacts and original programs; compare growth, damage, slow and all seven duration fixtures; check conditional prefix ordering/reset; and require explicit admissions. Isolated TypeScript checking covers the new helper. The flight and older immutable proofs are unchanged.

A full adapter still needs actual current source/actor physical poses, birth and generation validity, installed geometry, ordered query candidates, filter/history/controller output and actual published track4 result. Unknown geometry cannot become an empty result. Source conditional reset can be ported without guessing StopTrack17, provided the adapter stops its claim at the supported prefix and preserves subsequent lifecycle as unsupported. No generic endpoint deletion or invented impact cleanup is authorized by this addendum.
