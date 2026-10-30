The captured Solo ground is a modified copy of the retained Nav base, with source design cuts registered in the native navigation system. This attribution now rests on original backup bytes, typed live cut polygons and the native rebuild producer—not merely on vertex/triangle counts.

Fresh passive capture `recovered/native-navigation/solo-cut-state-1028-a.json` re-resolves the same Solo root and cfg169 host/gen14, source PhysicsWorld singleton, generation-valid SNavigation/primary instance/key0 mesh and finite cut list. Every used header, source binding, polygon and mesh-array byte range passed identical end rereads. No native function or query was called, no movement/input was generated and no state was written.

The source SNavMesh cut routine3df807c saves original vectors before rebuilding the current mesh. Original vertices are cached at mesh+0xd8, indices at+0xf8 and layer flags at+0x138; current vectors are at+0x10/+0x30/+0x70. All three captured backup arrays are **byte-for-byte identical** to the retained Nav source:980 vertices,3393 indices and1131 flags. Current arrays are the previously captured1132 vertices/3969 indices/1323 flags, with identical array hashes to the immutable geometry comparison. A different ordering or another carrier alone does not account for the exact original backup together with this changed output. The two retained carriers have identical base arrays, so unique carrier/loader selection remains unproved.

The same native SNavigation has25 registered generation-valid `Physics::SNavMeshCut` handles. The collector validates their actual class-getter route and descriptor hash before reading their finite integer polygon arrays. Every ordered polygon exactly matches one packaged design `NavMeshCutWrapper` buffer. Both retained design variants contain those same25 polygons; this cannot distinguish their scene selection or bind individual native objects to authored VIDs.

Of152 extra current ground vertices,124 are exact coordinates in those registered polygons:18 six-vertex tower polygons and two eight-vertex crystal polygons. The remaining28 coordinates each lie less than half a raw coordinate unit from both an original Nav edge and a registered cut edge. That is useful independent geometric corroboration, not proof of the native intersection rounding or triangulation algorithm. The other registered polygons are not asserted to change this particular ground mesh; source applicability, overlap and containment gates remain meaningful.

The positive native producer path is:

1. SNavMeshCut registration35e6018 obtains PhysicsWorld's+0x70 SNavigation handle and calls35baeec. This adds the cut handle to navigation+0x78 and marks dirty+0xd8. Removal35e6120→35baf4c also marks dirty.
2. Dirty processing35bafa4 chooses the applicable cut list for the primary/special instance. NavMeshInstance35b2964 forwards that list to each selected32-byte map entry's SNavMesh through4bb9408=3df807c.
3. SNavMesh3df807c retains original backups, clears current vectors and passes original/output arrays plus the cut list into its work package. Its empty-cut branch restores original geometry; its later source path rebuilds triangle caches.

The observed dirty byte is0. That byte alone would not establish completed asynchronous work: the processor clears it before dispatch. The positive state evidence is the exact source backups, changed output and source-equal typed cut buffers together. This capture does not provide an execution-time mutation timeline or reproduce every changed triangle.

[solo-cut-attribution.json](../public/reference/native-navigation/solo-cut-attribution.json) preserves the source route, pointer bindings, private receipt digests, exact backup hashes, all25 polygon joins for both variants and the28 edge supports. It depends on the earlier navigation proofs without changing them. No browser cut/triangulation helper is exposed because the complete native job/intersection/triangulation arithmetic remains unported. Walking primary-versus-wall selection, actor radius, path queries and actual query results remain separate.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_solo_cut_attribution.py
node --test tests/native-solo-cut-attribution.test.mjs
```
