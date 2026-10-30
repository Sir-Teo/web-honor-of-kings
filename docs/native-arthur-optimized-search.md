# Move12 optimized destination search

`src/native-arthur-optimized-search.ts` ports the complete selected238096c controller and its integer rotation/normalization math. The immutable proof is `public/reference/native-combat/arthur-optimized-search.json`, SHA-256 `2d0d69db3f327f3cf0ce3ff0196088131b63c049713a68f33f0a8bde67191518`. The frozen4096-word sine and cosine tables are in `src/native-arthur-search-trig-profile.ts`; every word is checked against the guarded native table hashes. No approximate JavaScript trigonometry is used.

Fresh passive capture `/Users/teodev/Developer/hok-reference/recovered/arthur-solo/projection-constants-1029-ah` revalidates PID3236, root6ee72ab000, Arthur6ee8ac6648/gen2217, the current A4 action/event bytes equal historicalp, source instruction bytes and source-defined constant reads. Used bytes, used mappings and the full maps file were stable. The actual template has forceProject14a=1, flushOptimization16a=1, otherOptimization16b=0, radius138=2200, referencebits17d=0. The angle multiplier is40960000. The source global frame-key vector is empty. This is a sequential paused-state observation, not an actual failed-projection cast trace.

When237f228 returns false,380e780 selects381a3ac for this template. The selected adapter381a52c..578 passes radius2200, flags0, requested point, current physical point and the Entity handle into238096c. It does not select the ordinary237fe1c projection branch. A successful direct237f228 bypasses this search entirely.

The controller calls its provider up to37 times. Probe angles are0,-10,+10,-20,+20,...,+180 degrees. Rotation uses the captured integer tables and two original normalizations: first1000, then2200 or4400. Every trial is **requested + rotated offset**. Indices0..8 use radius2200 and current as the provider center; indices9..35 use radius4400 and requested as center; index36 returns to radius2200/current. Any accepted success in the first9 causes an early return before index9. Otherwise the full37 probes are processed.

For indices0..8, a returned point closer to current in XZ than the requested point is rejected before its success byte is considered. Accepted successes set the accumulated success byte. If the retained best is still equal to current in full XYZ, the new result replaces it; otherwise strict smaller XZ distance to requested wins. Ties keep the earlier result. No success returns current with false; the Move12 caller uses false to preserve the **previous Context94**, rather than storing that current-point return. A true result still needs the caller's2384f1c height/frame resolution and normal world/physics consumers before it can become an actual destination/commit.

## Explicit provider boundary

The helper requires a callback supplying the actual35b5654 output point and success byte per probe. Unsupported callbacks stop the helper with `status:'unsupported'`; the helper never substitutes primary point acceptance or identity projection. `geometryResolved:true` means every requested callback was supplied under the caller's admissions, not that the callback implementation is included here.

The source provider35b5654 requires more than the prepared positive-key0 point predicate:

- It iterates the NavMeshInstance map records (`+10`, count`+2c`), checks enabled`1fa`, framebit/excludedmask and material`1fb`/secondary mask. It skips frame keys found by3533ed0 in the global key vector; the captured empty vector excludes none. The capture's older `frameKeys` naming does not imply an allowlist.
- It transforms both trial and center through3dfa968, and checks provider bounds3df9d84 plus provider flags1b0/1ad.
- With a valid query190/gen198 it obtains both grid coordinates through3df4d68, visits the source rectangle and obtains cell admission3df4ac8. Its cell geometry callback is3df5938; optional rectangle filtering uses3df5c28. The callbacks receive trial, center, cell coordinates, masks, flags and shared best-distance/output scratch.
- It resolves the selected map/frame result through43472e4/43474a8. Alternate maps, frame transforms, cell projections and their point/triangle/edge selection have not been mirrored by this helper. Existing immutable primary mesh arrays do not establish those outputs merely because a point predicate is false.

Thus this is a positive controller/math port with a concrete missing geometry provider. It is not yet an unconditional browser fallback resolver. The current prepared Game path may continue to report unsupported when direct primary acceptance fails until35b5654 and post-success height/frame constraints are admitted.

Validation:3 tests match15 complete original ARM controller fixtures and all8192 trig words; `npx tsc --noEmit` passes. Fixtures execute complete238096c plus native trig/index/normalize/sqrt in host-only Unicorn. Service selection, masks and projection callback outputs are explicit fixture inputs; no target function executes. No Game files or older proofs were edited.
