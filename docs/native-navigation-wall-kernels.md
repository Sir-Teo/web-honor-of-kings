# Bounded kernels inside the native wall resolver

`wall-kernels.json` retains source ranges and498 fixtures produced by running only captured ARM64 instructions in isolated host Unicorn memory. Replay with `tools/extraction/build_native_navigation_wall_kernels.py`. `src/native-navigation-wall-kernels.ts` reproduces these kernels; it does not implement the complete native wall resolver.

The orchestrator23878c0 checks exact vertex equality, traverses neighboring triangles and delegates blocked edges to238686c. That handler reads and updates the separate PM+a8 wall-context fields50/51 and direction vectors10/20/30/40. This is separate from the PM90 prepared-path object. Ordinary direction walking therefore has wall state separate from prepared pathfinding.

The helper reproduces434ffec's signed X/Z segment classifications using wrapped signed32 coordinate differences and signed64 products. Both segment lines must have differing `<=` classifications. Collinear overlap is false; endpoint cases preserve the native asymmetry.434712c checks triangle edges0→1,1→2,2→0 in authored order and returns the first success. The surrounding exact-vertex branch remains a caller requirement.

The matching-frame first-contact blend2386cec..d78 computes each component as previous plus a signed rounded third of candidate-minus-previous. Subtraction, sign adjustment and final addition wrap to signed32. For ordinary normalized vectors, this rounds the delta divided by three to nearest integer, with negative values handled symmetrically. This is a conditional wall-contact stage, not a universal direction filter.

The498 fixtures include mixed signs, zero/collinear/endpoint cases and signed32 overflow. All exported arithmetic matches captured instructions. The full traversal/cache builder, blocked-edge branching and height calculation remain unported; no Game change or native collision experiment follows from these kernels. Entity1e0=129 remains a layer include mask, not a geometric radius.

The within-edge slide kernel23871ec..7264 adds the source edge anchor to signed nearest-integer `tangent1000 * signedMilliRawDistance /1000000` in each component. Its128 host fixtures preserve exact integer rounding. The caller must supply the source-prepared anchor, tangent and signed distance after the native within-edge bounds branch; the helper does not invent that admission or the distance producer.

The wall owner is positively typed `Physics::MoveDirectionState`, descriptor7373c0fe50/hash5b0f2be8. Source direction updates2287e78 compare slot30 against the new command using a signed32 dot product. Only a value strictly greater than990267 preserves active50; otherwise slot10 becomes the command and slots20/30 reset to zero. Slot40 always receives the latest command.80 whole-function host fixtures bind this matching-frame update. B0 begins contact collection by clearing51 and clears50 afterward if no wall contact set51. The captured idle object is6ee8bed620/gen1; this does not observe contact execution.

The bounded frame0/self-link resolver now builds on these kernels; see `native-flat-navigation-resolver.md`. That later proof admits its explicit step subset while retaining unsupported extended recovery and multi-mesh initial-selection limits. The earlier broad full-resolver flag remains false.
