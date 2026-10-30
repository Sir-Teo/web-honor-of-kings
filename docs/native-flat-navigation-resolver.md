# Source frame0 navigation and stateful wall steps

`src/native-flat-navigation-resolver.ts` ports the bounded ordinary frame0/key0/self-link branch of23878c0. `flat-resolver.json` binds656 whole ARM64 resolver fixtures and296 native point queries, including160 sequential state updates,220 cases entering wall handling,270 using the vertex fan and86 entering resolver recursion. All published cases match resolved XYZ, contact state and MoveDirectionState vectors exactly. Native code executes only in isolated host Unicorn synthetic memory.

The helper is conditional. No unsupported branch occurred in the656 published whole-resolver cases or296 point-query fixtures. It returns `unsupported` for other frames/transforms/mesh links, requestedY changes, horizontal components over3000 raw, an inadmissible initial node, degenerate height, exhausted traversal budget or the unported extended recovery after the source±1/±4 raw-unit searches. It does not replace these paths with guessed wall geometry. The global claim that every native recovery branch is ported remains false.

## Exact finite input data

`src/native-flat-navigation-mesh-profile.ts` exports the119591-byte `NATIVE_FLAT_NAV_MESH` runtime input and source metadata. It is generated from the same proof, with ordered grid candidates and native node adjacency.

`solo-primary-native-cache.json` retains1132 raw vertices and1323 source triangle-cache nodes, including authored flags and native adjacency order. It is the current Solo Practice hero169/gen14 primary key0 mesh, mesh generation11. Its source vertex, index and node arrays were reread byte-identically; object headers were rechecked with only the reference-count field permitted to vary. The map has native cuts, so the unmodified packaged ground graph is a different input.

The point-query grid is30×30, cell size4000, minimumX/Z−59858. All788 nonempty external candidate vectors were retained and independently reread equal. `nativeFlatNavPointNode` reproduces3df4a68's signed division/indexing and3df4c64's ordered candidate scan, clockwise X/Z inclusion and layer filtering. It returns the source candidate order's first admissible node, including boundary cases. Entity1e0=`129` is the include layer mask; the exclusion mask here is0. Entity1e8's separate region mask is0.

The source key0 link list is exactly`[0]`.2384060 initially marks frame0 visited, so35b4984 skips the self link during this admitted branch. Mesh228's typed physical transform hasb9=0; the captured B8/C0 methods take their identity-copy branches. This does not establish multi-mesh initial selection, other frame transforms, an actual runtime query result or a universal plain-PvP installation.

## Resolver behavior

The port preserves native ordered neighbor lookup with reversed shared-edge matching and layer admission. At exact vertices it builds the incident fan in native depth-first adjacency order, tests its outgoing wedge and, when necessary, chooses the source normalized-dot ratio winner. It retains authored edge search order and the incoming-edge hint.

Blocked edges enter238686c's stateful path. The separate PM+a8 `Physics::MoveDirectionState` supplies prior direction state. Source tangent normalization, first-contact rounded-third blend, signed distance, line intersection, within-edge slide, corner transition, visited-node suppression, recursive endpoint handling and±1/±4 raw-unit point repair are retained. Height comes from the source signed barycentric arithmetic. Point repair preserves its source X-outer/Z-inner search order.

This is not a radius-based disc clearance implementation. The field previously described as `radius129` is a node include mask, and the extra-limit correction40fe094 runs after this navigation position has been produced.

## Caller contract

The step helper accepts an already prepared MoveDirectionState. The direction-request update2287e78 is separately exported as `nativeMoveDirectionStateUpdate` in `native-navigation-wall-kernels.ts`; call it only under an explicit input-request policy. Do not synthesize a new command by renormalizing candidate displacement on each Uniform step. The step itself corresponds to B0's contact clear/resolve/end lifecycle and returns the resulting state.

A browser adapter can explicitly choose the retained frame0 mesh, find a source point node for its current raw position, and pass its raw Uniform candidate and prepared state to `nativeFlatNavResolve`. Only a `resolved` result admits the returned position/state. A null point node or `unsupported` result requires a separately named browser policy; neither means the native game permits passing through a wall. The helper does not change Game, input, UI or rendering.

A chosen cleared state can match2287e10's zero-vector clear branch. This is not a claim that the native pooled constructor universally begins in that state.

## Replay

Run, in order:

```
python tools/extraction/build_native_primary_navigation_cache.py
python tools/extraction/build_native_flat_navigation_resolver.py --replay
node --test tests/native-flat-navigation-resolver.test.mjs
```

The oracle executes retained native geometry/traversal routines. Its host hooks model fixed-capacity scratch-vector storage, ordered append/find/clear and disabled profiling; allocation and reference-count bookkeeping do not become geometry. Raw mesh/node/vertex pointers, transform references and candidate vectors relocate into synthetic host memory. No target function, hook, process write or additional joystick gesture was used.
