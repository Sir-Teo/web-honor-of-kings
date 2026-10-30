# Configured actor collision inputs

The generated profile supplies exact source geometry for Angela142, Arthur166, HouYi169 and all 31 reachable lane-unit `cfgId:difficulty` identities. Every selected ActorInfo XML declares collisionType2/Sphere. This is configured source geometry, with an explicit browser sphere-radius choice; it is not an effective current native or PvP shape claim.

[actor-collision-config.json](../public/reference/native-combat/actor-collision-config.json) preserves the source identities, XML hashes, centers and full size vectors. [native-actor-collision-config-profile.ts](../src/native-actor-collision-config-profile.ts) exports `NATIVE_ACTOR_COLLISION_CONFIG_SOURCE` and `NATIVE_ACTOR_COLLISION_CONFIG_PROFILES`. The latter contains `heroes[cfgId]` and `minions['cfgId:difficulty']`. Missing identities have no entry. No cfgId-only, soldier category or shared-render-template fallback is provided.

The generator [build_native_actor_collision_config.py](../tools/reference/build_native_actor_collision_config.py) checks the hero ActorInfo mapping and hero source row against the existing attack-input ledger. For lane units it joins the exact wave identity and source ActorInfo key/path to the nonhero policy's resolved XML URL/hash, then cross-checks the attack-input monster source row. It independently parses every XML and checks the retained geometry ledger. Render quality/template identities are preserved as provenance, not used to guess geometry.

The exported values are:

| Identity | Source center XYZ | Source size XYZ | Explicit browser radius choice |
| --- | --- | --- | --- |
| Angela142 | 0,0,0 | 400,400,400 | 400 raw |
| Arthur166 | 0,200,0 | 400,400,400 | 400 raw |
| HouYi169 | 0,200,0 | 500,400,400 | 500 raw |
| Each exact lane identity | 0,200,0 | 400,600,600 or 500,400,400 | That record's size.x |

XML supplies `iCollisionSize`, without an explicit radius field. The separate native SCollisionComponent consumer proves that its own shapeType2 creation copies its Size.x directly to sphere radius84, with no half-size division. However, the selected ActorInfo field-to-component assignment remains unjoined. The native resource route reaches the source asset handle, actor+b0 and PhysicsEntity construction; it does not yet bind selected collisionType/center/size into that component or current entity shape. The browser policy is therefore explicitly named `sourceConfiguredSizeXSphere`, with `effectiveCurrentNativeShapeAdmitted=false` in both the public proof and TypeScript source metadata.

A browser adapter may use `browserRadiusRaw` as this documented reconstruction choice to replace an arbitrary simulation radius. It must preserve the exact identity and source center and use its separately admitted world-coordinate conversion. It must not call the value an observed native radius, multiply it by an unproved render scale, or reuse a tutorial effective-radius observation as a universal mode value. Later native geometry modifiers, alternate modes and runtime shape overrides remain outside the configured profile.

Validation: four tests compile and inspect the generated TypeScript exports, verify the proof and dependency hashes, reread all 34 exact XML records, check all 31 cfg/difficulty joins and missing-key behavior, and retain the explicit browser-choice qualification. No Game source, native target state or UI was changed.
