# Prepared primary optimized-search geometry

`src/native-arthur-primary-projection.ts` now supplies the actual geometry computation missing from the earlier optimized-search callback seam. Its proof is `public/reference/native-combat/arthur-primary-projection.json`, SHA-256 `303349863ff980a7c14bf4bfe9e03931685e0a48d0046cb749f673d91f3136d5`. The proof executes complete35b5654 with native grid, cell, edge-intersection, containment and repair routines against the explicitly chosen primary cache. No projection output is stubbed.

The API is `nativeArthurPreparedPrimaryProjection({trial,center}, admission)`. A resolved result provides `success` and `positionRaw`, directly usable as the earlier `nativeArthurOptimizedDestinationSearch` provider callback. The caller must explicitly admit a **prepared single-key0 map policy** and the full immutable1132vertices/1323nodes/900cells cache. This extends the previously selected prepared walking/ground map; it does not claim a fresh native equality check for all900 cells. Fresh native array equality and the positive cell340 join remain qualified in the earlier immutable ground proof.

The admitted source flags are primary enabled/material override, frame0, same initialized frame, masks129/0/0, flags0, excluded frame keys empty, valid query190/gen198 and flags1ad/1b0 bothfalse. Source bounds are inclusive[-59858,59158] in X/Z. If neither trial nor center is in those bounds, the source returns center with false. Points with any XYZ component outside[-100000,100000] remain unsupported to retain the bounded signed arithmetic domain.

The geometry follows original order:

1. Convert trial and center to grid coordinates using signed truncation and clamp each coordinate to0..29.
2. Traverse columns from trial toward center, then rows from trial toward center within each column. Endpoints are included.
3. Count masked nodes in each cell. Empty cells are skipped. When both coordinates differ and count>=3, use the source strict segment-cross test against the four cell edges before visiting the cell.
4. Visit the cell's retained node order and each triangle's edges in order0→1,1→2,2→0. The exact4350fe4→4350ec0 callback requires segment crossing before rounded integer line intersection. It interpolates XYZ along the triangle edge; it does not choose a nearest triangle or project onto an infinite edge.
5. Keep only intersections strictly nearer to trial in XZ than the previous best. Equal distances preserve the earlier node/edge/cell result. Nodes are not deduplicated across cells.
6. Check the winning triangle contains the rounded point. If rounding left it outside, try the original X-outer/Z-inner repair rectangles[-1,1]² then[-4,4]². If neither succeeds, return center with false. Successful repair preserves intersection Y.

A result still has `groundHeightResolved:false` and `actorPositionCommitted:false`. The optimized-search caller's success handling,2384f1c height/frame resolution, Context94/C5/1ac policy, subsequent step validation and commit remain separate source stages.

## Other native maps

The actual current instance has five records. Current guarded headers show13/14 have material overridefalse and are excluded by secondary mask0;5/6 have far off-arena bounds with1ad/1b0 false. Their actual frame transforms and geometry are not incorporated by this helper. The original fixture explicitly uses a one-record prepared instance, rather than silently assuming that key0 replaces all other native providers. The caller must retain this policy qualification; an actual all-map projection claim needs those transforms/selection inputs admitted separately.

The new provider supersedes the *missing callback implementation* for the prepared primary policy described above. The earlier immutable optimized-search proof and its broader actual-other-map gap remain unchanged.

Validation:2 tests match125 complete original35b5654 fixtures, including101 successful projections, failed probes, all37 optimized-search angles for three point pairs, reverse grid traversal, and nonzero input Y. Tests compare exact returned XYZ, success and visited-cell order. Native geometry outputs are never supplied by fixture stubs. TypeScript passes. No Game files, target function calls, hooks, writes or UI gestures were used.
