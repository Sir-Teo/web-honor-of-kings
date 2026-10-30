# Actual five-map core admission

`src/native-arthur-five-map-core.ts` removes the arbitrary one-record registry assumption for the bounded core-arena point and projection paths. Its immutable source/runtime proof is `public/reference/native-combat/arthur-five-map-core.json`, SHA-256 `f5f8fb3f10f28c3c07e4d91b58da58e2844e535648f9b096a04a0af915643947`.

The actual guarded registry contains keys0,5,6,13,14 in that order. Fresh capture `/Users/teodev/Developer/hok-reference/recovered/arthur-solo/five-map-admission-1029-an` revalidates PID3236, root6ee72ab000, Arthur host/gen2217, unchanged paused A4 bytes, Entity masks129/0/0, default10 NavMeshInstance/gen2, all five row handles/generations/headers, and the decisive installed transforms. Every used byte and the full maps file remained stable across paired endpoint reads. All five headers exactly match the previous guarded ground-mapAA headers and the older five-map admission headers.

The secondary-map exclusion is a source deduction over every admitted point, rather than an identity-transform guess or merely sampled equivalence:

- Keys13/14 have material override1fb=false. Secondary mask0 excludes them before conversion, bounds or geometry queries. Their unknown transforms and geometry cannot affect this branch.
- Keys5/6 have valid actual transform handles/generations. Their installed virtualB0/B8/C0 methods are389b38c/389b424/389b534, and fresh transformB9=false. For initialized incoming frame0 points,3dfa968→B0→B8 copies XYZ exactly. The point predicate's fallback3dfa99c→B8 also copies XYZ. The B9false branch does not read parent pose, matrix or rotation.
- Key5 X bounds are[-159558,-140392], and key6 X bounds are[140442,159608]. Every admitted core point has X/Z within[-100000,100000], so copied coordinates cannot enter either map. Their1ad/1b0 flags are false; when both trial and center fail bounds,35b5654 skips the map. The point predicate also skips after its bounds check. No secondary triangle data is needed.

The new APIs are `nativeArthurFiveMapCorePointResult({positionRaw}, admission)` and `nativeArthurFiveMapCoreProjection({trial,center}, admission)`. They report the actual registry count5 and require the current five-map/installed-copy/material-mask guards. Points outside the proved component domain return unsupported. The projection wrapper constructs the mathematically equivalent primary-only geometry view after proving the secondary exclusions; this is an exact reduction of a five-record registry, not a claim that its actual count is1.

The retained complete primary grid remains an explicit chosen input:1132vertices,1323nodes and900 cells. These wrappers do not newly claim fresh native equality for all900 cell lists. Existing primary geometry/query admissions and no-intervening-mutation requirements still apply. Different masks, frames, transformB9=true, maps/registry changes or far coordinates remain unsupported.

Host differential fixtures execute the actual five-map point predicate and237f228 wrapper for30 points, whole35b5654 for125 projections, and whole238096c composed with real five-map geometry for11 searches. Fresh key5/6 conversion headers are relocated into host memory; the installed conversion instructions execute original code. Every returned success/XYZ and visited cell order equals the previously proved reduced primary result. The point fixtures also observe that all actual point-grid queries use the primary query only. Three JavaScript differential tests and TypeScript pass. Provider outputs are never stubbed.

No Game file or earlier immutable proof was edited. No live target function, hook, write or UI gesture was used. Height, outer caller flags, movement/protection and physical commit remain separately established stages.
