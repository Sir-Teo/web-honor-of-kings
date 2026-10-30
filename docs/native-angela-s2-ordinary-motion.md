# Angela S2 ordinary movement substep

`angela-s2-ordinary-motion.json` supersedes only the destination/arrival unknowns in the earlier movement-order ledger. It does not turn the event's 858ms authored window into a fixed flight duration. The wrapper still owns its split clock and midpoint hit query; outer condition-track activation and pool rebasing are separate.

The new pure module `native-angela-s2-ordinary-motion.ts` exposes:

- `prepareNativeS2OrdinaryMotion(origin,current,resolvedDirection,admission)` returning destination and fixed stored direction.
- `stepNativeS2OrdinaryMotion({position,destination,storedDirection,deltaMs},admission)` returning accepted position, movementStopped and this substep's travel-account increment.

Every branch assertion is caller supplied. The API requires effective distance10000 and effective velocity14500, layout3/MoveType2, zero acceleration/gravity, ReachDestStop, no speed adjustment, normalized common coordinate frame, no relative/dynamic-flush/override branch, accepting position receiver, no observer/external stops and no deferred completion. These are not inferred from configuration or from a retained hero mesh.

## Destination

The selected MoveType2 path at `2ef4a24` reads the action-data key `_BulletUseDir` through holder `49b0c10` when template111 is true. Its initializer at `234e77c` uses literal `10caa3b`. `_BulletDir` is a distinct key. A missing value takes the physical-forward fallback at `2ef5f24`. Native player input and the root action's active direction kind remain external.

After optional providers, `2ef6484` may change effective distance through `2efb2c8`/`2ef7218`, even without the additive-range flag. The unchanged10000 effective field must therefore be established explicitly. Destination is origin plus native4334f84 direction rescaled to that effective distance. Gravity0 takes389ac10, replacing destinationY with current physicalY. Finalize stores destination−current into componente8. The helper admits the flat subset where origin/currentY agree.

## Substep and arrival

Core2ef2b2c uses constant scalar `trunc(wrap32(14500*deltaMs)/1000)`. ReachDestStop invokes2ef944c: scalar squared is compared inclusively against the remaining **XZ** squared from2ef91e4. Before arrival, the fixed e8 direction is rescaled to scalar and added to current. Physical direction rotation via2ef79a0 writes the receiver's orientation without replacing e8.

The long reached branch from2ef3750 goes to2ef3ab0, rather than the ordinary displacement path. It submits exact destination to physical-transform virtual138 at2ef3d04; its account increment is floor integer sqrt of remainingXZ squared. At2ef3d88 it calls2efb104, which writes completion1e5 for layout3. This happens before the wrapper's subsequent midpoint query/stopgate. An accepted hit is not required for this endpoint completion.

The exception at2ef3d1c requires a valid movingactor1d0 handle whose6c byte is nonzero, plus valid owner8→158 whose2c0 is at least1. It sets deferred1c2 instead; a later core entry consumes that byte. The helper excludes this route, environment failures, observer mutation and external completion. A stopped byte alone is not a universal arrival classification.

## Validation and limits

Generator `tools/extraction/build_native_angela_s2_ordinary_motion.py` retains exact instruction ranges/digests and executes the actual core, integer scalar, direction scaling, sqrt, arrival/relative-goal, orientation and completion instructions in host Unicorn. Physical-transform accessors and no-observer services are explicit host stubs. No native target function was invoked.

Twenty-seven fixtures cover cardinal/reflected/diagonal directions,0/1/15/30ms steps, exact equality and overshoot clamps, and an already-reached zero step. Three CPU tests compare all fixtures, preserve split-step truncation, and reject missing branch admissions. Destination preparation is backed by static call/data-flow evidence; it is not claimed as whole-function host emulation. No Game, renderer or UI files were changed.
