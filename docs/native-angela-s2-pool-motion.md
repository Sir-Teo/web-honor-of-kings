# Conditional ordinary Angela S2 pool motion

The original14200 S2B1 program `a6a86f9654e2f1e6` track14 is `AGE::MoveBulletDuration`, enabled kind0, condition8=true, local start0/duration3000. Its target is object3, MoveType2, configured distance3000, velocity1000, and bBulletUseDir=true. This is full layout0, rather than the missile's BulletTrigger layout3. The retained constructor supplies zero acceleration/gravity/speed cap, ReachDestStop=true, moveRotate=true, adjustSpeed/rebound=false and bNoConditionWhenConfused=false.

`public/reference/native-combat/angela-s2-pool-motion.json` retains exact source properties, dependencies, native image provenance and disassembled code ranges. `tools/extraction/build_native_angela_s2_pool_motion.py` reproduces 21 core and three multi-tick wrapper fixture sequences with the actual retained ARM64 code on host Unicorn. It makes no target calls. Preparation is statically traced, not emulated; the fixtures explicitly install the prepared state and substitute packet position receivers, orientation and publication/observer endpoints. The no-rebound query stub is never executed.

## Entry position and direction

MoveBullet enter `2eff11c` selects layout0 and calls the shared component enter/bind route. The selected template target3 becomes generation-checked component handle20/28. Conditional lifecycle creates object3 before entering14. Under the separately admitted valid object2 parentSpace2/common initialized frame/zero translation/context-override-false branch, object3 initially occupies the current object2 position. These are source coordinates, without render scale.

Direction is resolved **again at pool entry**. Layout0 accessor `2ef6890` reads template133, selecting the action `_BulletUseDir` lookup; missing or zero action value falls back to the current **source actor's** physical forward (execution130→x21), rather than the moving object's pose. A browser must supply an explicitly resolved direction, or declare its direction selection as practice policy. The helper does not infer the value from missile direction or pointer state.

After effective-distance processing, an admitted unchanged3000 produces `Q=Pentry+nativeScale(D,3000)`. Gravity0 replaces Q.y with current Y. Finalization stores fixed e8=`Q-current`. Direction rescaling uses the retained integer vector arithmetic. The helper admits only flat nonzero directions and a common initialized frame. Configured fields alone do not prove effective fields or installed state.

## Update and completion

Wrapper `2eff2a4` invokes shared update `2ef4560` once, then the duration base. It contains neither the missile's two-pass split nor its midpoint hit query. Eligible updates read previous relative time228, replace it with current event-relative time, and invoke core `2ef2b2c` with the difference. Previous time starts0; a stopped or invalid actor returns before updating it. First conditional local time includes the current action delta; it is not reconstructed as root-time minus200 or time since impact publication.

In the admitted ordinary branch, scalar=`trunc(wrapped32(1000*delta)/1000)`. The core preserves fixed e8 and rescales it each update. ReachDestStop uses inclusive XZ squared-distance comparison. Arrival snaps exactly to Q, accounts floor square root of remaining squared distance, and sets completion1e5 through `2efb104`, under the default full-layout158=false and no deferred branch. Otherwise it adds the integer displacement and accounts the scalar. Diagonal per-update rounding remains visible: supplied wrapper fixtures reach Q at3000 but account2998, whereas the cardinal fixture accounts3000.

The shared event runner updates through local3000 inclusive. A tick crossing3000 leaves before movement update; it never inserts a final endpoint update. MoveBullet leave clears the movement actor handle, rather than forcing its position. The pure adapter sets `eventLeft` to represent that admitted boundary. It does not reproduce whole action scheduling, delete actors or stop independent pool hit tracks17/18. No StopTrack in the selected lifecycle depends on14.

## API and limits

`prepareNativeS2PoolMotion(position,resolvedDirection,admission)` returns fresh prepared state. `stepNativeS2PoolMotion(input,admission)` models one core invocation. `advanceNativeS2PoolMotion(state,eventRelativeMs,admission)` supplies the one-pass wrapper clock and admitted duration boundary, returning `{state,coreInvoked,deltaMs}`.

All admission fields must be established or explicitly supplied by a conditional browser practice adapter: unchanged effective distance/velocity, selected layout/target/type, zero acceleration/gravity/cap, ReachDestStop, no adjust/rebound/receiver corrections, no relative/dynamic flush, valid current actor, no external observer/stop, no confused/deferred completion branch and no direction/distance override. The module does not choose source frame cadence, source direction, native navigation or candidate ordering/budget/filter behavior. Its motion output can feed separately qualified collision clocks only after the host preserves source update ordering.
