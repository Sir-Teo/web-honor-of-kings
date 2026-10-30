# PVP16 source navigation surface

The retained native artist sidecar contains an authored navigation surface that can replace a rectangle as source data. `Nav` contains980 signed integer XYZ vertices and1131 triangles, with one connected component through exact shared-index edges. Its raw X/Z range is−59850..59150; Y is0 or50. This is a navigation serialization, independently bound to the native NavMesh reader. It was not extracted from render geometry, minimap pixels, camera bounds or the25 design cut polygons.

The separate `Nav2` record has1156 vertices and1077 triangles and sets `wallNavMesh=1`. `Nav` sets it to0. Twelve records also include extra/dynamic skill templates. The export preserves them separately. The static ground graph does not apply wall selection, dynamic cuts, actor radius, camp restrictions or replacement mesh lifecycles.

## Resource and format binding

The complete native VFS twin33 hash of lowercase `/RawAssets/Shared/SceneExport/Artist/ART_Valley_01_Lowest_Artist/ART_Valley_01_Lowest_Artist_core.bytessv` is `be9aa14d0c4975df`. The retained78,644-byte resource has SHA256 `ccab6422002148266ee79be75665552a3d78845690389c52bd88b95e9a347c04`. It parses to223 exact size-framed DOM nodes, consuming EOF. The native sidecar has `Cop Type=NavMesh` records with binary `vertex`, `tris`, `layerFlags`, flags and transforms; it is distinct from the Unity artist DOM that retains the corresponding object transforms while omitting native components. The existing lowest-artist graph separately binds that artist candidate to the Valley/PVP16 source family.

A second retained sidecar, key `3ed5c6a58c2d7ace`, has a different whole-file hash and an unbound logical name. Its `Nav` and `Nav2` geometry, flags and transforms exactly equal the identified sidecar. Its `ExtraNav` geometry differs. The proof records that difference rather than promoting all sidecars to interchangeable map data.

The `_core.bytessv` source convention is corroborated by native path construction at35df458 and fresh fixed-address literals. `SceneExport/Design/` is joined with the design name, `/`, repeated name and `_core`, then the `.bytessv` suffix. It resolves `/RawAssets/Shared/SceneExport/Design/PVP_16_Design/PVP_16_Design_core.bytessv` to `c5213a623716ff3e`. This design sidecar contains the native cut records; it is not the base triangle surface. The artist-sidecar string producer and active native sidecar load are not observed here. The asset association rests on full64 key equality, exact structured payload validation, the independently bound source family and the native format consumer, rather than the filename alone.

## Native reader and query boundary

The source NavMesh constructor35f7e8c installs compiled vtable48b2c80. Its+a8 entry is35f7e70, which dispatches through slot4b2fcc0 to35f6e88. The independently captured native reflection descriptor identifies `NavMesh.sNavMesh_` at component+30. Physics::SNavMesh uses a custom reader and exposes no registered reflection fields; offsets below come from instructions.

| Reader range | Bound operation |
| --- | --- |
| 35f6f38..6f74 | Constructs `vertex` and retrieves that DOM child. |
| 35f7024..70dc | Gets content bytes/length, reads12-byte chunks as three W integers, appends to SNavMesh+10. No float or render-mesh stage. |
| 35f6fb8..6fe4 and35f70e0..7130 | Retrieves `tris`, reads4-byte W indices, appends to SNavMesh+30. |
| 35f71f4..72ac | Reads per-triangle `layerFlags` W values into SNavMesh+70. |
| 35f72b0..7318 | Reads `regionId` into SNavMesh+1f8 as a byte. |
| 35f75c4..76bc | Reads `extraNavMesh`→1ac and `wallNavMesh`→1ad separately. |
| 35f792c..7a18 | Reads `enable`→1fa and `validForAll`→1fb. |
| 35b3ea4..ed0 | Height-query selection skips disabled meshes, accepts validForAll, or tests the caller's region mask. This export does not supply that mask. |
| 3df9d84..9ddc | Tests integer X/Z against native mesh min and min+size inclusively. Camera bounds are not involved. |

Fresh passive captures verify the retained reader/constructor/query instruction bytes and selected literal fragments, with equal end reads and module-map guards. The proof contains receipts and hashes. No native function, write, hook, UI action or heap scan was used.

## Reusable data and conditional queries

`public/reference/native-navigation/pvp16-lowest-artist-graph.json` preserves all source triplets, indices, authored fields, binary field ranges/hashes and source code. `derivedGroundGraph` adds exact shared-index adjacency and907 outer boundary edges. There are no degenerate XZ triangles or nonmanifold edges in `Nav`. The edge graph is derived offline; it is not a trace of native A*.

`src/native-map-navigation.ts` provides two pure operations on this data:

- `sourceNavigationTriangleAtXZ` uses exact BigInt orientation tests, includes triangle boundaries and selects the first authored triangle on shared edges. It returns rational height without inventing a native rounding rule.
- `sourceNavigationCorridor` returns the fewest triangle transitions with authored-index ties. Its output is a corridor, not movement waypoints or native search/funnel behavior. It rejects destinations outside the surface rather than snapping or substituting a rectangle.

Inputs are signed32 raw coordinates in the authored mesh frame. The selected Nav transforms have zero P/LP/R/LR and unit raw scale `[1000,1000,1000]`. Under the separately admitted identity-parent display bridge, raw positions divide by1000 for source world/display coordinates. Browser X reflection belongs in rendering, not these queries. Active packed cells and parent/world transforms remain unbound.

A fixture admits the newly captured fountain raw X/Z `(-56299,-52382)` in authored triangle8 and the middle `(0,0)` in triangle521; `(60000,60000)` is outside. This is a source-data query, not proof that the installed tutorial queried those triangles. Native movement shortening/sliding, actor-radius clearance, active mesh installation, cell transforms, one-way/flag consumers, native search costs/tie order and dynamic cuts remain explicit gaps.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_map_navigation.py`. Five focused tests verify topology/qualification, source-position fixtures, exact boundary/rational-height arithmetic, corridor adjacency and payload hashes. Targeted TypeScript checking passes. No Game or shared renderer file was edited.
