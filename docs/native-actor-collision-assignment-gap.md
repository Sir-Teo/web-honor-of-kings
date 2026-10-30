# Ordinary ActorInfo collision assignment remains open

The new bounded offline receipt is [actor-collision-assignment-gap.json](../public/reference/native-combat/actor-collision-assignment-gap.json), SHA256 `f4347f985b63548c54edf36e630823bd7d0fa01f2e10209e7d46c458c33e5386`. It adds search coverage and records the next concrete source question. It does not change an existing proof or admit an installed actor shape.

The reflected native CActorInfo geometry fields are collisionType B0, center B4 and size C0. Managed CActorInfo and stCActorInfo offsets differ. ActorRoot initialization establishes its asset reference and Physics Entity. The Entity's shape property starts empty. Neither fact establishes the selected geometry assignment.

Two explicit instruction searches inspected executable mapped bytes intersected with RVA `[0x2100000,0x4540000)` in the pinned recovered GameCore image:

- A literal Sphere reuse-helper search found ten syntactic page/slot candidates for4a4b988→22db67c. They include CreateCollisionSphere, selected AGE helpers, parameter-driven operations and distinct controller paths. Their windows are retained as original bytes and instructions. No window binds selected ActorInfo B0/B4/C0 to the query-selected body shape.
- A pair-load search supplements the prior scalar-read inventory:1973 decoded LDP+B0 matches, chiefly stack saves, produce17 non-SP W-register candidates for narrow review. The receipt retains the complete inventory digest and those17 candidates. No selected CActorInfo assignment was established. An offset match is not a source type identity.

These are bounded syntactic queries. They do not cover indirect aliases, all register propagation, other offsets, generic reflection/parameter resolution, default resource graphs or code outside the recorded intervals. Their negative result is not evidence that the assignment does not exist.

The SCollisionComponent factory consumes its own type2/Pos/Size.x and writes a sphere center and raw radius directly, with no division by2. The missing input and installation bridge remains missing; this cannot turn every configured ActorInfo size.x into an installed radius.

A separate controller candidate at359c3d4 requests Sphere through its owner's Entity and writes radius84 from ActorStaticData204. The ordinary static loader2a1ccd8..cd04 populates204 from a separate cfg packet. **This is not admitted as a target body collider override:** the controller route, current Entity property mode/index/layer and the shape's role in the selected target query remain unjoined. Sharing an Entity or allocator does not satisfy that identity requirement.

The next positive seed is event4 at388093c..960, keyed by ActorRoot30 and dispatched through3cdd028 to the selected recipient's virtual48. The shared collector is identifying that recipient; its event4 handler and exact argument/reflection suppliers should be traced before any installer claim. A current host shape snapshot may corroborate final state, but cannot replace this constructor/notification join.

No runtime helper, Game/battlefield/profile change, native invocation, write, hook, UI input or new live read is included. The existing `sourceConfiguredSizeXSphere` reconstruction choice remains explicit and `effectiveCurrentNativeShapeAdmitted=false` remains unchanged.

Reproduce using `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_actor_collision_assignment_gap.py`. The generator validates the recovered image manifest, source dependencies, reflected offsets, exact query counts, relocation and retained code bytes.
