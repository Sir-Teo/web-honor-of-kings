# Exact alternate-scene jungle asset package

`public/reference/native-entities/jungle-alternate-assets.json` seals a separate asset namespace for serialized scene key `1cd66375ce632345`. It joins all 27 exact cfg:difficulty keys through their source ActorInfo and selected LOD slot 4. Of those keys, 26 resolve. The literal `.actorinfo` suffix for 16410 remains unresolved, without repair or replacement. Config 164101 is a separate BlueBird ID. Difficulty 0 is not remapped to 1.

The final manifest is `public/assets/native/jungle-alternate/manifest.json`. Each model entry has a root-relative `manifestUrl` and a `sourceNamespace` of `jungle` or `jungle-alternate`. Thirteen model identities reuse primary bytes read-only, and five are new. Exact `(fileKey, pathId)` identities decide reuse. The selected slot 4 BlueBird and DaJingLing roots retain their original names ending in `LOD3`; names do not override the source slot. The literal space in `PVPMonster_ Lizard` remains intact.

Across all 18 referenced models, the inventory contains 44 MeshRenderer/SkinnedMeshRenderer pieces: 33 skinned and 11 static. They retain 21 original Animation/Animator components and 191 referenced clips. The new namespace owns five roots, eight skinned pieces, five animation components and 53 clips. It contains no invented static-shadow pieces. Every clip retains sampled tracks, its raw typetree and original source curves. Material slots, shader identities and pass states, textures, complete rigs, and component/controller/clip references remain bound to source carrier hashes.

A final audit of every component on the five new roots found additional DaJingLing records: six ParticleSystems, six ParticleSystemRenderers and two MonoBehaviours. They are retained in `component-source/manifest.json`, along with five exact material/shader records and six texture references. Every component includes its original serialized bytes, byte range and object hash, verified against the source carrier. Four decoded non-finite values are explicit tagged objects; their original bits are retained rather than coerced to zero. Both MonoBehaviour script references use an unresolved virtual resource context, and no script class is guessed. Particle simulation, optional particle-resource closure, script/property application and complete prefab rendering remain unadmitted. These records are not added to the mesh loader.

The combined set retains 530 unresolved curve bindings and 71 renderer-property bindings. These records are preserved rather than retargeted by similar names. Source rest-versus-bind deviations also remain unchanged: four reused Oppressor pieces, one new JingLingKaihei piece with maximum matrix error 0.0336815193, and both DaJingLing skins with errors 9.8859777949 and 10.2012840234. No rebinding or normalization was applied.

`src/native-jungle-alternate-asset-profile.ts` exports the separate resolved lookup `NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY`, its source reference and an explicit unresolved list. Each resolved row also exposes `actorInfoXmlUrl`, its SHA, logical path, canonical resource path and exact ActorInfo key. The proof retains the corresponding source table row and its behavior-inventory provenance. Existing public XML bytes are verified; no XML is repaired or substituted. The source reference exposes the additional component manifest URL and SHA. The profile adds no loader, Game or AI imports. Original native controller, layer and clock arbitration; runtime animation/property binding; material/GPU parity; and active native LOD remain unadmitted. The serialized scene is not a current-runtime map selection or a spawn/AI observation.

The seal compares all 546 primary asset, profile and proof files with the private before-guard both before and after generation. It also checks that the primary asset file set is unchanged. It validates every referenced file across both namespaces, every alternate-owned file, original volume carriers and exact difficulty keys. Reused primary manifests are never rewritten.

Regenerate after the dedicated alternate inventory, package and animation exports:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_alternate_asset_proof.py
node --test tests/native-jungle-alternate-assets.test.mjs tests/native-jungle-alternate-behaviors.test.mjs
```

The primary gameplay profile and primary asset profile remain separate and unchanged. No native process or UI operation was used.
