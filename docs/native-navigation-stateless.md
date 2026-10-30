# Invalid-state primary navigation in actor paths

The path physical helper40fbf04 passes global4d6c3f0 to23834ec. A finite source-guarded read while the new Arthur Solo actor166/gen2217 was paused confirms that handle has pointer0/generation0. All24bytes match the end reread and before/after maps are identical. This is a selected invalid handle, not a fresh valid MoveDirectionState object.

`nativeFlatNavResolveStateless` and `nativeFlatNavResolveStatelessFromPointOrSegment` now port that invalid-state primary resolver branch. They allocate no wall direction state and never turn it valid during recursion. Under the selected false total-distance flag, the wall amount is the signed32dot of normalizedXZedge and requestedXZdelta. The persistent joystick-state branch uses a different amount/blend/state transition.

683 original ARM64 host resolver cases cover247 wall-handler cases and24 with multiple recursive handler calls. Every handler call retains the invalid handle.681 cases fit the chosen horizontal per-component6000raw domain and match positions and handler-entry diagnostics exactly; two larger requests remain unsupported.241 positions differ from the historical valid-state references, including references whose prepared state was initially inactive. Passing a new empty valid state is therefore not equivalent.

The new module shares the same captured frame0/key0/identity/self-link mesh and mask129. It preserves the earlier point/segment entry and ordered4..8ring repair. Final post-ring rational repair, arbitrary frames/meshes, changed requestedY and excessive operation domains remain unsupported. `wallHandlerEntered` is an inspection diagnostic from source handler entry, not a native persistent contact flag.

This completes the bounded primary mesh resolver for that selected state branch. It does **not** complete40fbf04 or actor movement. The surrounding code still owns requested-target/arrival decisions, physical height/basis fields, separate40fe* movement limits, actor pose/facing and the Uniform phase schedule. No idle or paused empty-list observation is used to remove those stages. A caller cannot label a direct waypoint→ordinaryUniform adapter native from this result.

The selected source chain is conditional on EntityE3true and the ordinary MP108false branch. The separate controller-admission proof positively binds ordinary hero and selected minion initialization; no actual path query was invoked or observed. Source Solo geometry remains separate from universal plain-PvP selection.

The host oracle executes original23878c0/238686c instructions in isolated Unicorn memory, preserving null state at every recursive wall call. Only finite captured geometry/grid and scratch container storage are supplied. No target calls, process writes, hooks, UI or gestures were used. Historical stateful and mesh proofs remain unchanged.

Regenerate with `tools/extraction/build_native_navigation_stateless.py --replay`; run `node --test tests/native-navigation-stateless.test.mjs`. Proof: `public/reference/native-navigation/stateless-primary-resolver.json`.
