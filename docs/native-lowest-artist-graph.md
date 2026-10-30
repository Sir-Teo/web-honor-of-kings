# Packaged Lowest artist and current LOW geometry

The current LOW battlefield mesh is positively linked to the packaged`ART_Valley_01_Lowest_Artist`. This closes the missing LOW-to-named-artist source relationship. It does not by itself establish the patched tutorial's chosen resource or instantiated mesh.

Fresh retained collector literals provide the exact replacement token`_High` and replacements`_HDD`, `_HD`, `_Low`, `_Lowest`; the original stays at index2. The formatter is`SceneExport/Artist/{0}/{0}` with suffix`.asset`. Full64 Qts registry lookups, using the already-proved`Shared/` asset namespace and removing the extension, resolve all five exact candidate names. No fuzzy name matching is used.

| Index | Artist variant | Packaged asset key |
|---|---|---|
|0|HDD|ffc0c61f4da7028a|
|1|HD|4953aee3fb32f287|
|2|High|5bb9cae2e99de1b6|
|3|Low|bda8e6454fd0c8cd|
|4|Lowest|5eb54bd90cd9c1a7|

The Lowest artist object has pathID1247417212861687151 and names`ART_Valley_01_Lowest_Artist`. Its`levelDom` points to TextAsset`b00b2f1122f282b1`, pathID−5174029894105164701. The entire60,920-byte DOM validates as979 framed nodes. Root ARP names its exact prefab reference asset path; ARPCNT is4. The root transform stores zero translation, identity rotation and scale1000/1000/1000. SceneMesh's transform-override node is empty.

The source-verified shared reference loader appends the four`ref_N` arrays in order. Lowest refs0/1 have two entries each. Ref2 resource`f94d7e9b8b7c0776` has one entry: GameObject`SceneMesh_Export`, file`b4656865e637bd37`, pathID−2318398297657398141. Therefore the DOM's`PrefabAssets4` selects exactly this object. This is the same file used by the current275-object LOW export. No outer1.3 scale appears in these source records.

Reproduce with`tools/extraction/build_native_lowest_artist_graph.py`. It verifies the stable input capture, complete resource hashes, exact registry keys, DOM payload and named object identities, and records its proof in`public/reference/native-scene/lowest-artist-graph.json`. The private decoded DOM is`/Users/teodev/Developer/hok-reference/recovered/terrain-selected-source/lowest-dom.json`; its source payload is retained alongside it.

Current ModelLOD, candidate success and loaded renderer/sharedMesh identity retain their separate source/runtime obligations. Availability of every candidate in the retained APK registry is not an observed native`IsResourceExist` call or current patch-content equality. LOW/HIGH files and battlefield selection remain unchanged.
