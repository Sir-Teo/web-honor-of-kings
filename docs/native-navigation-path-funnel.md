# Prepared same-mesh corridor and funnel

`src/native-navigation-path-funnel.ts` ports the captured output stages for a caller-supplied ordered source corridor. `nativePreparedCorridorFunnel` accepts the pinned frame0/localTransformfalse mesh,1..512 valid corridor node IDs and signed32 endpoints, and returns raw pathpoints or explicit `unsupported`. It does not choose a search route or identify a bot request producer.

The source parent-chain builder3df341c follows parent+8 from goal to null, then writes IDs in reverse to requestA0 and cached node centers toC0.3df30c8 replaces the first and last centerpoints with exact endpoints; a sole center is first duplicated. All1323 retained cached centers match truncating vertex averages, and100 original ARM64 parent-chain fixtures preserve ordering.

3df3140 creates two portal vectors. Each consecutive corridor pair searches source edges0,1,2 in order for a reversed shared edge in the other triangle, then appends the source edge's first and second vertex to opposite sides. If no reversed edge exists, it appends both node centers to both sides as degenerate portals. This behavior is retained; the20 deliberately disconnected controls do not claim valid native search routes.

The funnel3df3a50 first removes duplicate, collinear or same-side initial portals until an opening is found. It normalizes handedness, then tightens its two legs using the original signed64 XZ area comparisons. Crossing emits the opposite leg and restarts at that leg's portal index. Fewer than four portals or exhausted initial pruning returns false; the caller supplies the source fallback `[start,end]`. This fallback belongs to this prepared output stage, not general movement admission or nearest-point projection.

The helper matches520 native corridor/output fixtures and200 direct portal fixtures.364 corridor cases use the actual funnel; the others follow source bypass/fallback. The native output-count guard is preserved. A separate host iteration budget reports `unsupported`.

Replay the proof with `tools/extraction/build_native_navigation_path_funnel.py --replay`, then run `node --test tests/native-navigation-path-funnel.test.mjs`. The oracle executes captured instructions in isolated Unicorn memory; only scratch vector storage is modeled. No Game edit, UI action, target call, hook or process write was used. Search queue, effective cost policy and bot producer remain separate dependencies.
