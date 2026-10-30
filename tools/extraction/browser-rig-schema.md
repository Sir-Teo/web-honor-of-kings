# Browser rig export, schema 1

Run `python3 tools/extraction/prepare_browser_rigs.py` from the repository root. It uses only Python's standard library and writes one compact `public/assets/native/heroes/{hero}.rig.json` plus `rig-manifest.json`. The default input is `native-materials.json` in that folder. The existing APK asset manifest is verified and linked where present. No app source is modified.

`nodes` contains the complete recovered prefab Transform subtrees, including unweighted helper/shadow child transforms, ancestor chains, and the renderer node. Each node has a decimal **string** `id`, `fileKey`, `gameObjectId`, `name`, numeric `parent` index (`-1` for no parent), `position`, `quaternion`, and `scale`. All pointer IDs remain strings. This dataset has unique path IDs; ambiguous path-only joins fail closed. The recovered export has resolved file keys but does not contain the full external-file table. Parent-child pointers are checked for all included nodes. The current complete exports have zero missing child branches (Arthur 42 nodes, Angela 42, Hou Yi 49). A claimed complete source scope with any missing child fails conversion.

`meshNode` identifies the transform joined through the renderer GameObject. `rootBone` identifies the exact renderer root bone. `bones` maps the renderer's original ordered bone list to node indices. `skinIndices` and `skinWeights` are flat four-component arrays per original vertex. Indices address **bones**, not nodes directly. Weights are retained without normalization.

`positions`, `normals`, `uv`, and triangle `indices` are parsed directly from the SHA256-verified UnityPy OBJ in its original vertex order. The exporter verifies all OBJ position/UV/normal indices match, so no vertex splitting is necessary. Do not load OBJ into a non-indexed geometry and attach the unsplit skin arrays. `types` records the intended browser typed-array constructors; the JSON retains source numerical values without extra rounding.

All geometry already uses the OBJ X reflection and reversed winding. Transform position converts to `(-x,y,z)`; quaternion converts to `(x,-y,-z,w)`; scale is unchanged. `bindPoses` is flat **column-major** 16-component matrices in bone order, each converted by `C*B*C`, with `C = diag(-1,1,1,1)`. The mesh's native import rotation around X is retained. Do not reflect geometry a second time or discard that transform.

For a Three.js consumer, build the node parent tree with the supplied TRS, then attach an identity-local SkinnedMesh below `meshNode`. At binding time let `W = mesh.matrixWorld`. Construct each referenced skin bone in original order and supply `inverse[i] = bindPose[i] * inverse(W)` to `Skeleton`; call `mesh.bind(skeleton, W)`. This compensates Three's extra bind-space multiplication. With attached bind mode, the resulting world vertex is `sum(weight[i] * boneWorld[i] * bindPose[i] * vertex)`, matching the Unity matrix convention. Passing the recovered bind poses directly as Three skeleton inverses with bind matrix W would incorrectly append W to every input vertex. Do not call `calculateInverses()` when preserving the source bind poses. That would replace recovered data with derived rest inverses.

Three applies `meshWorld * bindMatrixInverse * sum(boneWorld * skeletonInverse) * bindMatrix * vertex`. Attached mode sets `bindMatrixInverse = inverse(currentMeshWorld)`, so the compensated expression reduces to the intended native formula even after actor translation/rotation. `tests/native-rig.test.mjs` independently compares every vertex of all three real rigs against that native weighted formula after actor motion, and checks cloned bone independence.

The source saved hierarchy does **not** reproduce an exact identity skin matrix for every bone. Validation computes `inverse(meshWorld) * boneWorld * bindPose - identity` and also applies the weighted matrices to every exported vertex:

| Hero | Bones | Vertices | Max matrix error | Max vertex displacement | RMS vertex displacement |
|---|---:|---:|---:|---:|---:|
| Arthur | 37 | 858 | 0.00109564 | 0.000385797 | 0.0000636380 |
| Angela | 35 | 1051 | 0.0532120 | 0.0422520 | 0.00878377 |
| Hou Yi | 41 | 665 | 0.151436 | 0.0849353 | 0.0204492 |

Units are native model units; matrix errors are maximum absolute matrix-element differences. Arthur's largest residual affects Spine/Spine1; Angela's affects the left thigh/calf/foot; Hou Yi's affects clavicles and Bone04/Bone06. Most other bone residuals are around `1e-6`. This remains an observed source discrepancy, not a claimed cause. No guessed correction is applied. Rendering the exact source skin at its saved transform pose may therefore differ slightly from the static OBJ. Animation clips and runtime clip-to-bone binding remain outside this export.

The manifest includes hashes and all validation summaries. Conversion checks complete bone/parent joins, unique renderer mesh transform, root-bone membership, acyclic hierarchy, consistent parent-child links, matching bone/bind counts, finite nonnegative weights, in-range skin indices, vertex and triangle counts, and OBJ identity. Regeneration is deterministic for unchanged source files.

## Full hierarchy completion

Run `complete_native_hero_hierarchy.py` using the extraction UnityPy environment against the source volume before the compact converter. It resolves exact packaged external GUID references and verifies every previously exported transform against the source before adding nodes. `hierarchy-completion.json` records source before/after hashes and added names/IDs. Existing node order is preserved; new nodes append. The current completion adds Hou Yi Bone36/Bone039/Bone038 and Shadow_2/Plane002, Angela L/R Toe0 and Shadow_2/Plane002, and Arthur Shadow_2/Plane002. Weighted bone lists and all geometry/skin/TRS values remain unchanged. Added helper transforms alone do not establish or fix animation LOD/binding or the observed detached weapon appearance.
