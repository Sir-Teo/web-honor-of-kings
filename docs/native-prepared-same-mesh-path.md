# Prepared same-mesh native path

`nativePreparedSameMeshPath` now supplies a source-backed path request for the captured Solo Practice key0 mesh. It combines exact native search, endpoint costs, queue ordering, corridor construction and funnel output. It does not establish that a native bot issued this request, or replace actor per-step movement/collision.

The admitted request inputs are explicit: frame0, identity mesh transform, include mask129, region0, fresh/reset heuristic mode2, alternative cost mode34false and camp penalty tag0. Both endpoints must pass the source point-node query. Endpoint components are bounded to±100000raw. Other meshes, segment-node endpoint fallback, nonzero camp tags, excessive operation/corridor counts and invalid input report `unsupported`. The caller owns what to do with that result.

The runtime exports are:

- `nativePreparedSameMeshSearch(mesh,startRaw,targetRaw)` returns ordered corridor IDs, aggregate path layer flags, native expansion count and visited source records for inspection.
- `nativePreparedSameMeshPath(mesh,startRaw,targetRaw)` returns final raw pathpoints, ordered corridor IDs, path layer flags and whether native funnel output was used.
- `NATIVE_PREPARED_PATH_MESH` appends2910 original encoded costs to the immutable historical collision mesh. Its generated addendum is29468bytes; the existing mesh profile is unchanged.

The search preserves behaviors a generic A* would miss. It expands neighbors in reverse order, substitutes source endpoint costs, retains duplicate queue pointers with old priority snapshots, handles exact ties newest first, and recursively updates descendants after both forward and reverse relaxation. The heuristic is original integer3D distance to each cached node center. The endpoint projection uses an **unclamped X/Z ratio**, interpolates XYZ with native signed rounding and measures integer3D distance. The source node24 penalty route is omitted only because admitted tag0 makes it return0; nonzero tags are rejected explicitly.

The resulting parent chain feeds the original portal/funnel stage. That stage includes initial portal pruning, handedness selection and its source straight-line fallback.3df33ac separately ORs corridor node flags excluding the final node into `pathLayerFlags`. A native pathpoint result is not permission to directly teleport or slide an actor along the polyline: the actor path follower and per-step wall resolver remain separate.

The proof contains128 original host requests.124 admitted point endpoints match every corridor ID, visited record parent/g/h/edge cost/flags, expansion count, aggregate path flags and final pathpoint. Four source point-query rejections remain unsupported. The longest captured result has111 corridor nodes and183 native expansions. Separate proofs cover700 endpoint-cost leaves,80 queue sequences/4758operations,520 corridor/funnel cases,200 portal cases and100 parent-chain cases.

All native instructions execute only in isolated Unicorn memory. Synthetic owned request/queue/vector headers contain captured geometry; only POD scratch storage, zeroing and memmove are modeled on the host. No target query, native function, process write, hook, UI or gesture was used. Fresh/reset source defaults are not generalized to arbitrary pooled request reuse. The source snapshot remains Solo Practice, not a universal plain-PvP installation.

Regenerate the new cost profile, endpoint proof and whole request proof with the task Python environment:

```
python tools/extraction/build_native_prepared_path_mesh_profile.py
python tools/extraction/build_native_path_endpoint_cost.py --replay
python tools/extraction/build_native_prepared_same_mesh_path.py --replay
```

The queue and funnel have separate generators and immutable source proofs, linked from `prepared-same-mesh-path.json`. No Game or bot implementation was changed.
